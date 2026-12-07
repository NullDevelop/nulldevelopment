'use client'

import { ExternalLink, Pencil, Plus } from 'lucide-react'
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
import { type DomainStatus, formatDay } from '@/lib/domains'
import { deleteDomain, saveDomain } from '../_actions'
import type { DomainRow } from '../_data-access/get-domains'

const PAYMENT_URL = 'https://registro.br/'

const statusBadges: Record<DomainStatus, { label: string; style: string }> = {
	congelado: {
		label: 'Congelado',
		style: 'border-red-500/25 bg-red-500/10 text-red-400',
	},
	expirando: {
		label: 'Expirando',
		style: 'border-amber-500/25 bg-amber-500/10 text-amber-400',
	},
	publicado: {
		label: 'Publicado',
		style: 'border-green-500/25 bg-green-500/10 text-green-400',
	},
}

const headerClass =
	'font-mono text-xs text-foreground/40 uppercase tracking-widest text-left px-6 py-4'

const emptyForm = { name: '', expiresOn: '', contact: '' }

export function DomainsManager({ domains }: { domains: DomainRow[] }) {
	const router = useRouter()
	const [search, setSearch] = useState('')
	const [open, setOpen] = useState(false)
	const [editingId, setEditingId] = useState<string | null>(null)
	const [values, setValues] = useState(emptyForm)
	const [isPending, startTransition] = useTransition()

	const term = search.trim().toLowerCase()
	const visible = domains.filter((domain) =>
		`${domain.name} ${domain.contact ?? ''}`.toLowerCase().includes(term),
	)
	const pending = domains.filter((domain) => domain.status !== 'publicado')

	function openForm(domain?: DomainRow) {
		setEditingId(domain?.id ?? null)
		setValues(
			domain
				? {
						name: domain.name,
						expiresOn: domain.expiresOn,
						contact: domain.contact ?? '',
					}
				: emptyForm,
		)
		setOpen(true)
	}

	function setField(key: keyof typeof emptyForm, value: string) {
		setValues((current) => ({ ...current, [key]: value }))
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()

		startTransition(async () => {
			try {
				const { error } = await saveDomain(editingId, values)
				if (error) {
					toast.error(error)
					return
				}
				toast.success('Domínio salvo com sucesso!')
				setOpen(false)
				router.refresh()
			} catch (error) {
				console.error(error)
				toast.error('Não foi possível salvar o domínio.')
			}
		})
	}

	return (
		<div className="flex flex-col gap-6">
			<div className="flex items-center justify-between gap-4">
				<div>
					<h1 className="font-sentient text-3xl font-bold text-foreground">
						Domínios
					</h1>
					<p className="font-mono text-sm text-foreground/40 mt-1">
						{domains.length} cadastrado{domains.length !== 1 ? 's' : ''} ·{' '}
						{pending.length} para pagar
					</p>
				</div>
				<Button onClick={() => openForm()}>
					<Plus className="size-4" />
					Novo domínio
				</Button>
			</div>

			<Input
				value={search}
				onChange={(event) => setSearch(event.target.value)}
				placeholder="Buscar domínio ou contato"
				aria-label="Buscar domínio ou contato"
				className="max-w-sm"
			/>

			<div className="rounded-[2px] border border-white/10 bg-card overflow-hidden">
				{visible.length === 0 ? (
					<div className="flex flex-col items-center justify-center py-16 gap-3">
						<p className="font-mono text-sm text-foreground/30">
							{domains.length === 0
								? 'Nenhum domínio cadastrado.'
								: 'Nenhum domínio encontrado.'}
						</p>
					</div>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full min-w-[760px]">
							<thead>
								<tr className="border-b border-white/5">
									<th className={headerClass}>Domínio</th>
									<th className={headerClass}>Status</th>
									<th className={headerClass}>Expiração</th>
									<th className={headerClass}>Contato</th>
									<th className={`${headerClass} text-right`}>Ações</th>
								</tr>
							</thead>
							<tbody>
								{visible.map((domain) => (
									<tr
										key={domain.id}
										className="border-b border-white/5 last:border-0 hover:bg-white/3 transition-colors"
									>
										<td className="px-6 py-4 font-medium uppercase text-foreground">
											{domain.name}
										</td>
										<td className="px-6 py-4">
											<span
												className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${statusBadges[domain.status].style}`}
											>
												{statusBadges[domain.status].label}
											</span>
										</td>
										<td className="px-6 py-4 font-mono text-xs text-foreground/60">
											{formatDay(domain.expiresOn)}
										</td>
										<td className="px-6 py-4 font-mono text-xs text-foreground/60">
											{domain.contact ?? '—'}
										</td>
										<td className="px-6 py-4">
											<div className="flex items-center justify-end gap-1">
												{domain.status !== 'publicado' && (
													<Button asChild variant="outline" size="sm">
														<a
															href={PAYMENT_URL}
															target="_blank"
															rel="noopener noreferrer"
														>
															Pagar
															<ExternalLink className="size-3" />
														</a>
													</Button>
												)}
												<Button
													type="button"
													variant="ghost"
													size="icon"
													aria-label={`Editar ${domain.name}`}
													onClick={() => openForm(domain)}
												>
													<Pencil className="size-4" />
												</Button>
												<DeleteBillingButton
													entity="domínio"
													successMessage="Domínio excluído com sucesso!"
													onDelete={async () => {
														await deleteDomain(domain.id)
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
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle>
							{editingId ? 'Editar domínio' : 'Novo domínio'}
						</DialogTitle>
						<DialogDescription>
							O status é calculado pela data de expiração.
						</DialogDescription>
					</DialogHeader>
					<form onSubmit={handleSubmit} className="flex flex-col gap-4">
						<div className="flex flex-col gap-2">
							<Label htmlFor="domain-name">Domínio *</Label>
							<Input
								id="domain-name"
								required
								value={values.name}
								onChange={(event) => setField('name', event.target.value)}
								placeholder="exemplo.com.br"
							/>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="domain-expires">Expiração *</Label>
							<Input
								id="domain-expires"
								type="date"
								required
								value={values.expiresOn}
								onChange={(event) => setField('expiresOn', event.target.value)}
							/>
						</div>
						<div className="flex flex-col gap-2">
							<Label htmlFor="domain-contact">Contato</Label>
							<Input
								id="domain-contact"
								value={values.contact}
								onChange={(event) => setField('contact', event.target.value)}
								placeholder="Responsável ou cliente"
							/>
						</div>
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
