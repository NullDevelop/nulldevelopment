'use client'

import {
	Filter,
	Loader2,
	Search,
	Sparkles,
	Target,
	Upload,
	Users,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type ChangeEvent, useMemo, useState } from 'react'
import { toast } from 'sonner'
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import { norm } from '@/lib/prospecting/format'
import {
	OPEN_STAGES,
	STAGE_LABELS,
	STAGE_ORDER,
	stageIndex,
} from '@/lib/prospecting/pipeline'
import { STAGE_STYLE, TEMP_STYLE } from '@/lib/prospecting/stage'
import type { LeadStatus } from '@/lib/prospecting/types'
import { cn } from '@/lib/utils'
import type { LeadsPageData } from '../_data-access/get-leads'
import { LeadDetail } from './lead-detail'
import { LeadsNav } from './leads-nav'
import { FitBadge, formatDateTime, StageChip } from './ui-bits'

type StageFilter = '' | 'em_aberto' | LeadStatus
type SortKey = 'recent' | 'fit' | 'title' | 'contact' | 'status'

interface LeadsManagerProps {
	data: LeadsPageData
	initialLeadId?: string
}

export function LeadsManager({ data, initialLeadId }: LeadsManagerProps) {
	const router = useRouter()
	const [query, setQuery] = useState('')
	const [stageFilter, setStageFilter] = useState<StageFilter>('')
	const [sort, setSort] = useState<SortKey>('recent')
	const [selectedId, setSelectedId] = useState<string | null>(
		initialLeadId && data.leads.some((lead) => lead.id === initialLeadId)
			? initialLeadId
			: null,
	)
	const [importOpen, setImportOpen] = useState(false)
	const [file, setFile] = useState<File | null>(null)
	const [importing, setImporting] = useState(false)

	const { leads, counts } = data
	const total = leads.length
	const contacted =
		counts.enviado +
		counts.sem_resposta +
		counts.respondendo +
		counts.fechou +
		counts.perdido

	const stats = [
		{
			label: 'Leads no funil',
			value: total,
			hint: 'importados do Google Maps',
			icon: Users,
		},
		{
			label: 'Quentes',
			value: leads.filter((lead) => lead.fit.temperature === 'quente').length,
			hint: 'fit 70+ para oferta',
			icon: Sparkles,
		},
		{
			label: 'Contatados',
			value: contacted,
			hint: 'já receberam mensagem',
			icon: Target,
		},
		{
			label: 'Taxa de resposta',
			value: data.responseRate == null ? '—' : `${data.responseRate}%`,
			hint: 'entre os contatados',
			icon: Filter,
		},
	]

	const filtered = useMemo(() => {
		const text = norm(query)
		const list = leads.filter((lead) => {
			if (stageFilter === 'em_aberto') {
				if (!OPEN_STAGES.includes(lead.stage)) return false
			} else if (stageFilter && lead.stage !== stageFilter) {
				return false
			}
			if (text) {
				const hay = norm(
					[
						lead.title,
						lead.category,
						lead.address,
						lead.city,
						lead.phone,
						lead.website,
					].join(' '),
				)
				if (!hay.includes(text)) return false
			}
			return true
		})

		return [...list].sort((a, b) => {
			switch (sort) {
				case 'fit':
					return b.fit.score - a.fit.score || a.title.localeCompare(b.title)
				case 'title':
					return a.title.localeCompare(b.title, 'pt-BR')
				case 'contact':
					return (b.lastContactAt ?? '').localeCompare(a.lastContactAt ?? '')
				case 'status':
					return (
						stageIndex(a.stage) - stageIndex(b.stage) ||
						b.fit.score - a.fit.score
					)
				default:
					return b.createdAt.localeCompare(a.createdAt)
			}
		})
	}, [leads, query, stageFilter, sort])

	const selected = leads.find((lead) => lead.id === selectedId) ?? null

	function onPickFile(event: ChangeEvent<HTMLInputElement>) {
		setFile(event.target.files?.[0] ?? null)
	}

	async function runImport() {
		if (!file) {
			toast.error('Escolha o arquivo CSV exportado do scraper.')
			return
		}
		setImporting(true)
		try {
			const formData = new FormData()
			formData.append('file', file)
			const response = await fetch('/api/prospecting/import', {
				method: 'POST',
				body: formData,
			})
			const body = (await response.json()) as {
				error?: string
				total?: number
				created?: number
				updated?: number
				skipped?: number
			}
			if (!response.ok) {
				toast.error(body.error || 'Não foi possível importar o CSV.')
				return
			}
			toast.success(
				`${body.total ?? 0} linhas: ${body.created ?? 0} novos, ${body.updated ?? 0} atualizados, ${body.skipped ?? 0} ignorados.`,
			)
			setImportOpen(false)
			setFile(null)
			router.refresh()
		} catch (error) {
			console.error(error)
			toast.error('Não foi possível importar o CSV.')
		} finally {
			setImporting(false)
		}
	}

	return (
		<div className="flex flex-col gap-6">
			<div>
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<h1 className="font-sentient text-3xl font-bold text-foreground">
							Prospecção
						</h1>
						<p className="mt-1 font-mono text-sm text-foreground/40">
							{total} lead{total !== 1 ? 's' : ''} importado
							{total !== 1 ? 's' : ''} do Google Maps
						</p>
					</div>
					<Button onClick={() => setImportOpen(true)}>
						<Upload className="size-4" />
						Importar CSV
					</Button>
				</div>
				<div className="mt-4">
					<LeadsNav />
				</div>
			</div>

			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				{stats.map((stat) => (
					<div
						key={stat.label}
						className="rounded-[2px] border border-white/10 bg-card p-4"
					>
						<div className="flex items-center justify-between">
							<p className="font-mono text-[10px] uppercase tracking-widest text-foreground/40">
								{stat.label}
							</p>
							<stat.icon className="size-4 text-primary/60" />
						</div>
						<p className="mt-2 font-sentient text-3xl font-bold">
							{stat.value}
						</p>
						<p className="mt-1 font-mono text-[10px] text-foreground/30">
							{stat.hint}
						</p>
					</div>
				))}
			</div>

			<div className="rounded-[2px] border border-white/10 bg-card p-4">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="font-mono text-[11px] uppercase tracking-widest text-foreground/50">
						Funil
					</h2>
					{stageFilter && (
						<button
							type="button"
							className="font-mono text-[11px] text-primary hover:underline"
							onClick={() => setStageFilter('')}
						>
							limpar filtro
						</button>
					)}
				</div>
				<div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
					{STAGE_ORDER.map((stage) => {
						const value = counts[stage] ?? 0
						const pct = total > 0 ? Math.round((value / total) * 100) : 0
						const style = STAGE_STYLE[stage]
						const active = stageFilter === stage
						return (
							<button
								type="button"
								key={stage}
								onClick={() => setStageFilter(active ? '' : stage)}
								className={cn(
									'rounded-[2px] border p-3 text-left transition-colors',
									active
										? 'border-primary/40 bg-primary/10'
										: 'border-white/10 bg-background/40 hover:border-white/20',
								)}
							>
								<span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-foreground/50">
									<span className={cn('size-1.5 rounded-full', style.dot)} />
									{STAGE_LABELS[stage]}
								</span>
								<span className="mt-1 block font-sentient text-xl font-bold">
									{value}
								</span>
								<span className="mt-1 block h-1 w-full overflow-hidden rounded-full bg-white/5">
									<span
										className={cn('block h-full rounded-full', style.bar)}
										style={{ width: `${Math.max(pct, value > 0 ? 6 : 0)}%` }}
									/>
								</span>
							</button>
						)
					})}
				</div>
			</div>

			<div className="rounded-[2px] border border-white/10 bg-card">
				<div className="flex flex-col gap-3 border-b border-white/5 p-4 lg:flex-row lg:items-center">
					<div className="relative flex-1">
						<Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground/30" />
						<Input
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							placeholder="Buscar por nome, categoria, endereço, cidade ou telefone…"
							className="pl-9"
						/>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<Select
							value={stageFilter || 'todos'}
							onValueChange={(value) =>
								setStageFilter(value === 'todos' ? '' : (value as StageFilter))
							}
						>
							<SelectTrigger className="w-40">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="todos">Todos os estágios</SelectItem>
								<SelectItem value="em_aberto">Em aberto</SelectItem>
								{STAGE_ORDER.map((stage) => (
									<SelectItem key={stage} value={stage}>
										{STAGE_LABELS[stage]}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Select
							value={sort}
							onValueChange={(value) => setSort(value as SortKey)}
						>
							<SelectTrigger className="w-40">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="recent">Mais recentes</SelectItem>
								<SelectItem value="fit">Melhor fit</SelectItem>
								<SelectItem value="contact">Último contato</SelectItem>
								<SelectItem value="status">Estágio</SelectItem>
								<SelectItem value="title">Nome</SelectItem>
							</SelectContent>
						</Select>
						<span className="font-mono text-[11px] text-foreground/40">
							{filtered.length} de {total}
						</span>
					</div>
				</div>

				{filtered.length === 0 ? (
					<div className="flex flex-col items-center justify-center gap-3 py-16">
						<p className="font-mono text-sm text-foreground/30">
							{total === 0
								? 'Nenhum lead importado. Envie um CSV do scraper para começar.'
								: 'Nenhum lead encontrado com esses filtros.'}
						</p>
						{total === 0 && (
							<Button variant="outline" onClick={() => setImportOpen(true)}>
								<Upload className="size-4" />
								Importar CSV
							</Button>
						)}
					</div>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full min-w-[860px]">
							<thead>
								<tr className="border-b border-white/5">
									{[
										'Negócio',
										'Contato',
										'Fit',
										'Estágio',
										'Último contato',
										'',
									].map((header) => (
										<th
											key={header || 'acoes'}
											className="px-4 py-3 text-left font-mono text-[10px] uppercase tracking-widest text-foreground/40"
										>
											{header}
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{filtered.map((lead) => (
									<tr
										key={lead.id}
										onClick={() => setSelectedId(lead.id)}
										className="cursor-pointer border-b border-white/5 transition-colors last:border-0 hover:bg-white/3"
									>
										<td className="px-4 py-3">
											<span className="block font-medium text-foreground">
												{lead.title}
											</span>
											<span className="mt-0.5 block font-mono text-[10px] text-foreground/30">
												{[lead.category, lead.city]
													.filter(Boolean)
													.join(' · ') || '—'}
											</span>
										</td>
										<td className="px-4 py-3 font-mono text-xs text-foreground/60">
											{lead.phone || '—'}
										</td>
										<td className="px-4 py-3">
											<FitBadge
												score={lead.fit.score}
												temperature={lead.fit.temperature}
												title={lead.fit.reasons.join(' · ')}
											/>
										</td>
										<td className="px-4 py-3">
											<StageChip stage={lead.stage} label={lead.stageLabel} />
										</td>
										<td className="px-4 py-3 font-mono text-[11px] text-foreground/40">
											{formatDateTime(lead.lastContactAt)}
										</td>
										<td className="px-4 py-3 text-right">
											<span
												className={cn(
													'font-mono text-[10px] uppercase tracking-wider',
													TEMP_STYLE[lead.fit.temperature].chip,
													'rounded-full px-2 py-1',
												)}
											>
												{TEMP_STYLE[lead.fit.temperature].label}
											</span>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</div>

			{data.batches.length > 0 && (
				<div className="rounded-[2px] border border-white/10 bg-card p-4">
					<h2 className="font-mono text-[11px] uppercase tracking-widest text-foreground/50">
						Últimas importações
					</h2>
					<div className="mt-3 flex flex-col gap-2">
						{data.batches.map((batch) => (
							<div
								key={batch.id}
								className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-2 font-mono text-[11px] text-foreground/50 last:border-0 last:pb-0"
							>
								<span className="truncate">{batch.filename}</span>
								<span>
									{batch.created} novos · {batch.updated} atualizados ·{' '}
									{batch.skipped} ignorados · {formatDateTime(batch.createdAt)}
								</span>
							</div>
						))}
					</div>
				</div>
			)}

			<Dialog open={importOpen} onOpenChange={setImportOpen}>
				<DialogContent className="sm:max-w-lg">
					<DialogHeader>
						<DialogTitle>Importar CSV do Google Maps</DialogTitle>
						<DialogDescription>
							Envie o CSV exportado pelo scraper. Leads já existentes são
							atualizados sem perder status, notas ou histórico.
						</DialogDescription>
					</DialogHeader>
					<div className="flex flex-col gap-3">
						<Input type="file" accept=".csv,text/csv" onChange={onPickFile} />
						<p className="font-mono text-[11px] text-foreground/40">
							O arquivo precisa ter o cabeçalho do scraper (title, phone,
							address, category, place_id…). A primeira importação cria os leads
							como “novo”.
						</p>
					</div>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => setImportOpen(false)}
						>
							Cancelar
						</Button>
						<Button
							type="button"
							onClick={runImport}
							disabled={importing || !file}
						>
							{importing ? (
								<Loader2 className="size-4 animate-spin" />
							) : (
								<Upload className="size-4" />
							)}
							Importar
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			<LeadDetail
				lead={selected}
				open={Boolean(selected)}
				onOpenChange={(open) => {
					if (!open) setSelectedId(null)
				}}
			/>
		</div>
	)
}
