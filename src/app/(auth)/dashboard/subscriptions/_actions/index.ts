'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { parseAmount } from '@/lib/finance'
import { requirePermission } from '@/lib/permissions'
import { prisma } from '@/lib/prisma'
import { type Cycle, shiftDueDate } from '@/lib/subscriptions'

// O limite é o do inteiro do banco (cerca de R$ 21 milhões).
const MAX_CENTS = 2_147_483_647
const INVALID_AMOUNT = 'Informe um valor válido, como 99,90'
const ALREADY_PAID = 'Este vencimento já foi recebido.'

const SubscriptionSchema = z
	.object({
		clientId: z.string(),
		clientName: z.string().trim().min(1, 'Informe o cliente'),
		phone: z.string().trim(),
		service: z.string().trim().min(1, 'Informe o serviço'),
		amount: z.string(),
		cycle: z.enum(['mensal', 'anual']),
		nextDueOn: z.iso.date('Informe o vencimento'),
		endsOn: z.union([z.iso.date(), z.literal('')]),
		active: z.boolean(),
	})
	.refine((data) => !data.endsOn || data.endsOn >= data.nextDueOn, {
		message: 'A última cobrança não pode ser antes do próximo vencimento',
	})

export type SubscriptionInput = z.input<typeof SubscriptionSchema>

function revalidate() {
	revalidatePath('/dashboard/subscriptions')
	revalidatePath('/dashboard/finance')
	revalidatePath('/dashboard')
}

const toCents = (amount: string) => {
	const cents = parseAmount(amount)
	return cents && cents <= MAX_CENTS ? cents : null
}

export async function saveSubscription(
	id: string | null,
	input: SubscriptionInput,
) {
	await requirePermission('billing:write')

	const parsed = SubscriptionSchema.safeParse(input)
	if (!parsed.success) return { error: parsed.error.issues[0].message }

	const { amount, nextDueOn, endsOn, clientId, phone, ...rest } = parsed.data
	const amountCents = toCents(amount)
	if (!amountCents) return { error: INVALID_AMOUNT }

	const current = id
		? await prisma.subscription.findUnique({ where: { id } })
		: null
	// Sem mudar a data, o dia combinado continua (31 não vira 28 para sempre).
	const dueDay =
		current?.nextDueOn.toISOString().slice(0, 10) === nextDueOn
			? current.dueDay
			: Number(nextDueOn.slice(8))

	const data = {
		...rest,
		clientId: clientId || null,
		phone: phone || null,
		amountCents,
		dueDay,
		nextDueOn: new Date(nextDueOn),
		endsOn: endsOn ? new Date(endsOn) : null,
	}

	if (id) {
		await prisma.subscription.update({ where: { id }, data })
	} else {
		await prisma.subscription.create({ data })
	}

	revalidate()
	return { error: null }
}

const PaymentSchema = z.object({
	dueOn: z.iso.date(),
	amount: z.string(),
	date: z.iso.date('Informe a data do recebimento'),
	account: z.string().trim(),
})

export type PaymentInput = z.input<typeof PaymentSchema>

export async function receivePayment(id: string, input: PaymentInput) {
	await requirePermission('billing:write')

	const parsed = PaymentSchema.safeParse(input)
	if (!parsed.success) return { error: parsed.error.issues[0].message }

	const { dueOn, amount, date, account } = parsed.data
	const amountCents = toCents(amount)
	if (!amountCents) return { error: INVALID_AMOUNT }

	const error = await prisma.$transaction(async (tx) => {
		const subscription = await tx.subscription.findUnique({ where: { id } })
		if (!subscription) return 'Cobrança não encontrada.'

		const paid = await tx.financeEntry.findFirst({
			where: { subscriptionId: id, dueOn: new Date(dueOn) },
		})
		if (paid) {
			return `${ALREADY_PAID} Ajuste o próximo vencimento em "Editar".`
		}

		const next = shiftDueDate(
			dueOn,
			subscription.cycle as Cycle,
			subscription.dueDay,
			1,
		)
		const { endsOn } = subscription
		// Só avança se o vencimento ainda for este: um clique duplo não conta.
		const { count } = await tx.subscription.updateMany({
			where: { id, nextDueOn: new Date(dueOn), active: true },
			data: {
				nextDueOn: new Date(next),
				active: !endsOn || next <= endsOn.toISOString().slice(0, 10),
			},
		})
		if (count === 0) return ALREADY_PAID

		await tx.financeEntry.create({
			data: {
				kind: 'recebimento',
				category: 'Mensalidades',
				description: `${subscription.service} - ${subscription.clientName}`,
				amountCents,
				account: account || null,
				date: new Date(date),
				subscriptionId: id,
				dueOn: new Date(dueOn),
			},
		})
		return null
	})

	revalidate()
	return { error }
}

/** Apaga o último recebimento e volta o vencimento para ele. */
export async function undoLastPayment(id: string) {
	await requirePermission('billing:write')

	const entry = await prisma.financeEntry.findFirst({
		where: { subscriptionId: id, dueOn: { not: null } },
		orderBy: { dueOn: 'desc' },
	})
	if (!entry?.dueOn) return { error: 'Não há recebimento para desfazer.' }

	await prisma.$transaction([
		prisma.financeEntry.delete({ where: { id: entry.id } }),
		prisma.subscription.update({
			where: { id },
			data: { nextDueOn: entry.dueOn, active: true },
		}),
	])

	revalidate()
	return { error: null }
}

/** O que já entrou no Financeiro permanece lá. */
export async function deleteSubscription(id: string) {
	await requirePermission('billing:write')
	await prisma.subscription.delete({ where: { id } })
	revalidate()
}
