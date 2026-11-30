'use client'

import {
	ExternalLink,
	Loader2,
	MessageCircle,
	RefreshCw,
	Sparkles,
	UserPlus,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { DeleteBillingButton } from '@/components/billing/delete-billing-button'
import { Button } from '@/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { OFFER_LABEL } from '@/lib/prospecting/offer'
import {
	REASON_LABELS,
	STAGE_HINTS,
	STAGE_LABELS,
	STAGE_ORDER,
} from '@/lib/prospecting/pipeline'
import type { DiscardReason, LeadStatus } from '@/lib/prospecting/types'
import {
	convertLeadToClientAction,
	deleteLeadAction,
	saveLeadNoteAction,
	updateLeadStatusAction,
} from '../_actions'
import { generateLeadMessageAction } from '../_actions/ai'
import { sendLeadMessageAction } from '../_actions/send'
import type { LeadView } from '../_data-access/get-leads'
import {
	FitBadge,
	formatDate,
	formatDateTime,
	mapsLink,
	StageChip,
	waLink,
} from './ui-bits'

const REASON_ORDER: DiscardReason[] = [
	'sem_numero',
	'numero_errado',
	'fora_do_publico',
	'ja_tem_fornecedor',
	'outro',
]

interface LeadDetailProps {
	lead: LeadView | null
	open: boolean
	onOpenChange: (open: boolean) => void
}

export function LeadDetail({ lead, open, onOpenChange }: LeadDetailProps) {
	const router = useRouter()
	const [status, setStatus] = useState<LeadStatus>('novo')
	const [reason, setReason] = useState<DiscardReason>('outro')
	const [note, setNote] = useState('')
	const [offer, setOffer] = useState('auto')
	const [variant, setVariant] = useState(0)
	const [message, setMessage] = useState('')
	const [warnings, setWarnings] = useState<string[]>([])
	const [meta, setMeta] = useState<{
		source: string
		model: string
		offer: string
		score: number
		temperature: string
	} | null>(null)
	const [savingStatus, setSavingStatus] = useState(false)
	const [savingNote, setSavingNote] = useState(false)
	const [generating, setGenerating] = useState(false)
	const [sending, setSending] = useState(false)
	const [converting, setConverting] = useState(false)

	useEffect(() => {
		if (!lead) return
		setStatus(lead.status)
		setReason(lead.reason ?? 'outro')
		setNote(lead.note)
		setOffer(lead.offer ?? 'auto')
		setVariant(0)
		setMessage('')
		setWarnings([])
		setMeta(null)
	}, [lead])

	if (!lead) return null

	const canConvert = !lead.clientId

	async function saveStatus() {
		if (!lead) return
		setSavingStatus(true)
		try {
			await updateLeadStatusAction(
				lead.id,
				status,
				status === 'descartado' ? reason : null,
			)
			toast.success('Estágio atualizado.')
			router.refresh()
		} catch (error) {
			console.error(error)
			toast.error('Não foi possível atualizar o estágio.')
		} finally {
			setSavingStatus(false)
		}
	}

	async function saveNote() {
		if (!lead) return
		setSavingNote(true)
		try {
			await saveLeadNoteAction(lead.id, note)
			toast.success('Nota salva.')
			router.refresh()
		} catch (error) {
			console.error(error)
			toast.error('Não foi possível salvar a nota.')
		} finally {
			setSavingNote(false)
		}
	}

	async function generate(nextVariant: number) {
		if (!lead) return
		setGenerating(true)
		try {
			const result = await generateLeadMessageAction(
				lead.id,
				offer,
				nextVariant,
			)
			if (!result.ok) {
				toast.error(result.error)
				return
			}
			setMessage(result.result.message)
			setWarnings(result.result.warnings)
			setMeta({
				source: result.result.source,
				model: result.result.model,
				offer: result.result.offer,
				score: result.result.score,
				temperature: result.result.temperature,
			})
			setVariant(nextVariant)
			toast.success('Mensagem gerada.')
		} catch (error) {
			console.error(error)
			toast.error('Não foi possível gerar a mensagem.')
		} finally {
			setGenerating(false)
		}
	}

	async function send() {
		if (!lead) return
		if (!message.trim()) {
			toast.error('Gere ou escreva a mensagem antes de enviar.')
			return
		}
		setSending(true)
		try {
			const result = await sendLeadMessageAction(lead.id, message, offer)
			if (!result.ok) {
				toast.error(result.error)
				return
			}
			toast.success('Mensagem enviada pelo WhatsApp.')
			setMessage('')
			router.refresh()
		} catch (error) {
			console.error(error)
			toast.error('Não foi possível enviar a mensagem.')
		} finally {
			setSending(false)
		}
	}

	async function convert() {
		if (!lead) return
		setConverting(true)
		try {
			await convertLeadToClientAction(lead.id)
			toast.success('Lead convertido em cliente!')
			router.refresh()
		} catch (error) {
			console.error(error)
			toast.error('Não foi possível converter o lead em cliente.')
		} finally {
			setConverting(false)
		}
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
				<DialogHeader>
					<div className="flex flex-wrap items-center gap-2">
						<DialogTitle className="font-sentient text-2xl">
							{lead.title}
						</DialogTitle>
						<FitBadge
							score={lead.fit.score}
							temperature={lead.fit.temperature}
							title={lead.fit.reasons.join(' · ')}
						/>
						<StageChip stage={lead.stage} label={lead.stageLabel} />
					</div>
					<DialogDescription>
						{[lead.category, lead.city].filter(Boolean).join(' · ') || 'Lead'}
						{' · '}
						Importado em {formatDate(lead.createdAt)}
					</DialogDescription>
				</DialogHeader>

				<div className="grid gap-3 sm:grid-cols-2">
					<div className="rounded-[2px] border border-white/10 bg-card px-3 py-2">
						<p className="font-mono text-[10px] uppercase tracking-widest text-foreground/40">
							Telefone
						</p>
						<p className="mt-1 font-mono text-sm">{lead.phone || '—'}</p>
					</div>
					<div className="rounded-[2px] border border-white/10 bg-card px-3 py-2">
						<p className="font-mono text-[10px] uppercase tracking-widest text-foreground/40">
							Avaliação
						</p>
						<p className="mt-1 font-mono text-sm">
							{lead.rating ? lead.rating.toFixed(1) : '—'} · {lead.reviewCount}{' '}
							aval.
						</p>
					</div>
					<div className="rounded-[2px] border border-white/10 bg-card px-3 py-2 sm:col-span-2">
						<p className="font-mono text-[10px] uppercase tracking-widest text-foreground/40">
							Endereço
						</p>
						<p className="mt-1 font-mono text-sm">{lead.address || '—'}</p>
					</div>
				</div>

				{lead.fit.reasons.length > 0 && (
					<p className="font-mono text-[11px] text-foreground/50">
						{lead.fit.reasons.join(' · ')}
					</p>
				)}

				<div className="flex flex-wrap gap-2">
					{lead.phone && (
						<Button asChild variant="outline" size="sm">
							<a href={waLink(lead.phone)} target="_blank" rel="noreferrer">
								<MessageCircle className="size-4" />
								Abrir WhatsApp
							</a>
						</Button>
					)}
					<Button asChild variant="outline" size="sm">
						<a href={mapsLink(lead)} target="_blank" rel="noreferrer">
							<ExternalLink className="size-4" />
							Google Maps
						</a>
					</Button>
					{lead.website && (
						<Button asChild variant="outline" size="sm">
							<a href={lead.website} target="_blank" rel="noreferrer">
								<ExternalLink className="size-4" />
								Site
							</a>
						</Button>
					)}
				</div>

				<section className="rounded-[2px] border border-white/10 bg-card p-4">
					<h3 className="font-mono text-[11px] uppercase tracking-widest text-foreground/50">
						Estágio do funil
					</h3>
					<div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
						<div className="flex flex-col gap-2 sm:w-52">
							<Label>Status</Label>
							<Select
								value={status}
								onValueChange={(value) => setStatus(value as LeadStatus)}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{STAGE_ORDER.map((item) => (
										<SelectItem key={item} value={item}>
											{STAGE_LABELS[item]}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						{status === 'descartado' && (
							<div className="flex flex-col gap-2 sm:w-52">
								<Label>Motivo</Label>
								<Select
									value={reason}
									onValueChange={(value) => setReason(value as DiscardReason)}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{REASON_ORDER.map((item) => (
											<SelectItem key={item} value={item}>
												{REASON_LABELS[item]}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						)}
						<Button
							type="button"
							variant="secondary"
							size="sm"
							onClick={saveStatus}
							disabled={savingStatus}
						>
							{savingStatus && <Loader2 className="size-4 animate-spin" />}
							Salvar estágio
						</Button>
					</div>
					<p className="mt-2 font-mono text-[11px] text-foreground/40">
						{STAGE_HINTS[status]}
					</p>
				</section>

				<section className="rounded-[2px] border border-white/10 bg-card p-4">
					<h3 className="font-mono text-[11px] uppercase tracking-widest text-foreground/50">
						Nota interna
					</h3>
					<Textarea
						className="mt-3"
						rows={3}
						value={note}
						onChange={(event) => setNote(event.target.value)}
						placeholder="Anotações sobre a conversa, objeções, próximos passos…"
					/>
					<div className="mt-2 flex justify-end">
						<Button
							type="button"
							variant="secondary"
							size="sm"
							onClick={saveNote}
							disabled={savingNote}
						>
							{savingNote && <Loader2 className="size-4 animate-spin" />}
							Salvar nota
						</Button>
					</div>
				</section>

				<section className="rounded-[2px] border border-primary/20 bg-primary/5 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h3 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-primary">
							<Sparkles className="size-4" />
							Mensagem com IA
						</h3>
						<div className="flex items-center gap-2">
							<Select value={offer} onValueChange={setOffer}>
								<SelectTrigger size="sm" className="w-40">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="auto">Automático</SelectItem>
									<SelectItem value="autosystem">AutoSystem</SelectItem>
									<SelectItem value="leadpage">LeadPage</SelectItem>
								</SelectContent>
							</Select>
							<Button
								type="button"
								size="sm"
								onClick={() => generate(variant)}
								disabled={generating}
							>
								{generating ? (
									<Loader2 className="size-4 animate-spin" />
								) : (
									<Sparkles className="size-4" />
								)}
								Gerar
							</Button>
							{message && (
								<Button
									type="button"
									variant="outline"
									size="sm"
									onClick={() => generate(variant + 1)}
									disabled={generating}
								>
									<RefreshCw className="size-4" />
									Gerar outra
								</Button>
							)}
						</div>
					</div>

					{meta && (
						<p className="mt-3 font-mono text-[11px] text-foreground/40">
							{meta.source} · {meta.model} ·{' '}
							{OFFER_LABEL[meta.offer as keyof typeof OFFER_LABEL] ??
								meta.offer}{' '}
							· fit {meta.score}
						</p>
					)}

					{warnings.length > 0 && (
						<ul className="mt-3 list-disc space-y-1 rounded-[2px] border border-amber-500/30 bg-amber-500/10 px-5 py-3 font-mono text-[11px] text-amber-700 dark:text-amber-300">
							{warnings.map((warning) => (
								<li key={warning}>{warning}</li>
							))}
						</ul>
					)}

					<Textarea
						className="mt-3 bg-background/60"
						rows={8}
						value={message}
						onChange={(event) => setMessage(event.target.value)}
						placeholder="A mensagem gerada aparece aqui. Você pode editar antes de enviar."
					/>

					<div className="mt-2 flex flex-wrap items-center justify-between gap-2">
						<span className="font-mono text-[11px] text-foreground/40">
							{message.length} caracteres
						</span>
						<Button
							type="button"
							onClick={send}
							disabled={sending || !message.trim()}
						>
							{sending ? (
								<Loader2 className="size-4 animate-spin" />
							) : (
								<MessageCircle className="size-4" />
							)}
							Enviar no WhatsApp
						</Button>
					</div>
				</section>

				<section className="rounded-[2px] border border-white/10 bg-card p-4">
					<h3 className="font-mono text-[11px] uppercase tracking-widest text-foreground/50">
						Histórico
					</h3>
					<div className="mt-3 flex flex-col gap-2">
						{lead.history.length === 0 ? (
							<p className="font-mono text-xs text-foreground/30">
								Sem eventos ainda.
							</p>
						) : (
							[...lead.history].reverse().map((event, index) => (
								<div
									key={`${event.at}-${index}`}
									className="flex flex-wrap items-center gap-2 border-b border-white/5 pb-2 last:border-0 last:pb-0"
								>
									<StageChip stage={event.status} />
									{event.reason && (
										<span className="font-mono text-[11px] text-foreground/40">
											{REASON_LABELS[event.reason]}
										</span>
									)}
									<span className="ml-auto font-mono text-[11px] text-foreground/30">
										{formatDateTime(event.at)}
										{event.via ? ` · ${event.via}` : ''}
									</span>
								</div>
							))
						)}
					</div>
				</section>

				<div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
					<div className="flex items-center gap-2">
						<Button
							type="button"
							variant="outline"
							size="sm"
							onClick={convert}
							disabled={!canConvert || converting}
						>
							{converting ? (
								<Loader2 className="size-4 animate-spin" />
							) : (
								<UserPlus className="size-4" />
							)}
							{lead.clientId ? 'Já é cliente' : 'Converter em cliente'}
						</Button>
					</div>
					<div className="flex items-center gap-2">
						<DeleteBillingButton
							entity="lead"
							label="Excluir lead"
							successMessage="Lead excluído."
							onDelete={async () => {
								await deleteLeadAction(lead.id)
								onOpenChange(false)
								router.refresh()
							}}
						/>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	)
}
