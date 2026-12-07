import { buildContractClauses, standardClauses } from '@/lib/contract-clauses'
import { todayInSaoPaulo } from '@/lib/domains'
import { prisma } from '@/lib/prisma'

export async function getContracts() {
	const contracts = await prisma.contract.findMany({
		include: { quote: true, client: true },
		orderBy: { createdAt: 'desc' },
	})

	return contracts.map((contract) => ({
		id: contract.id,
		number: contract.number,
		title: contract.title,
		status: contract.status,
		clientName: contract.client?.name ?? contract.clientName,
		totalValue: contract.totalValue,
		providerSigned: contract.providerSigned,
		clientSigned: contract.clientSigned,
		quote: contract.quote
			? { number: contract.quote.number, title: contract.quote.title }
			: null,
		startDate: contract.startDate?.toISOString() ?? null,
		createdAt: contract.createdAt.toISOString(),
	}))
}

export type ContractRow = Awaited<ReturnType<typeof getContracts>>[number]

export async function getContractById(id: string) {
	const contract = await prisma.contract.findUnique({
		where: { id },
		include: { quote: true, client: true },
	})

	if (!contract) return null

	return {
		id: contract.id,
		number: contract.number,
		title: contract.title,
		status: contract.status,
		clientName: contract.client?.name ?? contract.clientName,
		clientEmail: contract.client?.email ?? contract.clientEmail,
		clientDocument: contract.clientDocument,
		clientAddress: contract.clientAddress,
		totalValue: contract.totalValue,
		objectClause: contract.objectClause,
		timelineClause: contract.timelineClause,
		paymentClause: contract.paymentClause,
		ipClause: contract.ipClause,
		warrantyClause: contract.warrantyClause,
		lateClause: contract.lateClause,
		terminationClause: contract.terminationClause,
		forumClause: contract.forumClause,
		startDate: contract.startDate?.toISOString() ?? null,
		endDate: contract.endDate?.toISOString() ?? null,
		createdAt: contract.createdAt.toISOString(),
		providerSigned: contract.providerSigned,
		providerSignedAt: contract.providerSignedAt?.toISOString() ?? null,
		providerSignerName: contract.providerSignerName,
		providerSignatureHash: contract.providerSignatureHash,
		clientSigned: contract.clientSigned,
		clientSignedAt: contract.clientSignedAt?.toISOString() ?? null,
		clientSignerName: contract.clientSignerName,
		clientSignatureHash: contract.clientSignatureHash,
		publicToken: contract.publicToken,
		quote: contract.quote
			? {
					id: contract.quote.id,
					number: contract.quote.number,
					title: contract.quote.title,
				}
			: null,
	}
}

export type ContractDetailData = NonNullable<
	Awaited<ReturnType<typeof getContractById>>
>

export async function getContractFormData(id: string) {
	const contract = await prisma.contract.findUnique({ where: { id } })

	if (!contract) return null

	return {
		id: contract.id,
		title: contract.title,
		clientId: contract.clientId,
		clientName: contract.clientName,
		clientEmail: contract.clientEmail,
		clientDocument: contract.clientDocument,
		clientAddress: contract.clientAddress,
		quoteId: contract.quoteId,
		objectClause: contract.objectClause,
		timelineClause: contract.timelineClause,
		paymentClause: contract.paymentClause,
		ipClause: contract.ipClause,
		warrantyClause: contract.warrantyClause,
		lateClause: contract.lateClause,
		terminationClause: contract.terminationClause,
		forumClause: contract.forumClause,
		totalValue: contract.totalValue,
		startDate: contract.startDate?.toISOString() ?? null,
		endDate: contract.endDate?.toISOString() ?? null,
	}
}

export type ContractFormData = NonNullable<
	Awaited<ReturnType<typeof getContractFormData>>
>

export async function getContractFormOptions(quoteId?: string) {
	const [clients, quotes] = await Promise.all([
		prisma.client.findMany({
			select: {
				id: true,
				name: true,
				email: true,
				document: true,
				address: true,
			},
			orderBy: { name: 'asc' },
		}),
		prisma.quote.findMany({
			include: {
				items: { orderBy: { order: 'asc' } },
				bonuses: { orderBy: { order: 'asc' } },
			},
			orderBy: { createdAt: 'desc' },
		}),
	])

	// Cada orçamento já leva o que preenche o formulário ao ser escolhido.
	const quoteOptions = quotes.map((quote) => ({
		id: quote.id,
		number: quote.number,
		clientId: clients.some((client) => client.id === quote.clientId)
			? quote.clientId
			: null,
		clientName: quote.clientName,
		clientEmail: quote.clientEmail,
		totalValue: quote.totalValue,
		quoteTitle: quote.title,
		preset: buildContractClauses(quote),
	}))

	const quote = quoteOptions.find((option) => option.id === quoteId)

	const client = clients.find((option) => option.id === quote?.clientId)

	const initialContract: ContractFormData = {
		...standardClauses,
		id: '',
		title: quote?.preset.title ?? '',
		clientId: quote?.clientId ?? null,
		clientName: quote?.clientName ?? '',
		clientEmail: quote?.clientEmail ?? '',
		clientDocument: client?.document ?? '',
		clientAddress: client?.address ?? '',
		quoteId: quote?.id ?? '',
		objectClause: quote?.preset.objectClause ?? '',
		timelineClause: quote?.preset.timelineClause ?? '',
		paymentClause: quote?.preset.paymentClause ?? '',
		totalValue: quote?.totalValue ?? 0,
		startDate: quote ? todayInSaoPaulo() : '',
		endDate: '',
	}

	return {
		clients,
		quotes: quoteOptions,
		initialContract,
	}
}

export type ContractFormOptions = Awaited<
	ReturnType<typeof getContractFormOptions>
>
