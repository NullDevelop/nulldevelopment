'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { financeCategories, parseAmount } from '@/lib/finance'
import { requirePermission } from '@/lib/permissions'
import { prisma } from '@/lib/prisma'

const EntrySchema = z
	.object({
		kind: z.enum(['gasto', 'recebimento']),
		description: z.string().trim().min(1, 'Informe a descrição'),
		category: z.string(),
		amount: z.string(),
		account: z.string().trim(),
		date: z.iso.date('Informe a data'),
		monthly: z.boolean(),
		endsOn: z.string(),
	})
	.refine((data) => financeCategories[data.kind].includes(data.category), {
		message: 'Escolha a categoria',
	})
	.refine(
		(data) =>
			!data.monthly || !data.endsOn || data.endsOn >= data.date.slice(0, 7),
		{ message: 'O último mês não pode ser antes da primeira cobrança' },
	)

export type EntryInput = z.input<typeof EntrySchema>

export async function saveEntry(id: string | null, input: EntryInput) {
	await requirePermission('billing:write')

	const parsed = EntrySchema.safeParse(input)
	if (!parsed.success) return { error: parsed.error.issues[0].message }

	const { amount, date, endsOn, ...rest } = parsed.data
	const amountCents = parseAmount(amount)
	// O limite é o do inteiro do banco (cerca de R$ 21 milhões).
	if (!amountCents || amountCents > 2_147_483_647) {
		return { error: 'Informe um valor válido, como 99,90' }
	}

	const data = {
		...rest,
		amountCents,
		account: rest.account || null,
		date: new Date(date),
		endsOn: rest.monthly && endsOn ? endsOn : null,
	}

	if (id) {
		await prisma.financeEntry.update({ where: { id }, data })
	} else {
		await prisma.financeEntry.create({ data })
	}

	revalidatePath('/dashboard/finance')
	return { error: null }
}

export async function deleteEntry(id: string) {
	await requirePermission('billing:write')
	await prisma.financeEntry.delete({ where: { id } })
	revalidatePath('/dashboard/finance')
}
