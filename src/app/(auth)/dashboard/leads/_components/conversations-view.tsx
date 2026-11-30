'use client'

import {
	ArrowLeft,
	Loader2,
	MessagesSquare,
	RefreshCw,
	Send,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { sendConversationReplyAction } from '../_actions/send'
import type { ConversationThread } from '../_data-access/get-leads'

const timeFmt = new Intl.DateTimeFormat('pt-BR', {
	hour: '2-digit',
	minute: '2-digit',
})
const dateFmt = new Intl.DateTimeFormat('pt-BR', {
	day: '2-digit',
	month: '2-digit',
	year: '2-digit',
})

function fmtTime(iso: string): string {
	const date = new Date(iso)
	return Number.isNaN(date.getTime()) ? '' : timeFmt.format(date)
}

function fmtDay(iso: string): string {
	const date = new Date(iso)
	if (Number.isNaN(date.getTime())) return ''
	const today = new Date()
	const yesterday = new Date()
	yesterday.setDate(today.getDate() - 1)
	if (date.toDateString() === today.toDateString()) return 'Hoje'
	if (date.toDateString() === yesterday.toDateString()) return 'Ontem'
	return dateFmt.format(date)
}

function fmtWhen(iso: string): string {
	const day = fmtDay(iso)
	if (!day) return ''
	return day === 'Hoje' ? fmtTime(iso) : day
}

function initials(value: string): string {
	const words = value.trim().split(/\s+/).filter(Boolean)
	if (!words.length) return '?'
	const first = words[0][0] ?? ''
	const last = words.length > 1 ? (words[words.length - 1][0] ?? '') : ''
	return (first + last).toUpperCase()
}

const titleOf = (thread: ConversationThread) =>
	thread.title || thread.phone || thread.key

export function ConversationsView({
	threads,
}: {
	threads: ConversationThread[]
}) {
	const router = useRouter()
	const [selected, setSelected] = useState<string | null>(null)
	const [text, setText] = useState('')
	const [busy, setBusy] = useState(false)
	const [refreshing, setRefreshing] = useState(false)
	const [mobileThread, setMobileThread] = useState(false)
	const scroller = useRef<HTMLDivElement>(null)
	const stick = useRef(true)

	const activeKey =
		selected && threads.some((thread) => thread.key === selected)
			? selected
			: (threads[0]?.key ?? null)
	const current = threads.find((thread) => thread.key === activeKey) ?? null

	useEffect(() => {
		const el = scroller.current
		if (current && el && stick.current) el.scrollTop = el.scrollHeight
	}, [current])

	useEffect(() => {
		const timer = window.setInterval(() => {
			if (!document.hidden) router.refresh()
		}, 10_000)
		return () => window.clearInterval(timer)
	}, [router])

	const totalMessages = useMemo(() => current?.messages.length ?? 0, [current])

	function manualRefresh() {
		setRefreshing(true)
		router.refresh()
		window.setTimeout(() => setRefreshing(false), 600)
	}

	async function send() {
		if (!current) {
			toast.error('Selecione uma conversa primeiro.')
			return
		}
		const body = text.trim()
		if (!body) {
			toast.error('Escreva a mensagem antes de enviar.')
			return
		}
		if (busy) return
		setBusy(true)
		try {
			const result = await sendConversationReplyAction(
				current.key,
				body,
				current.leadId,
				current.phone,
			)
			if (!result.ok) {
				toast.error(result.error)
				return
			}
			setText('')
			stick.current = true
			router.refresh()
			toast.success('Mensagem enviada.')
		} catch (error) {
			console.error(error)
			toast.error('Não foi possível enviar a mensagem.')
		} finally {
			setBusy(false)
		}
	}

	let lastDay = ''

	return (
		<div className="flex h-[calc(100dvh-10rem)] min-h-[480px] flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="font-sentient text-3xl font-bold text-foreground">
						Conversas
					</h1>
					<p className="mt-1 font-mono text-sm text-foreground/40">
						Mensagens enviadas pelo app e respostas recebidas pelo WhatsApp.
					</p>
				</div>
				<Button variant="outline" size="sm" onClick={manualRefresh}>
					<RefreshCw className={cn('size-4', refreshing && 'animate-spin')} />
					Atualizar
				</Button>
			</div>

			<div className="grid min-h-0 flex-1 overflow-hidden rounded-[2px] border border-white/10 bg-card md:grid-cols-[320px_1fr]">
				<aside
					className={cn(
						'flex min-h-0 flex-col overflow-y-auto border-r border-white/10',
						mobileThread && 'hidden md:flex',
					)}
					aria-label="Lista de conversas"
				>
					{threads.length === 0 ? (
						<div className="flex flex-col items-center gap-3 p-8 text-center">
							<MessagesSquare className="size-6 text-foreground/30" />
							<p className="font-mono text-xs text-foreground/40">
								Nenhuma conversa ainda. Envie a primeira mensagem por um lead.
							</p>
						</div>
					) : (
						threads.map((thread) => {
							const active = thread.key === activeKey
							const last = thread.messages[thread.messages.length - 1]
							return (
								<button
									key={thread.key}
									type="button"
									onClick={() => {
										setSelected(thread.key)
										setMobileThread(true)
										stick.current = true
									}}
									aria-current={active}
									className={cn(
										'flex items-center gap-3 border-b border-white/5 px-4 py-3 text-left transition-colors last:border-0 hover:bg-white/5',
										active && 'bg-primary/10',
									)}
								>
									<Avatar className="size-10">
										<AvatarFallback className="bg-primary/15 font-mono text-xs text-primary">
											{initials(titleOf(thread))}
										</AvatarFallback>
									</Avatar>
									<span className="min-w-0 flex-1">
										<span className="block truncate text-sm font-medium text-foreground">
											{titleOf(thread)}
										</span>
										<span className="block truncate font-mono text-[11px] text-foreground/40">
											{last?.direction === 'out' ? 'Você: ' : ''}
											{last?.text}
										</span>
									</span>
									<span className="flex shrink-0 flex-col items-end gap-1">
										<time className="font-mono text-[10px] text-foreground/30">
											{last ? fmtWhen(last.at) : ''}
										</time>
										<i
											className={cn(
												'rounded-full px-1.5 py-px font-mono text-[9px] uppercase not-italic tracking-wider',
												last?.direction === 'out'
													? 'bg-white/5 text-foreground/40'
													: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
											)}
										>
											{last?.direction === 'out' ? 'enviada' : 'recebida'}
										</i>
									</span>
								</button>
							)
						})
					)}
				</aside>

				<section
					className={cn(
						'flex min-h-0 flex-col',
						!mobileThread && 'hidden md:flex',
					)}
				>
					<div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
						<Button
							variant="ghost"
							size="sm"
							className="md:hidden"
							onClick={() => setMobileThread(false)}
							aria-label="Voltar à lista"
						>
							<ArrowLeft className="size-4" />
						</Button>
						{current ? (
							<div className="min-w-0">
								<b className="block truncate text-sm text-foreground">
									{titleOf(current)}
								</b>
								<span className="font-mono text-[11px] text-foreground/40">
									{current.phone || 'sem telefone'} · {totalMessages} mensagen
									{totalMessages === 1 ? 'm' : 's'}
								</span>
							</div>
						) : (
							<b className="text-sm">Conversas</b>
						)}
					</div>

					<div
						ref={scroller}
						onScroll={(event) => {
							const el = event.currentTarget
							stick.current =
								el.scrollHeight - el.scrollTop - el.clientHeight < 60
						}}
						className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto bg-black/20 p-4"
						aria-live="polite"
					>
						{!current ? (
							<p className="m-auto font-mono text-xs text-foreground/30">
								Selecione uma conversa à esquerda.
							</p>
						) : (
							current.messages.map((message) => {
								const day = fmtDay(message.at)
								const showDay = day && day !== lastDay
								if (showDay) lastDay = day
								return (
									<div key={message.id} className="contents">
										{showDay && (
											<span className="my-2 self-center rounded-full bg-white/5 px-3 py-0.5 font-mono text-[10px] uppercase tracking-wider text-foreground/40">
												{day}
											</span>
										)}
										<div
											className={cn(
												'max-w-[85%] whitespace-pre-wrap rounded-[8px] px-3.5 py-2 text-sm shadow-sm sm:max-w-[70%]',
												message.direction === 'out'
													? 'self-end rounded-br-none bg-primary text-primary-foreground'
													: 'self-start rounded-bl-none border border-white/10 bg-card text-foreground',
											)}
										>
											{message.text}
											<time className="mt-0.5 block text-right font-mono text-[10px] opacity-60">
												{fmtTime(message.at)}
											</time>
										</div>
									</div>
								)
							})
						)}
					</div>

					<div className="flex items-end gap-2 border-t border-white/10 p-3">
						<Textarea
							rows={2}
							maxLength={4000}
							value={text}
							onChange={(event) => setText(event.target.value)}
							onKeyDown={(event) => {
								if (event.key === 'Enter' && !event.shiftKey) {
									event.preventDefault()
									void send()
								}
							}}
							placeholder="Escreva uma resposta…  (Enter envia, Shift+Enter quebra linha)"
							aria-label="Mensagem"
							className="min-h-0 resize-none"
						/>
						<Button
							onClick={() => void send()}
							disabled={busy || !current}
							title={
								current
									? 'Enviar mensagem'
									: 'Selecione uma conversa para responder'
							}
						>
							{busy ? (
								<Loader2 className="size-4 animate-spin" />
							) : (
								<Send className="size-4" />
							)}
							<span className="hidden sm:inline">Enviar</span>
						</Button>
					</div>
				</section>
			</div>
		</div>
	)
}
