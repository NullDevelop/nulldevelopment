'use server'

import { revalidatePath } from 'next/cache'
import { requirePermission } from '@/lib/permissions'
import { prisma } from '@/lib/prisma'
import type { DiscardReason, LeadStatus } from '@/lib/prospecting/types'

const STATUSES: readonly LeadStatus[] = [
	'novo',
	'enviado',
	'sem_resposta',
	'respondendo',
	'fechou',
	'perdido',
	'descartado',
]

const REASONS: readonly DiscardReason[] = [
	'sem_numero',
	'numero_errado',
	'fora_do_publico',
	'ja_tem_fornecedor',
	'outro',
]

function refresh() {
	revalidatePath('/dashboard/leads')
	revalidatePath('/dashboard/leads/hoje')
	revalidatePath('/dashboard/leads/metricas')
	revalidatePath('/dashboard/leads/conversas')
}

function parseStatus(status: string): LeadStatus {
	if (!STATUSES.includes(status as LeadStatus)) {
		throw new Error('Status inválido')
	}
	return status as LeadStatus
}

function parseReason(reason?: string | null): DiscardReason | null {
	if (!reason) return null
	return REASONS.includes(reason as DiscardReason)
		? (reason as DiscardReason)
		: null
}

export async function updateLeadStatusAction(
	leadId: string,
	status: string,
	reason?: string | null,
) {
	await requirePermission('billing:write')
	const nextStatus = parseStatus(status)
	const discardReason = nextStatus === 'descartado' ? parseReason(reason) : null

	const lead = await prisma.lead.update({
		where: { id: leadId },
		data: { status: nextStatus, reason: discardReason },
		select: { id: true, status: true },
	})

	await prisma.leadEvent.create({
		data: {
			leadId,
			status: nextStatus,
			reason: discardReason,
			via: 'painel',
		},
	})

	refresh()
	return lead
}

export async function saveLeadNoteAction(leadId: string, note: string) {
	await requirePermission('billing:write')
	const trimmed = note.trim()
	await prisma.lead.update({
		where: { id: leadId },
		data: { note: trimmed },
	})
	refresh()
	return { note: trimmed }
}

export async function convertLeadToClientAction(leadId: string) {
	await requirePermission('billing:write')
	const lead = await prisma.lead.findUnique({ where: { id: leadId } })
	if (!lead) throw new Error('Lead não encontrado')
	if (lead.clientId) return { clientId: lead.clientId }

	const address =
		[lead.address, lead.city, lead.state].filter(Boolean).join(', ') || null

	const client = await prisma.client.create({
		data: {
			name: lead.title,
			phone: lead.phone || null,
			address,
		},
		select: { id: true },
	})

	await prisma.$transaction([
		prisma.lead.update({
			where: { id: leadId },
			data: { clientId: client.id, status: 'fechou', reason: null },
		}),
		prisma.leadEvent.create({
			data: { leadId, status: 'fechou', via: 'conversao' },
		}),
	])

	refresh()
	revalidatePath('/dashboard/clients')
	revalidatePath('/dashboard/budgets')
	return { clientId: client.id }
}

export async function deleteLeadAction(leadId: string) {
	await requirePermission('billing:write')
	await prisma.lead.delete({ where: { id: leadId } })
	refresh()
	return { id: leadId }
}
