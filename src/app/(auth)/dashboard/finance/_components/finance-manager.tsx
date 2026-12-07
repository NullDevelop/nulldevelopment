'use client'

import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FormEvent, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { DeleteBillingButton } from '@/components/billing/delete-billing-button'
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
import { formatDay } from '@/lib/domains'
import {
	type FinanceItem,
	type FinanceKind,
	financeCategories,
	maskAmount,
	shiftMonth,
	summarize,
	summarizeYear,
} from '@/lib/finance'
import { deleteEntry, type EntryInput, saveEntry } from '../_actions'

const headerClass =
	'font-mono text-xs text-foreground/40 uppercase tracking-widest text-left px-6 py-4'
const selectClass =
	'h-9 w-full rounded-md border border-input bg-background px-3 text-sm'
const cardClass = 'rounded-[2px] border border-white/10 bg-card p-4'

const money = (cents: number) => formatCurrency(cents / 100)

function monthLabel(month: string) {
	return new Intl.DateTimeFormat('pt-BR', {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC',
	}).format(new Date(`${month}-01`))
}

export function FinanceManager({
	items,
	month,
	today,
}: {
	items: FinanceItem[]
	month: string
	today: string
}) {
	const router = useRouter()
	const [open, setOpen] = useState(false)
	const [editingId, setEditingId] = useState<string | null>(null)
	const [values, setValues] = useState<EntryInput>(emptyForm)
	const [isPending, startTransition] = useTransition()

	const summary = summarize(items, month)
	const yearBalance = summarizeYear(items, month)
	const accounts = [...new Set(items.flatMap((item) => item.account ?? []))]

	function emptyForm(): EntryInput {
		return {
			kind: 'gasto',
			description: '',
			category: financeCategories.gasto[0],
			amount: '',
			account: '',
			date: today.startsWith(month) ? today : `${month}-01`,
			monthly: false,
			endsOn: '',
		}
	}

	function openForm(item?: FinanceItem) {
		setEditingId(item?.id ?? null)
		setValues(
			item
				? {
						kind: item.kind,
						description: item.description,
						category: item.category,
						amount: maskAmount(String(item.amountCents)),
						account: item.account ?? '',
						date: item.date,
						monthly: item.monthly,
						endsOn: item.endsOn ?? '',
					}
				: emptyForm(),
		)
		setOpen(true)
	}

	function setField<K extends keyof EntryInput>(key: K, value: EntryInput[K]) {
		setValues((current) => ({ ...current, [key]: value }))
	}

	function setKind(kind: FinanceKind) {
		setValues((current) => ({
			...current,
			kind,
			category: financeCategories[kind][0],
		}))
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()

		startTransition(async () => {
			try {
				const { error } = await saveEntry(editingId, values)
				if (error) {
					toast.error(error)
					return
				}
				toast.success('Lançamento salvo com sucesso!')
				setOpen(false)
				router.refresh()
			} catch (error) {
				console.error(error)
				toast.error('Não foi possível salvar o lançamento.')
			}
		})
	}

	const totals = [
		{ label: 'Entrou', value: summary.received, style: 'text-green-400' },
		{ label: 'Saiu', value: summary.spent, style: 'text-red-400' },
		{
			label: 'Saldo do mês',
			value: summary.balance,
			style: summary.balance < 0 ? 'text-red-400' : 'text-foreground',
		},
		{
			label: `Saldo de ${month.slice(0, 4)} até aqui`,
			value: yearBalance,
			style: yearBalance < 0 ? 'text-red-400' : 'text-foreground',
		},
	]

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h1 className="font-sentient text-3xl font-bold text-foreground">
						Financeiro
					</h1>
					<div className="mt-1 flex items-center gap-2">
						<Button asChild variant="ghost" size="icon">
							<Link
								href={`?mes=${shiftMonth(month, -1)}`}
								aria-label="Mês anterior"
							>
								<ChevronLeft className="size-4" />
							</Link>
						</Button>
						<span className="font-mono text-sm text-foreground/60">
							{monthLabel(month)}
						</span>
						<Button asChild variant="ghost" size="icon">
							<Link
								href={`?mes=${shiftMonth(month, 1)}`}
								aria-label="Próximo mês"
							>
								<ChevronRight className="size-4" />
							</Link>
						</Button>
					</div>
				</div>
				<Button onClick={() => openForm()}>
					<Plus className="size-4" />
					Novo lançamento
				</Button>
			</div>

			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{totals.map((total) => (
					<div key={total.label} className={cardClass}>
						<p className="font-mono text-xs uppercase tracking-widest text-foreground/40">
							{total.label}
						</p>
						<p className={`mt-2 text-2xl font-bold ${total.style}`}>
							{money(total.value)}
						</p>
					</div>
				))}
			</div>

			{summary.byCategory.length > 0 && (
				<section className={cardClass}>
					<h2 className="font-mono text-xs uppercase tracking-widest text-foreground/40">
						Para onde foi
					</h2>
					<ul className="mt-3 flex flex-col gap-3">
						{summary.byCategory.map(([category, cents]) => (
							<li key={category} className="flex flex-col gap-1">
								<div className="flex justify-between gap-4 font-mono text-xs">
									<span>{category}</span>
									<span>{money(cents)}</span>
								</div>
								<div className="h-1 rounded-full bg-white/5">
									<div
										className="h-full rounded-full bg-primary"
										style={{ width: `${(cents / summary.spent) * 100}%` }}
									/>
								</div>
							</li>
						))}
					</ul>
				</section>
			)}

			<div className="rounded-[2px] border border-white/10 bg-card overflow-hidden">
				{summary.entries.length === 0 ? (
					<p className="py-16 text-center font-mono text-sm text-foreground/30">
						Nenhum lançamento neste mês.
					</p>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full min-w-[860px]">
							<thead>
								<tr className="border-b border-white/5">
									<th className={headerClass}>Data</th>
									<th className={headerClass}>Descrição</th>
									<th className={headerClass}>Categoria</th>
									<th className={headerClass}>Conta/cartão</th>
									<th className={`${headerClass} text-right`}>Valor</th>
									<th className={`${headerClass} text-right`}>Ações</th>
								</tr>
							</thead>
							<tbody>
								{summary.entries.map((entry) => (
									<tr
										key={entry.id}
										className="border-b border-white/5 last:border-0 hover:bg-white/3 transition-colors"
									>
										<td className="px-6 py-4 font-mono text-xs text-foreground/60">
											{formatDay(entry.day)}
										</td>
										<td className="px-6 py-4">
											<span className="font-medium text-foreground">
												{entry.description}
											</span>
											{entry.monthly && (
												<span className="block font-mono text-[10px] text-foreground/30">
													Fixo mensal
													{entry.endsOn
														? ` até ${monthLabel(entry.endsOn)}`
														: ''}
												</span>
											)}
										</td>
										<td className="px-6 py-4 font-mono text-xs text-foreground/60">
											{entry.category}
										</td>
										<td className="px-6 py-4 font-mono text-xs text-foreground/60">
											{entry.account ?? '—'}
										</td>
										<td
											className={`px-6 py-4 text-right font-mono text-sm ${entry.kind === 'gasto' ? 'text-red-400' : 'text-green-400'}`}
										>
											{entry.kind === 'gasto' ? '− ' : '+ '}
											{money(entry.amountCents)}
										</td>
										<td className="px-6 py-4">
											<div className="flex justify-end gap-1">
												<Button
													type="button"
													variant="ghost"
													size="icon"
													aria-label={`Editar ${entry.description}`}
													onClick={() => openForm(entry)}
												>
													<Pencil className="size-4" />
												</Button>
												<DeleteBillingButton
													entity={
														entry.monthly
															? 'lançamento fixo (de todos os meses)'
															: 'lançamento'
													}
													successMessage="Lançamento excluído com sucesso!"
													onDelete={async () => {
														await deleteEntry(entry.id)
														router.refresh()
													}}
												/>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
					<DialogHeader>
						<DialogTitle>
							{editingId ? 'Editar lançamento' : 'Novo lançamento'}
						</DialogTitle>
						<DialogDescription>
							{values.monthly
								? 'Se o preço mudar, informe o último mês neste e crie outro, para não alterar o passado.'
								: 'Registre um gasto ou um recebimento da empresa.'}
						</DialogDescription>
					</DialogHeader>
					<form onSubmit={handleSubmit} className="flex flex-col gap-4">
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="flex flex-col gap-2">
								<Label htmlFor="entry-kind">Tipo</Label>
								<select
									id="entry-kind"
									className={selectClass}
									value={values.kind}
									onChange={(event) =>
										setKind(event.target.value as FinanceKind)
									}
								>
									<option value="gasto">Gasto</option>
									<option value="recebimento">Recebimento</option>
								</select>
							</div>
							<div className="flex flex-col gap-2">
								<Label htmlFor="entry-category">Categoria</Label>
								<select
									id="entry-category"
									className={selectClass}
									value={values.category}
									onChange={(event) => setField('category', event.target.value)}
								>
									{financeCategories[values.kind].map((category) => (
										<option key={category}>{category}</option>
									))}
								</select>
							</div>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="entry-description">Descrição *</Label>
							<Input
								id="entry-description"
								required
								value={values.description}
								onChange={(event) =>
									setField('description', event.target.value)
								}
								placeholder="Ex.: Claude, internet do escritório"
							/>
						</div>
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="flex flex-col gap-2">
								<Label htmlFor="entry-amount">Valor *</Label>
								<Input
									id="entry-amount"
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
								<Label htmlFor="entry-date">
									{values.monthly ? 'Primeira cobrança *' : 'Data *'}
								</Label>
								<Input
									id="entry-date"
									type="date"
									required
									value={values.date}
									onChange={(event) => setField('date', event.target.value)}
								/>
							</div>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="entry-account">
								{values.kind === 'gasto'
									? 'Saiu de qual conta/cartão'
									: 'Entrou em qual conta'}
							</Label>
							<Input
								id="entry-account"
								list="entry-accounts"
								value={values.account}
								onChange={(event) => setField('account', event.target.value)}
								placeholder="Ex.: Nubank PJ, cartão Inter"
							/>
							<datalist id="entry-accounts">
								{accounts.map((account) => (
									<option key={account} value={account} />
								))}
							</datalist>
						</div>
						<label className="flex items-center gap-2 text-sm">
							<input
								type="checkbox"
								checked={values.monthly}
								onChange={(event) => setField('monthly', event.target.checked)}
							/>
							Fixo: repete todo mês
						</label>
						{values.monthly && (
							<div className="flex flex-col gap-2">
								<Label htmlFor="entry-ends">Último mês (se encerrou)</Label>
								<Input
									id="entry-ends"
									type="month"
									value={values.endsOn}
									onChange={(event) => setField('endsOn', event.target.value)}
								/>
							</div>
						)}
						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setOpen(false)}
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
		</div>
	)
}
