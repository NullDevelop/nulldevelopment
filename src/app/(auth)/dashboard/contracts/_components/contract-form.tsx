'use client'

import { ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
	clauseSections,
	DEADLINE_PLACEHOLDER,
	ipClauses,
} from '@/lib/contract-clauses'
import { todayInSaoPaulo } from '@/lib/domains'
import {
	type ContractInput,
	createContract,
	updateContract,
} from '../_actions/contracts'
import type {
	ContractFormData,
	ContractFormOptions,
} from '../_data-access/get-contracts'

const placeholders: Record<(typeof clauseSections)[number][0], string> = {
	objectClause: 'Descreva o objeto do contrato',
	timelineClause: 'Descreva os prazos de execução',
	paymentClause: 'Descreva valores e condições de pagamento',
	ipClause: 'Descreva a quem pertence o código',
	warrantyClause: 'Descreva a garantia',
	lateClause: 'Descreva multa, juros e suspensão por atraso',
	terminationClause: 'Descreva como o contrato pode ser encerrado',
	forumClause: 'Informe o foro',
}

export function ContractForm({
	clients,
	quotes,
	contract,
}: {
	clients: ContractFormOptions['clients']
	quotes: ContractFormOptions['quotes']
	contract?: ContractFormData
}) {
	const router = useRouter()
	const [isPending, startTransition] = useTransition()
	const editingId = contract?.id
	const linkedClient = clients.find(
		(client) => client.id === contract?.clientId,
	)
	const [clientMode, setClientMode] = useState(
		linkedClient ? linkedClient.id : 'manual',
	)
	const [values, setValues] = useState({
		title: contract?.title ?? '',
		clientName: contract?.clientName || linkedClient?.name || '',
		clientEmail: contract?.clientEmail || linkedClient?.email || '',
		clientDocument: contract?.clientDocument || linkedClient?.document || '',
		clientAddress: contract?.clientAddress || linkedClient?.address || '',
		quoteId: contract?.quoteId ?? '',
		objectClause: contract?.objectClause ?? '',
		timelineClause: contract?.timelineClause ?? '',
		paymentClause: contract?.paymentClause ?? '',
		ipClause: contract?.ipClause ?? '',
		warrantyClause: contract?.warrantyClause ?? '',
		lateClause: contract?.lateClause ?? '',
		terminationClause: contract?.terminationClause ?? '',
		forumClause: contract?.forumClause ?? '',
		totalValue: String(contract?.totalValue ?? 0),
		startDate: contract?.startDate?.slice(0, 10) ?? '',
		endDate: contract?.endDate?.slice(0, 10) ?? '',
	})

	const ipMode =
		Object.entries(ipClauses).find(
			([, text]) => text === values.ipClause,
		)?.[0] ?? 'personalizada'

	function setField(key: keyof typeof values, value: string) {
		setValues((current) => ({ ...current, [key]: value }))
	}

	function handleClientChange(value: string) {
		setClientMode(value)
		const client = clients.find((option) => option.id === value)
		setField('clientName', client?.name ?? '')
		setField('clientEmail', client?.email ?? '')
		setField('clientDocument', client?.document ?? '')
		setField('clientAddress', client?.address ?? '')
	}

	function handleQuoteChange(value: string) {
		const quoteId = value === 'none' ? '' : value
		const quote = quotes.find((option) => option.id === quoteId)
		if (!quote) {
			setField('quoteId', quoteId)
			return
		}

		// Troca só o que está vazio ou veio do orçamento anterior, para não
		// apagar o que foi digitado à mão.
		const previous = quotes.find((option) => option.id === values.quoteId)
		const next = { ...values, quoteId }
		const fill = (key: keyof typeof values, to: string, from?: string) => {
			const current = values[key]
			if (!current.trim() || current === '0' || current === from) next[key] = to
		}

		for (const key of [
			'title',
			'objectClause',
			'timelineClause',
			'paymentClause',
		] as const) {
			fill(key, quote.preset[key], previous?.preset[key])
		}
		fill('totalValue', String(quote.totalValue), String(previous?.totalValue))
		fill('startDate', todayInSaoPaulo())

		if (
			!values.clientName.trim() ||
			values.clientName === previous?.clientName
		) {
			next.clientName = quote.clientName
			next.clientEmail = quote.clientEmail ?? ''
			setClientMode(quote.clientId ?? 'manual')
			const client = clients.find((option) => option.id === quote.clientId)
			next.clientDocument = client?.document ?? ''
			next.clientAddress = client?.address ?? ''
		}

		setValues(next)
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (!values.title.trim()) {
			toast.error('Informe o título do contrato.')
			return
		}
		if (!values.clientName.trim()) {
			toast.error('Informe o cliente.')
			return
		}
		if (!values.clientDocument.trim() || !values.clientAddress.trim()) {
			toast.error('Informe o CPF/CNPJ e o endereço do cliente.')
			return
		}
		if (values.timelineClause.includes(DEADLINE_PLACEHOLDER)) {
			toast.error('Preencha o prazo na cláusula de prazo.')
			return
		}

		const input: ContractInput = {
			title: values.title,
			clientId: clientMode === 'manual' ? undefined : clientMode,
			clientName: values.clientName,
			clientEmail: values.clientEmail || undefined,
			clientDocument: values.clientDocument,
			clientAddress: values.clientAddress,
			quoteId: values.quoteId || undefined,
			objectClause: values.objectClause || undefined,
			timelineClause: values.timelineClause || undefined,
			paymentClause: values.paymentClause || undefined,
			ipClause: values.ipClause || undefined,
			warrantyClause: values.warrantyClause || undefined,
			lateClause: values.lateClause || undefined,
			terminationClause: values.terminationClause || undefined,
			forumClause: values.forumClause || undefined,
			totalValue: Number(values.totalValue) || 0,
			startDate: values.startDate || undefined,
			endDate: values.endDate || undefined,
		}

		startTransition(async () => {
			try {
				const saved = editingId
					? await updateContract(editingId, input)
					: await createContract(input)
				toast.success(
					editingId
						? 'Contrato atualizado com sucesso!'
						: 'Contrato criado com sucesso!',
				)
				router.push(`/dashboard/contracts/${saved.id}`)
				router.refresh()
			} catch (error) {
				console.error(error)
				toast.error('Não foi possível salvar o contrato.')
			}
		})
	}

	return (
		<div className="flex flex-col gap-6">
			<div>
				<Button asChild variant="ghost" size="sm" className="mb-2 -ml-3">
					<Link href="/dashboard/contracts">
						<ArrowLeft className="size-4" />
						Voltar
					</Link>
				</Button>
				<h1 className="font-sentient text-3xl font-bold text-foreground">
					{editingId ? 'Editar contrato' : 'Novo contrato'}
				</h1>
				<p className="font-mono text-sm text-foreground/40 mt-1">
					Configure as cláusulas e as partes do instrumento.
				</p>
			</div>

			<form onSubmit={handleSubmit} className="flex flex-col gap-6">
				<section className="rounded-[2px] border border-white/10 bg-card p-6 flex flex-col gap-5">
					<h2 className="font-mono text-xs uppercase tracking-widest text-primary">
						Identificação
					</h2>
					<div className="grid gap-4 sm:grid-cols-2">
						<div className="flex flex-col gap-2">
							<Label htmlFor="contract-title">Título *</Label>
							<Input
								id="contract-title"
								value={values.title}
								onChange={(event) => setField('title', event.target.value)}
								placeholder="Contrato de desenvolvimento"
							/>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="contract-quote">Orçamento vinculado</Label>
							<Select
								value={values.quoteId || 'none'}
								onValueChange={handleQuoteChange}
							>
								<SelectTrigger id="contract-quote" className="w-full min-w-0">
									<SelectValue placeholder="Selecione um orçamento" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="none">Nenhum</SelectItem>
									{quotes.map((quote) => (
										<SelectItem key={quote.id} value={quote.id}>
											{quote.number} · {quote.quoteTitle}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="contract-client-select">Cliente</Label>
							<Select value={clientMode} onValueChange={handleClientChange}>
								<SelectTrigger id="contract-client-select">
									<SelectValue placeholder="Selecione um cliente" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="manual">Informar manualmente</SelectItem>
									{clients.map((client) => (
										<SelectItem key={client.id} value={client.id}>
											{client.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						{clientMode === 'manual' && (
							<>
								<div className="flex flex-col gap-2">
									<Label htmlFor="contract-client-name">
										Nome do cliente *
									</Label>
									<Input
										id="contract-client-name"
										value={values.clientName}
										onChange={(event) =>
											setField('clientName', event.target.value)
										}
										placeholder="Nome do contratante"
									/>
								</div>
								<div className="flex flex-col gap-2">
									<Label htmlFor="contract-client-email">
										E-mail do cliente
									</Label>
									<Input
										id="contract-client-email"
										type="email"
										value={values.clientEmail}
										onChange={(event) =>
											setField('clientEmail', event.target.value)
										}
										placeholder="contato@empresa.com"
									/>
								</div>
							</>
						)}
						<div className="flex flex-col gap-2">
							<Label htmlFor="contract-client-document">
								CPF/CNPJ do cliente *
							</Label>
							<Input
								id="contract-client-document"
								value={values.clientDocument}
								onChange={(event) =>
									setField('clientDocument', event.target.value)
								}
								placeholder="000.000.000-00"
							/>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="contract-client-address">
								Endereço do cliente *
							</Label>
							<Input
								id="contract-client-address"
								value={values.clientAddress}
								onChange={(event) =>
									setField('clientAddress', event.target.value)
								}
								placeholder="Rua, número, bairro, cidade/UF, CEP"
							/>
						</div>
					</div>
				</section>

				<section className="rounded-[2px] border border-white/10 bg-card p-6 flex flex-col gap-5">
					<h2 className="font-mono text-xs uppercase tracking-widest text-primary">
						Cláusulas
					</h2>
					<div className="flex flex-col gap-2">
						<Label htmlFor="contract-ip-mode">De quem fica o código</Label>
						<select
							id="contract-ip-mode"
							className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
							value={ipMode}
							onChange={(event) =>
								setField(
									'ipClause',
									ipClauses[event.target.value as keyof typeof ipClauses],
								)
							}
						>
							<option value="gestao">
								Cliente recebe o código; eu cuido de manutenção e hospedagem
							</option>
							<option value="transferencia">
								Cliente recebe o código e cuida de tudo
							</option>
							<option value="licenca">
								Código fica comigo (cliente só usa)
							</option>
							{ipMode === 'personalizada' && (
								<option value="personalizada" disabled>
									Texto editado à mão
								</option>
							)}
						</select>
						<p className="font-mono text-xs text-foreground/40">
							Confira se o objeto não diz o contrário do que escolher aqui.
						</p>
					</div>
					{clauseSections.map(([key, label]) => (
						<div className="flex flex-col gap-2" key={key}>
							<Label htmlFor={`contract-${key}`}>{label}</Label>
							<Textarea
								id={`contract-${key}`}
								value={values[key]}
								onChange={(event) => setField(key, event.target.value)}
								placeholder={placeholders[key]}
								rows={4}
								className="max-h-80"
							/>
						</div>
					))}
				</section>

				<section className="rounded-[2px] border border-white/10 bg-card p-6 flex flex-col gap-5">
					<h2 className="font-mono text-xs uppercase tracking-widest text-primary">
						Valores e prazos
					</h2>
					<div className="grid gap-4 sm:grid-cols-3">
						<div className="flex flex-col gap-2">
							<Label htmlFor="contract-total">Valor total (R$) *</Label>
							<Input
								id="contract-total"
								type="number"
								min="0"
								step="any"
								value={values.totalValue}
								onChange={(event) => setField('totalValue', event.target.value)}
							/>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="contract-start">Início</Label>
							<Input
								id="contract-start"
								type="date"
								value={values.startDate}
								onChange={(event) => setField('startDate', event.target.value)}
							/>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="contract-end">Fim</Label>
							<Input
								id="contract-end"
								type="date"
								value={values.endDate}
								onChange={(event) => setField('endDate', event.target.value)}
							/>
						</div>
					</div>
				</section>

				<div className="flex flex-wrap items-center justify-end gap-3">
					<Button asChild type="button" variant="outline">
						<Link href="/dashboard/contracts">Cancelar</Link>
					</Button>
					<Button type="submit" disabled={isPending} className="min-w-44">
						{isPending && <Loader2 className="size-4 animate-spin" />}
						{editingId ? 'Salvar alterações' : 'Criar contrato'}
					</Button>
				</div>
			</form>
		</div>
	)
}
