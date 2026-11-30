'use client'

import {
	CircleCheck,
	Loader2,
	LogOut,
	QrCode,
	RefreshCw,
	ServerCrash,
	Settings2,
	Smartphone,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface QrPayload {
	base64: string | null
	code: string | null
}

interface EvolutionInfo {
	configured: boolean
	instance: string
	state: 'open' | 'connecting' | 'close' | 'unknown'
	qr: QrPayload | null
	instanceMissing?: boolean
	error?: string
}

const STATE_LABEL: Record<string, string> = {
	open: 'WhatsApp conectado',
	connecting: 'Aguardando conexão',
	close: 'WhatsApp desconectado',
	unknown: 'Estado desconhecido',
}

function Code({ children }: { children: React.ReactNode }) {
	return (
		<code className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[12px] text-foreground/80">
			{children}
		</code>
	)
}

function Notice({
	tone,
	icon,
	title,
	children,
}: {
	tone: 'good' | 'bad' | 'neutral'
	icon: React.ReactNode
	title: string
	children: React.ReactNode
}) {
	const styles = {
		good: 'border-emerald-500/30 bg-emerald-500/10',
		bad: 'border-rose-500/30 bg-rose-500/10',
		neutral: 'border-white/10 bg-white/5',
	}[tone]
	return (
		<div className={cn('flex gap-3 rounded-[2px] border p-5', styles)}>
			<div className="mt-0.5 shrink-0">{icon}</div>
			<div className="space-y-1.5 text-sm">
				<p className="font-medium text-foreground">{title}</p>
				{children}
			</div>
		</div>
	)
}

function StatePill({ state, label }: { state: string; label: string }) {
	const tone =
		state === 'open'
			? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
			: state === 'connecting'
				? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
				: 'bg-white/5 text-foreground/40'
	return (
		<span
			className={cn(
				'inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-wider',
				tone,
			)}
		>
			<span
				className={cn(
					'size-1.5 rounded-full',
					state === 'open'
						? 'bg-emerald-500'
						: state === 'connecting'
							? 'bg-amber-500 animate-pulse'
							: 'bg-foreground/30',
				)}
			/>
			{label}
		</span>
	)
}

export function WhatsAppView() {
	const [info, setInfo] = useState<EvolutionInfo | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const [busy, setBusy] = useState(false)
	const [number, setNumber] = useState('')
	const [pairingCode, setPairingCode] = useState<string | null>(null)
	const [qrImage, setQrImage] = useState<string | null>(null)

	const refresh = useCallback(async () => {
		try {
			const response = await fetch('/api/prospecting/evolution/status', {
				cache: 'no-store',
			})
			const body = (await response.json()) as EvolutionInfo
			setInfo(body)
			if (body.qr?.base64) setQrImage(body.qr.base64)
			if (body.state === 'open') setQrImage(null)
			setError(
				!response.ok
					? body.error || 'Não foi possível consultar a Evolution API.'
					: null,
			)
			return body
		} catch {
			setError('Não foi possível consultar a Evolution API.')
			return null
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => {
		void refresh()
		const timer = window.setInterval(() => {
			if (!document.hidden) void refresh()
		}, 5000)
		return () => window.clearInterval(timer)
	}, [refresh])

	async function post(path: string, body?: unknown) {
		const response = await fetch(path, {
			method: 'POST',
			headers: body ? { 'Content-Type': 'application/json' } : undefined,
			body: body ? JSON.stringify(body) : undefined,
		})
		const data = (await response.json().catch(() => ({}))) as {
			error?: string
			pairingCode?: string | null
			code?: string | null
			base64?: string | null
		}
		if (!response.ok) {
			throw new Error(data.error || 'A Evolution API recusou a solicitação.')
		}
		return data
	}

	async function generate() {
		setBusy(true)
		setPairingCode(null)
		try {
			const data = await post('/api/prospecting/evolution/connect')
			if (data.base64) setQrImage(data.base64)
			toast.success('QR atualizado.')
		} catch (err) {
			toast.error(err instanceof Error ? err.message : String(err))
		}
		await refresh()
		setBusy(false)
	}

	async function pair() {
		const digits = number.replace(/\D/g, '')
		if (!digits) {
			toast.error('Informe o número com DDI para gerar o código.')
			return
		}
		setBusy(true)
		try {
			const data = await post('/api/prospecting/evolution/connect', {
				number: digits,
			})
			if (data.base64) setQrImage(data.base64)
			setPairingCode(data.pairingCode ?? null)
			toast.success(
				data.pairingCode
					? 'Código gerado — digite no WhatsApp.'
					: 'A Evolution não devolveu código; use o QR.',
			)
		} catch (err) {
			toast.error(err instanceof Error ? err.message : String(err))
		}
		await refresh()
		setBusy(false)
	}

	async function disconnect() {
		const sure = window.confirm(
			[
				'Desconectar o WhatsApp atual?',
				'',
				'Os envios ficam parados até você escanear o QR de outro número. Leads e conversas continuam salvos.',
			].join('\n'),
		)
		if (!sure) return
		setBusy(true)
		setPairingCode(null)
		try {
			await post('/api/prospecting/evolution/disconnect')
			toast.success('WhatsApp desconectado.')
			const data = await post('/api/prospecting/evolution/connect')
			if (data.base64) setQrImage(data.base64)
		} catch (err) {
			toast.error(err instanceof Error ? err.message : String(err))
		}
		await refresh()
		setBusy(false)
	}

	const state = error ? 'close' : (info?.state ?? 'unknown')
	const label = error
		? 'Evolution API indisponível'
		: loading
			? 'Verificando conexão…'
			: (STATE_LABEL[state] ?? state)
	const waiting =
		Boolean(info?.configured) && state !== 'open' && state !== 'unknown'

	let body: React.ReactNode
	if (loading) {
		body = <Skeleton className="h-48 w-full rounded-[2px]" />
	} else if (error) {
		body = (
			<Notice
				tone="bad"
				icon={<ServerCrash className="size-5 text-rose-500" />}
				title="Evolution API indisponível"
			>
				<p className="text-foreground/60">{error}</p>
				<p className="text-foreground/60">
					Confira se os containers subiram e se <Code>EVOLUTION_URL</Code>{' '}
					aponta para o endereço correto.
				</p>
			</Notice>
		)
	} else if (info && !info.configured) {
		body = (
			<Notice
				tone="neutral"
				icon={<Settings2 className="size-5 text-foreground/40" />}
				title="Evolution API não configurada"
			>
				<p className="text-foreground/60">
					Preencha <Code>EVOLUTION_URL</Code> e <Code>EVOLUTION_APIKEY</Code> no{' '}
					<Code>.env</Code> e reinicie o servidor.
				</p>
			</Notice>
		)
	} else if (info?.state === 'open') {
		body = (
			<Notice
				tone="good"
				icon={<CircleCheck className="size-5 text-emerald-500" />}
				title="WhatsApp conectado"
			>
				<p className="text-foreground/60">
					Instância <Code>{info.instance}</Code> ativa. Abra um lead e use
					“Enviar no WhatsApp”, ou responda pela página Conversas.
				</p>
				<div className="pt-2">
					<Button
						variant="outline"
						size="sm"
						onClick={() => void disconnect()}
						disabled={busy}
					>
						{busy ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<LogOut className="size-4" />
						)}
						Desconectar e trocar de número
					</Button>
				</div>
			</Notice>
		)
	} else {
		body = (
			<Card className="rounded-[2px] border-white/10 bg-card">
				<CardHeader>
					<CardTitle className="flex items-center gap-2 font-sentient">
						<QrCode className="size-5" aria-hidden /> Conectar o WhatsApp
					</CardTitle>
					<CardDescription>
						Escaneie o QR ou use o código de pareamento.
					</CardDescription>
				</CardHeader>
				<CardContent className="grid gap-6 md:grid-cols-[300px_1fr]">
					<div className="grid aspect-square w-full max-w-[300px] place-items-center overflow-hidden rounded-[2px] border border-white/10 bg-white p-2">
						{waiting && (qrImage || info?.qr?.base64) ? (
							// biome-ignore lint/performance/noImgElement: QR em data URL não passa pelo otimizador do Next.
							<img
								src={qrImage || info?.qr?.base64 || ''}
								alt="QR do WhatsApp"
								className="size-full object-contain"
							/>
						) : (
							<span className="px-4 text-center font-mono text-xs text-slate-500">
								{info?.qr?.code
									? 'QR recebido em formato de texto — clique em “Gerar novo QR” para tentar em imagem.'
									: 'Sem QR — clique em “Gerar novo QR”.'}
							</span>
						)}
					</div>
					<div className="space-y-5">
						<ol className="list-decimal space-y-1.5 pl-5 text-sm text-foreground/60">
							<li>Abra o WhatsApp no celular</li>
							<li>Aparelhos conectados → Conectar aparelho</li>
							<li>Aponte a câmera para o QR ao lado</li>
						</ol>
						<Button
							variant="outline"
							onClick={() => void generate()}
							disabled={busy}
						>
							{busy ? (
								<Loader2 className="size-4 animate-spin" />
							) : (
								<RefreshCw className="size-4" />
							)}
							Gerar novo QR
						</Button>

						<div className="space-y-2 border-t border-white/10 pt-4">
							<p className="text-sm font-medium text-foreground/80">
								Ou conecte com código
							</p>
							<div className="flex flex-wrap gap-2">
								<Input
									value={number}
									onChange={(event) => setNumber(event.target.value)}
									inputMode="tel"
									placeholder="5541999999999"
									aria-label="Número com DDI"
									className="max-w-56"
								/>
								<Button
									variant="secondary"
									onClick={() => void pair()}
									disabled={busy}
								>
									<Smartphone className="size-4" />
									Pegar código
								</Button>
							</div>
							{pairingCode && (
								<div className="rounded-[2px] bg-primary/10 p-3">
									<b className="font-mono text-2xl tracking-[0.25em] text-primary">
										{pairingCode}
									</b>
									<p className="mt-1 font-mono text-[11px] text-foreground/50">
										No celular: Aparelhos conectados → Conectar com número de
										telefone → digite o código.
									</p>
								</div>
							)}
						</div>
					</div>
				</CardContent>
			</Card>
		)
	}

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="font-sentient text-3xl font-bold text-foreground">
						WhatsApp
					</h1>
					<p className="mt-1 font-mono text-sm text-foreground/40">
						Conexão do número que envia as mensagens (Evolution API).
					</p>
				</div>
				<div className="flex items-center gap-2">
					<StatePill state={state} label={label} />
					<Button variant="outline" size="sm" onClick={() => void refresh()}>
						<RefreshCw className="size-4" />
						Atualizar
					</Button>
				</div>
			</div>
			{body}
		</div>
	)
}
