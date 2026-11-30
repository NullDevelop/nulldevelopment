import { ArrowRight, Clock, Phone, Sparkles, Target } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { requirePermission } from '@/lib/permissions'
import { LeadsNav } from '../_components/leads-nav'
import { FitBadge } from '../_components/ui-bits'
import { getTodayData, type TodayView } from '../_data-access/get-leads'

export const dynamic = 'force-dynamic'

function LeadLink({
	lead,
	children,
}: {
	lead: TodayView
	children: React.ReactNode
}) {
	return (
		<Link
			href={lead.id ? `/dashboard/leads?lead=${lead.id}` : '/dashboard/leads'}
			className="flex flex-1 flex-col gap-1"
		>
			{children}
		</Link>
	)
}

function Row({
	lead,
	badge,
	action,
}: {
	lead: TodayView
	badge: React.ReactNode
	action: string
}) {
	return (
		<div className="flex flex-wrap items-center gap-3 border-b border-white/5 py-3 last:border-0">
			<div className="min-w-0 flex-1">
				<LeadLink lead={lead}>
					<span className="flex flex-wrap items-center gap-2">
						<span className="truncate font-medium text-foreground">
							{lead.title}
						</span>
						{lead.mobile && (
							<span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
								celular
							</span>
						)}
					</span>
					<span className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-foreground/40">
						{lead.phone && (
							<span className="inline-flex items-center gap-1">
								<Phone className="size-3" />
								{lead.phone}
							</span>
						)}
						<span>
							{[lead.category, lead.city].filter(Boolean).join(' · ')}
						</span>
					</span>
				</LeadLink>
			</div>
			<div className="flex items-center gap-3">
				{badge}
				<FitBadge
					score={lead.score}
					temperature={lead.temperature}
					title={lead.reasons.join(' · ')}
				/>
				<Button asChild variant="outline" size="sm">
					<Link
						href={
							lead.id ? `/dashboard/leads?lead=${lead.id}` : '/dashboard/leads'
						}
					>
						{action}
						<ArrowRight className="size-4" />
					</Link>
				</Button>
			</div>
		</div>
	)
}

export default async function TodayPage() {
	await requirePermission('billing:read')
	const { followUps, fresh } = await getTodayData()

	return (
		<div className="flex flex-col gap-6">
			<div>
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div>
						<h1 className="font-sentient text-3xl font-bold text-foreground">
							Hoje
						</h1>
						<p className="mt-1 font-mono text-sm text-foreground/40">
							A fila do dia: follow-ups vencidos primeiro, depois leads novos
							com melhor fit.
						</p>
					</div>
					<div className="flex items-center gap-2 rounded-[2px] border border-white/10 bg-card px-3 py-2 font-mono text-xs text-foreground/50">
						<Target className="size-4 text-primary" />
						{followUps.length} follow-up{followUps.length !== 1 ? 's' : ''} ·{' '}
						{fresh.length} novo{fresh.length !== 1 ? 's' : ''}
					</div>
				</div>
				<div className="mt-4">
					<LeadsNav />
				</div>
			</div>

			<section className="rounded-[2px] border border-white/10 bg-card p-4">
				<div className="flex items-center gap-2">
					<Clock className="size-4 text-amber-500" />
					<h2 className="font-mono text-[11px] uppercase tracking-widest text-foreground/60">
						Follow-ups ({followUps.length})
					</h2>
				</div>
				<p className="mt-1 font-mono text-[11px] text-foreground/40">
					Sem resposta há 3+ dias. Depois de {2} tentativas, o ideal é encerrar.
				</p>
				<div className="mt-3">
					{followUps.length === 0 ? (
						<p className="py-6 text-center font-mono text-xs text-foreground/30">
							Nenhum follow-up pendente. Bom sinal.
						</p>
					) : (
						followUps.map((lead) => (
							<Row
								key={lead.id || lead.title}
								lead={lead}
								action="Abrir"
								badge={
									<span
										className={
											lead.final
												? 'rounded-full bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-rose-600 dark:text-rose-400'
												: 'rounded-full bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-400'
										}
									>
										{lead.final ? 'encerrar' : `follow-up ${lead.attempt}`} ·{' '}
										{lead.days}d
									</span>
								}
							/>
						))
					)}
				</div>
			</section>

			<section className="rounded-[2px] border border-white/10 bg-card p-4">
				<div className="flex items-center gap-2">
					<Sparkles className="size-4 text-primary" />
					<h2 className="font-mono text-[11px] uppercase tracking-widest text-foreground/60">
						Novos para contatar ({fresh.length})
					</h2>
				</div>
				<p className="mt-1 font-mono text-[11px] text-foreground/40">
					Ainda não receberam mensagem. Celular primeiro, depois maior fit.
				</p>
				<div className="mt-3">
					{fresh.length === 0 ? (
						<p className="py-6 text-center font-mono text-xs text-foreground/30">
							Nenhum lead novo na fila. Importe mais contatos no funil.
						</p>
					) : (
						fresh.map((lead) => (
							<Row
								key={lead.id || lead.title}
								lead={lead}
								action="Trabalhar"
								badge={
									lead.website ? null : (
										<span className="rounded-full bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-sky-600 dark:text-sky-400">
											sem site
										</span>
									)
								}
							/>
						))
					)}
				</div>
			</section>
		</div>
	)
}
