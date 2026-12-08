'use client'

import {
	Check,
	FileText,
	MessageCircle,
	Pencil,
	Plus,
	Undo2,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type FormEvent, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { DeleteBillingButton } from '@/components/billing/delete-billing-button'
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatCurrency } from '@/lib/billing-format'
import { daysUntil, describeDaysLeft, formatDay } from '@/lib/domains'
import { maskAmount } from '@/lib/finance'
import {
	type Cycle,
	chargeMessage,
	groupByClient,
	lateAmount,
	type SubscriptionStatus,
	subscriptionStatus,
	suggestFromQuote,
	whatsappLink,
} from '@/lib/subscriptions'
import {
	deleteSubscription,
	type PaymentInput,
	receivePayment,
	type SubscriptionInput,
	saveSubscription,
	undoLastPayment,
} from '../_actions'
import type {
	QuoteOption,
	SubscriptionRow,
} from '../_data-access/get-subscriptions'

const headerClass =
	'font-mono text-xs text-foreground/40 uppercase tracking-widest text-left px-6 py-4'
const selectClass =
	'h-9 w-full rounded-md border border-input bg-background px-3 text-sm'
const cardClass = 'rounded-[2px] border border-white/10 bg-card p-4'

const statusStyles: Record<SubscriptionStatus, string> = {
	atrasada: 'text-red-400',
	'vence em breve': 'text-amber-400',
	'em dia': 'text-green-400',
	encerrada: 'text-foreground/30',
}

const money = (cents: number) => formatCurrency(cents / 100)
const amountText = (cents: number) => maskAmount(String(cents))

interface ClientOption {
	id: string
	name: string
	phone: string | null
}

export function SubscriptionsManager({
	subscriptions,
	clients,
	quotes,
	accounts,
	today,
}: {
	subscriptions: SubscriptionRow[]
	clients: ClientOption[]
	quotes: QuoteOption[]
	accounts: string[]
	today: string
}) {
	const router = useRouter()
	const [formOpen, setFormOpen] = useState(false)
	const [editingId, setEditingId] = useState<string | null>(null)
	const [values, setValues] = useState<SubscriptionInput>(emptyForm)
	const [paying, setPaying] = useState<SubscriptionRow | null>(null)
	const [payment, setPayment] = useState<PaymentInput>({
		dueOn: today,
		amount: '',
		date: today,
		account: '',
	})
	const [quoteOpen, setQuoteOpen] = useState(false)
	const [quoteId, setQuoteId] = useState(quotes[0]?.id ?? '')
	const [quoteStart, setQuoteStart] = useState(today)
	const [isPending, startTransition] = useTransition()

	const rows = subscriptions.map((subscription) => ({
		...subscription,
		status: subscriptionStatus(subscription, today),
	}))
	const activeTotal = (cycle: Cycle) =>
		rows
			.filter((row) => row.active && row.cycle === cycle)
			.reduce((total, row) => total + row.amountCents, 0)
	const count = (status: SubscriptionStatus) =>
		rows.filter((row) => row.status === status).length

	const groups = groupByClient(subscriptions, today)
	// Já abre quem precisa de atenção; o resto o clique abre.
	const [openGroups, setOpenGroups] = useState(() =>
		groups
			.filter(
				(group) =>
					group.status === 'atrasada' || group.status === 'vence em breve',
			)
			.map((group) => group.key),
	)

	const quote = quotes.find((option) => option.id === quoteId)
	const suggestions =
		quote && quoteStart ? suggestFromQuote(quote, quoteStart) : []

	function emptyForm(): SubscriptionInput {
		return {
			clientId: '',
			clientName: '',
			phone: '',
			service: '',
			amount: '',
			cycle: 'mensal',
			nextDueOn: today,
			endsOn: '',
			active: true,
		}
	}

	function openForm(row?: SubscriptionRow) {
		setEditingId(row?.id ?? null)
		setValues(
			row
				? {
						clientId: row.clientId ?? '',
						clientName: row.clientName,
						phone: row.phone ?? '',
						service: row.service,
						amount: amountText(row.amountCents),
						cycle: row.cycle,
						nextDueOn: row.nextDueOn,
						endsOn: row.endsOn ?? '',
						active: row.active,
					}
				: emptyForm(),
		)
		setFormOpen(true)
	}

	function applySuggestion(suggestion: (typeof suggestions)[number]) {
		if (!quote) return
		setEditingId(null)
		setValues({
			clientId: quote.clientId ?? '',
			clientName: quote.clientName,
			phone: quote.phone ?? '',
			service: suggestion.service,
			amount: amountText(suggestion.amountCents),
			cycle: suggestion.cycle,
			nextDueOn: suggestion.nextDueOn,
			endsOn: suggestion.endsOn ?? '',
			active: true,
		})
		setQuoteOpen(false)
		setFormOpen(true)
	}

	function openPayment(row: SubscriptionRow) {
		const daysLate = -daysUntil(row.nextDueOn, today)
		setPayment({
			dueOn: row.nextDueOn,
			amount: amountText(lateAmount(row.amountCents, daysLate)),
			date: today,
			account: '',
		})
		setPaying(row)
	}

	function setField<K extends keyof SubscriptionInput>(
		key: K,
		value: SubscriptionInput[K],
	) {
		setValues((current) => ({ ...current, [key]: value }))
	}

	function selectClient(id: string) {
		const client = clients.find((option) => option.id === id)
		setValues((current) => ({
			...current,
			clientId: id,
			clientName: client?.name ?? current.clientName,
			phone: client?.phone ?? current.phone,
		}))
	}

	function run(
		action: () => Promise<{ error: string | null }>,
		success: string,
		onDone?: () => void,
	) {
		startTransition(async () => {
			try {
				const { error } = await action()
				if (error) {
					toast.error(error)
				} else {
					toast.success(success)
					onDone?.()
				}
				router.refresh()
			} catch (error) {
				console.error(error)
				toast.error('Não foi possível concluir.')
			}
		})
	}

	function handleSave(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		run(
			() => saveSubscription(editingId, values),
			'Cobrança salva com sucesso!',
			() => setFormOpen(false),
		)
	}

	function handlePayment(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		if (!paying) return
		run(
			() => receivePayment(paying.id, payment),
			'Recebimento lançado no Financeiro!',
			() => setPaying(null),
		)
	}

	const totals = [
		{ label: 'Mensal ativo', value: money(activeTotal('mensal')), style: '' },
		{ label: 'Anual ativo', value: money(activeTotal('anual')), style: '' },
		{
			label: 'Vencem em breve',
			value: count('vence em breve'),
			style: 'text-amber-400',
		},
		{ label: 'Atrasadas', value: count('atrasada'), style: 'text-red-400' },
	]

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="font-sentient text-3xl font-bold text-foreground">
						Mensalidades
					</h1>
					<p className="mt-1 font-mono text-sm text-foreground/40">
						O que cada cliente paga e quando vence.
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button
						variant="outline"
						onClick={() => setQuoteOpen(true)}
						disabled={quotes.length === 0}
					>
						<FileText className="size-4" />
						Do orçamento
					</Button>
					<Button onClick={() => openForm()}>
						<Plus className="size-4" />
						Nova cobrança
					</Button>
				</div>
			</div>

			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{totals.map((total) => (
					<div key={total.label} className={cardClass}>
						<p className="font-mono text-xs uppercase tracking-widest text-foreground/40">
							{total.label}
						</p>
						<p className={`mt-2 text-2xl font-bold ${total.style}`}>
							{total.value}
						</p>
					</div>
				))}
			</div>

			<div className="rounded-[2px] border border-white/10 bg-card overflow-hidden">
				{rows.length === 0 ? (
					<p className="py-16 text-center font-mono text-sm text-foreground/30">
						Nenhuma cobrança cadastrada.
					</p>
				) : (
					<Accordion
						type="multiple"
						value={openGroups}
						onValueChange={setOpenGroups}
					>
						{groups.map((group) => (
							<AccordionItem
								key={group.key}
								value={group.key}
								className="border-white/5"
							>
								<AccordionTrigger className="items-center rounded-none px-6 hover:bg-white/3 hover:no-underline">
									<span className="flex flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-1">
										<span>
											<span className="block text-base text-foreground">
												{group.clientName}
											</span>
											<span className="block font-mono text-xs font-normal text-foreground/40">
												{group.charges.length === 1
													? '1 cobrança'
													: `${group.charges.length} cobranças`}
												{group.monthlyCents > 0 &&
													` · ${money(group.monthlyCents)}/mês`}
												{group.yearlyCents > 0 &&
													` · ${money(group.yearlyCents)}/ano`}
											</span>
										</span>
										<span
											className={`font-mono text-xs font-normal ${statusStyles[group.status]}`}
										>
											{group.status}
											{group.status !== 'encerrada' &&
												` · ${formatDay(group.nextDueOn)}`}
										</span>
									</span>
								</AccordionTrigger>
								<AccordionContent className="border-t border-white/5 bg-black/20 pb-0">
									<div className="overflow-x-auto">
										<table className="w-full min-w-[820px]">
											<thead>
												<tr className="border-b border-white/5">
													<th className={headerClass}>Serviço</th>
													<th className={headerClass}>Valor</th>
													<th className={headerClass}>Vencimento</th>
													<th className={headerClass}>Situação</th>
													<th className={`${headerClass} text-right`}>Ações</th>
												</tr>
											</thead>
											<tbody>
												{group.charges.map((row) => {
													const link = whatsappLink(
														row.phone,
														chargeMessage(row, today),
													)
													const daysLeft = daysUntil(row.nextDueOn, today)
													return (
														<tr
															key={row.id}
															className="border-b border-white/5 last:border-0 hover:bg-white/3 transition-colors"
														>
															<td className="px-6 py-4 font-medium text-foreground">
																{row.service}
															</td>
															<td className="px-6 py-4 font-mono text-sm">
																{money(row.amountCents)}
																<span className="text-foreground/40">
																	/{row.cycle === 'mensal' ? 'mês' : 'ano'}
																</span>
																{row.status === 'atrasada' && (
																	<span className="block text-xs text-red-400">
																		hoje:{' '}
																		{money(
																			lateAmount(row.amountCents, -daysLeft),
																		)}
																	</span>
																)}
															</td>
															<td className="px-6 py-4 font-mono text-xs text-foreground/60">
																{row.active ? formatDay(row.nextDueOn) : '—'}
																{row.active && row.endsOn && (
																	<span className="block text-foreground/30">
																		última em {formatDay(row.endsOn)}
																	</span>
																)}
															</td>
															<td
																className={`px-6 py-4 font-mono text-xs ${statusStyles[row.status]}`}
															>
																{row.status}
																{(row.status === 'atrasada' ||
																	row.status === 'vence em breve') && (
																	<span className="block">
																		{describeDaysLeft(daysLeft)}
																	</span>
																)}
															</td>
															<td className="px-6 py-4">
																<div className="flex items-center justify-end gap-1">
																	{row.active && link && (
																		<Button asChild variant="ghost" size="icon">
																			<a
																				href={link}
																				target="_blank"
																				rel="noopener noreferrer"
																				aria-label={`Cobrar ${row.clientName} no WhatsApp`}
																				title="Cobrar no WhatsApp"
																			>
																				<MessageCircle className="size-4" />
																			</a>
																		</Button>
																	)}
																	{row.active && (
																		<Button
																			type="button"
																			variant="outline"
																			size="sm"
																			onClick={() => openPayment(row)}
																		>
																			<Check className="size-4" />
																			Recebi
																		</Button>
																	)}
																	{row.lastPaidDueOn && (
																		<Button
																			type="button"
																			variant="ghost"
																			size="icon"
																			disabled={isPending}
																			aria-label={`Desfazer o recebimento de ${formatDay(row.lastPaidDueOn)}`}
																			title={`Desfazer o recebimento de ${formatDay(row.lastPaidDueOn)}`}
																			onClick={() => {
																				if (
																					window.confirm(
																						`Desfazer o recebimento do vencimento ${formatDay(row.lastPaidDueOn ?? '')}? Ele sai do Financeiro.`,
																					)
																				) {
																					run(
																						() => undoLastPayment(row.id),
																						'Recebimento desfeito.',
																					)
																				}
																			}}
																		>
																			<Undo2 className="size-4" />
																		</Button>
																	)}
																	<Button
																		type="button"
																		variant="ghost"
																		size="icon"
																		aria-label={`Editar ${row.service} de ${row.clientName}`}
																		onClick={() => openForm(row)}
																	>
																		<Pencil className="size-4" />
																	</Button>
																	<DeleteBillingButton
																		entity="cobrança"
																		successMessage="Cobrança excluída com sucesso!"
																		onDelete={async () => {
																			await deleteSubscription(row.id)
																			router.refresh()
																		}}
																	/>
																</div>
															</td>
														</tr>
													)
												})}
											</tbody>
										</table>
									</div>
								</AccordionContent>
							</AccordionItem>
						))}
					</Accordion>
				)}
			</div>

			<Dialog open={formOpen} onOpenChange={setFormOpen}>
				<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
					<DialogHeader>
						<DialogTitle>
							{editingId ? 'Editar cobrança' : 'Nova cobrança'}
						</DialogTitle>
						<DialogDescription>
							Nada é enviado ao cliente automaticamente.
						</DialogDescription>
					</DialogHeader>
					<form onSubmit={handleSave} className="flex flex-col gap-4">
						{clients.length > 0 && (
							<div className="flex flex-col gap-2">
								<Label htmlFor="subscription-client">Cliente cadastrado</Label>
								<select
									id="subscription-client"
									className={selectClass}
									value={values.clientId}
									onChange={(event) => selectClient(event.target.value)}
								>
									<option value="">Informar manualmente</option>
									{clients.map((client) => (
										<option key={client.id} value={client.id}>
											{client.name}
										</option>
									))}
								</select>
							</div>
						)}
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="flex flex-col gap-2">
								<Label htmlFor="subscription-name">Cliente *</Label>
								<Input
									id="subscription-name"
									required
									value={values.clientName}
									onChange={(event) =>
										setField('clientName', event.target.value)
									}
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="subscription-phone">WhatsApp</Label>
								<Input
									id="subscription-phone"
									type="tel"
									value={values.phone}
									onChange={(event) => setField('phone', event.target.value)}
									placeholder="(41) 99999-9999"
								/>
							</div>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="subscription-service">Serviço *</Label>
							<Input
								id="subscription-service"
								required
								value={values.service}
								onChange={(event) => setField('service', event.target.value)}
								placeholder="Ex.: Hospedagem, manutenção, domínio"
							/>
						</div>
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="flex flex-col gap-2">
								<Label htmlFor="subscription-amount">Valor *</Label>
								<Input
									id="subscription-amount"
									required
									inputMode="numeric"
									value={values.amount}
									onChange={(event) =>
										setField('amount', maskAmount(event.target.value))
									}
									placeholder="R$ 0,00"
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="subscription-cycle">Cobrança</Label>
								<select
									id="subscription-cycle"
									className={selectClass}
									value={values.cycle}
									onChange={(event) =>
										setField('cycle', event.target.value as Cycle)
									}
								>
									<option value="mensal">Mensal</option>
									<option value="anual">Anual</option>
								</select>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="subscription-due">Próximo vencimento *</Label>
								<Input
									id="subscription-due"
									type="date"
									required
									value={values.nextDueOn}
									onChange={(event) =>
										setField('nextDueOn', event.target.value)
									}
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="subscription-ends">Última (se tiver fim)</Label>
								<Input
									id="subscription-ends"
									type="date"
									value={values.endsOn}
									onChange={(event) => setField('endsOn', event.target.value)}
								/>
							</div>
						</div>
						<label className="flex items-center gap-2 text-sm">
							<input
								type="checkbox"
								checked={!values.active}
								onChange={(event) => setField('active', !event.target.checked)}
							/>
							Encerrada: parar de cobrar e de avisar
						</label>
						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setFormOpen(false)}
							>
								Cancelar
							</Button>
							<Button type="submit" disabled={isPending}>
								Salvar
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<Dialog open={paying !== null} onOpenChange={() => setPaying(null)}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Registrar recebimento</DialogTitle>
						<DialogDescription>
							{paying &&
								`${paying.service} de ${paying.clientName}, vencimento ${formatDay(paying.nextDueOn)}.`}
							{paying &&
								paying.nextDueOn < today &&
								' O valor já vem com multa e juros; ajuste se combinou outro.'}
						</DialogDescription>
					</DialogHeader>
					<form onSubmit={handlePayment} className="flex flex-col gap-4">
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="flex flex-col gap-2">
								<Label htmlFor="payment-amount">Valor recebido *</Label>
								<Input
									id="payment-amount"
									required
									inputMode="numeric"
									value={payment.amount}
									onChange={(event) =>
										setPayment({
											...payment,
											amount: maskAmount(event.target.value),
										})
									}
								/>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="payment-date">Data *</Label>
								<Input
									id="payment-date"
									type="date"
									required
									value={payment.date}
									onChange={(event) =>
										setPayment({ ...payment, date: event.target.value })
									}
								/>
							</div>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="payment-account">Entrou em qual conta</Label>
							<Input
								id="payment-account"
								list="payment-accounts"
								value={payment.account}
								onChange={(event) =>
									setPayment({ ...payment, account: event.target.value })
								}
							/>
							<datalist id="payment-accounts">
								{accounts.map((account) => (
									<option key={account} value={account} />
								))}
							</datalist>
						</div>
						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setPaying(null)}
							>
								Cancelar
							</Button>
							<Button type="submit" disabled={isPending}>
								Confirmar
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>

			<Dialog open={quoteOpen} onOpenChange={setQuoteOpen}>
				<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
					<DialogHeader>
						<DialogTitle>Cobranças do orçamento</DialogTitle>
						<DialogDescription>
							Escolha o que cadastrar; dá para ajustar antes de salvar.
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-4">
						<div className="flex flex-col gap-2">
							<Label htmlFor="quote-select">Orçamento</Label>
							<select
								id="quote-select"
								className={selectClass}
								value={quoteId}
								onChange={(event) => setQuoteId(event.target.value)}
							>
								{quotes.map((option) => (
									<option key={option.id} value={option.id}>
										{option.label}
									</option>
								))}
							</select>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="quote-start">Contando a partir da entrega</Label>
							<Input
								id="quote-start"
								type="date"
								value={quoteStart}
								onChange={(event) => setQuoteStart(event.target.value)}
							/>
						</div>
						<ul className="flex flex-col gap-2">
							{suggestions.map((suggestion) => {
								const saved = subscriptions.some(
									(row) =>
										row.clientName === quote?.clientName &&
										row.service === suggestion.service,
								)
								return (
									<li
										key={`${suggestion.service}-${suggestion.cycle}`}
										className="flex items-center justify-between gap-4 border border-white/10 p-3"
									>
										<span className="text-sm">
											{suggestion.service}
											<span className="block font-mono text-xs text-foreground/40">
												{money(suggestion.amountCents)}/
												{suggestion.cycle === 'mensal' ? 'mês' : 'ano'} · 1ª em{' '}
												{formatDay(suggestion.nextDueOn)}
											</span>
										</span>
										<Button
											type="button"
											size="sm"
											variant="outline"
											disabled={saved}
											onClick={() => applySuggestion(suggestion)}
										>
											{saved ? 'Já cadastrada' : 'Usar'}
										</Button>
									</li>
								)
							})}
						</ul>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	)
}
