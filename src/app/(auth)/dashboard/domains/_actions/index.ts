'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { Prisma } from '@/generated/prisma/client'
import { requirePermission } from '@/lib/permissions'
import { prisma } from '@/lib/prisma'

const DomainSchema = z.object({
	name: z
		.string()
		.trim()
		.toLowerCase()
		.regex(
			/^([a-z0-9à-ÿ]([a-z0-9à-ÿ-]*[a-z0-9à-ÿ])?\.)+[a-z]{2,}$/,
			'Informe um domínio válido, como exemplo.com.br',
		),
	expiresOn: z.iso.date('Informe a data de expiração'),
	contact: z.string().trim().optional(),
})

export type DomainInput = z.input<typeof DomainSchema>

// Erros esperados voltam como retorno: em produção o Next oculta a mensagem
// de exceções lançadas por Server Actions.
export async function saveDomain(id: string | null, input: DomainInput) {
	await requirePermission('billing:write')

	const parsed = DomainSchema.safeParse(input)
	if (!parsed.success) return { error: parsed.error.issues[0].message }

	const data = {
		name: parsed.data.name,
		expiresOn: new Date(parsed.data.expiresOn),
		contact: parsed.data.contact || null,
	}

	try {
		if (id) {
			await prisma.domain.update({ where: { id }, data })
		} else {
			await prisma.domain.create({ data })
		}
	} catch (error) {
		if (
			error instanceof Prisma.PrismaClientKnownRequestError &&
			error.code === 'P2002'
		) {
			return { error: 'Esse domínio já está cadastrado.' }
		}
		throw error
	}

	revalidatePath('/dashboard/domains')
	return { error: null }
}

export async function deleteDomain(id: string) {
	await requirePermission('billing:write')
	await prisma.domain.delete({ where: { id } })
	revalidatePath('/dashboard/domains')
}
