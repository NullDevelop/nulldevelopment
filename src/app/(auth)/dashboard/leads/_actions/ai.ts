'use server'

import { requirePermission } from '@/lib/permissions'
import { prisma } from '@/lib/prisma'
import {
	type GeneratedMessage,
	generateMessage,
} from '@/lib/prospecting/generate'
import { contactedAt, daysSince } from '@/lib/prospecting/pipeline'
import { toPlace, toRecord } from '@/lib/prospecting/records'

export type GenerateLeadMessageResult =
	| { ok: true; result: GeneratedMessage }
	| { ok: false; error: string }

export async function generateLeadMessageAction(
	leadId: string,
	offerInput: string = 'auto',
	variant: number = 0,
): Promise<GenerateLeadMessageResult> {
	await requirePermission('billing:read')

	const lead = await prisma.lead.findUnique({ where: { id: leadId } })
	if (!lead) return { ok: false, error: 'Lead não encontrado.' }

	const [recentRows, thread, inbound] = await Promise.all([
		prisma.leadMessage.findMany({
			where: { key: lead.key, direction: 'out' },
			orderBy: { at: 'desc' },
			take: 5,
			select: { text: true },
		}),
		prisma.leadMessage.findMany({
			where: { key: lead.key },
			orderBy: { at: 'desc' },
			take: 6,
			select: { direction: true, text: true },
		}),
		prisma.leadMessage.findFirst({
			where: { key: lead.key, direction: 'in' },
			select: { id: true },
		}),
	])

	const record = toRecord(lead)
	const lastContact = contactedAt(record)
	const alreadyContacted = Boolean(lastContact)
	const followUp =
		alreadyContacted && !inbound
			? {
					conversation: thread.length
						? [...thread]
								.reverse()
								.map(
									(message) =>
										`${message.direction === 'out' ? 'Nós' : 'Dono'}: ${message.text}`,
								)
								.join('\n')
						: '(o texto da primeira mensagem não está registrado, mas ela JÁ foi enviada e o dono já viu a apresentação; não se apresente nem repita o pitch)',
					days: daysSince(lastContact) ?? 0,
					attempt: lead.followUps + 1,
				}
			: undefined

	try {
		const result = await generateMessage(toPlace(lead), offerInput, {
			variant: Math.max(0, Math.trunc(variant)),
			recent: recentRows.map((row) => row.text),
			followUp,
		})
		return { ok: true, result }
	} catch (error) {
		console.error('Erro ao gerar mensagem:', error)
		return {
			ok: false,
			error:
				error instanceof Error
					? error.message
					: 'Não foi possível gerar a mensagem.',
		}
	}
}
