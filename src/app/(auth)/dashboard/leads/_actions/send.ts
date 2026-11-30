'use server'

import { revalidatePath } from 'next/cache'
import { requirePermission } from '@/lib/permissions'
import { prisma } from '@/lib/prisma'
import { config } from '@/lib/prospecting/config'
import { evolutionClient } from '@/lib/prospecting/evolution-instance'
import { stageOf } from '@/lib/prospecting/pipeline'
import { waDigits } from '@/lib/prospecting/places'
import { toRecord } from '@/lib/prospecting/records'
import { createSendGuard } from '@/lib/prospecting/sendguard'

export type SendLeadMessageResult =
	| { ok: true; messageId: string }
	| { ok: false; error: string; code?: string }

type LeadRow = NonNullable<Awaited<ReturnType<typeof prisma.lead.findUnique>>>

function refresh() {
	revalidatePath('/dashboard/leads')
	revalidatePath('/dashboard/leads/hoje')
	revalidatePath('/dashboard/leads/metricas')
	revalidatePath('/dashboard/leads/conversas')
	revalidatePath('/dashboard/leads/whatsapp')
}

async function dispatchMessage(
	lead: LeadRow,
	body: string,
	offer?: string,
): Promise<SendLeadMessageResult> {
	if (!lead.phone && !lead.phoneDigits) {
		return { ok: false, error: 'Este lead não tem número de WhatsApp.' }
	}

	const client = evolutionClient
	if (!client.configured) {
		return {
			ok: false,
			error:
				'WhatsApp não configurado. Defina EVOLUTION_URL e EVOLUTION_APIKEY no .env e reinicie o servidor.',
		}
	}

	const stage = stageOf(toRecord(lead))
	const cold = stage === 'novo' || stage === 'sem_resposta'
	const guard = cold ? createSendGuard(config.send) : null

	if (guard) {
		const since = new Date(Date.now() - 8 * 86_400_000)
		const recent = await prisma.leadMessage.findMany({
			where: { direction: 'out', at: { gte: since } },
			select: { at: true },
		})
		const check = guard.check(recent.map((row) => row.at.toISOString()))
		if (!check.ok) {
			return { ok: false, error: check.message, code: check.code }
		}
	}

	try {
		const sent = await client.sendText(lead.phone || lead.phoneDigits, body)
		const now = new Date()
		const nextStatus = cold ? 'enviado' : lead.status

		await prisma.$transaction([
			prisma.leadMessage.create({
				data: {
					leadId: lead.id,
					key: lead.key,
					direction: 'out',
					text: body,
					messageId: sent.messageId || null,
					at: now,
				},
			}),
			prisma.lead.update({
				where: { id: lead.id },
				data: {
					status: nextStatus,
					sentAt: lead.sentAt ?? now,
					lastContactAt: now,
					followUps: cold && lead.sentAt ? { increment: 1 } : undefined,
					...(offer && offer !== 'auto' ? { offer } : {}),
				},
			}),
			prisma.leadEvent.create({
				data: { leadId: lead.id, status: 'enviado', via: 'whatsapp' },
			}),
		])

		guard?.registerSend()
		refresh()
		return { ok: true, messageId: sent.messageId }
	} catch (error) {
		console.error('Erro ao enviar WhatsApp:', error)
		return {
			ok: false,
			error:
				error instanceof Error
					? error.message
					: 'Não foi possível enviar a mensagem pelo WhatsApp.',
		}
	}
}

export async function sendLeadMessageAction(
	leadId: string,
	text: string,
	offer?: string,
): Promise<SendLeadMessageResult> {
	await requirePermission('billing:write')

	const body = String(text || '').trim()
	if (!body) return { ok: false, error: 'Escreva a mensagem antes de enviar.' }

	const lead = await prisma.lead.findUnique({ where: { id: leadId } })
	if (!lead) return { ok: false, error: 'Lead não encontrado.' }

	return dispatchMessage(lead, body, offer)
}

/** Responde uma conversa existente: aceita o lead por id, pela chave ou pelo telefone. */
export async function sendConversationReplyAction(
	threadKey: string,
	text: string,
	leadId?: string | null,
	phone?: string | null,
): Promise<SendLeadMessageResult> {
	await requirePermission('billing:write')

	const body = String(text || '').trim()
	if (!body) return { ok: false, error: 'Escreva a mensagem antes de enviar.' }

	let lead: LeadRow | null = null
	if (leadId) {
		lead = await prisma.lead.findUnique({ where: { id: leadId } })
	}
	if (!lead && threadKey) {
		lead = await prisma.lead.findUnique({ where: { key: threadKey } })
	}
	const digits = waDigits(phone || threadKey)
	if (!lead && digits) {
		lead = await prisma.lead.findFirst({ where: { phoneDigits: digits } })
	}
	if (!lead) {
		return {
			ok: false,
			error:
				'Este contato não está ligado a um lead. Importe o lead antes de responder.',
		}
	}

	return dispatchMessage(lead, body)
}
