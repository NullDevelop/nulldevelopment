import { type NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { evolutionClient as client } from '@/lib/prospecting/evolution-instance'
import { optOutReason } from '@/lib/prospecting/optout'
import { phoneSuffix, waDigits } from '@/lib/prospecting/places'

export const dynamic = 'force-dynamic'

async function findLeadByJid(jid: string) {
	const digits = waDigits(jid)
	if (!digits) return null
	const suffix = phoneSuffix(digits)
	return prisma.lead.findFirst({
		where: {
			OR: [
				{ phoneDigits: digits },
				...(suffix && suffix !== digits
					? [{ phoneDigits: { endsWith: suffix } }]
					: []),
			],
		},
	})
}

async function handleMessage(event: {
	fromMe: boolean
	jid: string
	text: string
	messageId: string
}) {
	if (event.messageId) {
		const existing = await prisma.leadMessage.findFirst({
			where: { messageId: event.messageId },
			select: { id: true },
		})
		if (existing) return
	}

	const lead = await findLeadByJid(event.jid)
	const key = lead?.key ?? waDigits(event.jid)
	const now = new Date()
	const direction = event.fromMe ? 'out' : 'in'

	await prisma.leadMessage.create({
		data: {
			leadId: lead?.id ?? null,
			key,
			direction,
			text: event.text,
			messageId: event.messageId || null,
			at: now,
		},
	})

	if (event.fromMe || !lead || !event.text) return

	const closed = ['fechou', 'perdido', 'descartado'].includes(lead.status)
	const reason = event.text ? optOutReason(event.text) : null

	await prisma.$transaction([
		prisma.lead.update({
			where: { id: lead.id },
			data: {
				lastReply: event.text,
				lastReplyAt: now,
				...(reason
					? { status: 'descartado', reason }
					: closed
						? {}
						: { status: 'respondendo' }),
			},
		}),
		...(reason || !closed
			? [
					prisma.leadEvent.create({
						data: {
							leadId: lead.id,
							status: reason ? 'descartado' : 'respondendo',
							reason,
							via: 'whatsapp',
						},
					}),
				]
			: []),
	])
}

export async function POST(request: NextRequest) {
	try {
		const body = (await request.json()) as unknown
		const event = client.handleWebhook(body)

		if (event.kind === 'message') {
			await handleMessage(event)
		}

		return NextResponse.json({ ok: true, kind: event.kind })
	} catch (error) {
		console.error('Erro no webhook da Evolution:', error)
		return NextResponse.json({ ok: false }, { status: 400 })
	}
}

export async function GET() {
	return NextResponse.json({ ok: true, webhook: 'prospecting' })
}
