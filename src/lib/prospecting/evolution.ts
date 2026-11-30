import { waDigits } from './places'

export type EvoConnectionState = 'open' | 'connecting' | 'close' | 'unknown'

export interface EvolutionOptions {
	url: string
	apiKey: string
	instance: string
	webhookUrl?: string
	timeoutMs?: number
}

export class EvolutionError extends Error {
	readonly status: number

	constructor(message: string, status = 0) {
		super(message)
		this.name = 'EvolutionError'
		this.status = status
	}
}

export interface QrPayload {
	base64: string | null
	code: string | null
}

export type EvoEvent =
	| ({ kind: 'qr' } & QrPayload)
	| { kind: 'connection'; state: EvoConnectionState }
	| {
			kind: 'message'
			fromMe: boolean
			jid: string
			text: string
			pushName: string
			messageId: string
	  }
	| { kind: 'ignore'; reason: string }

export interface EvolutionStatus {
	state: EvoConnectionState
	qr: QrPayload | null
	instanceMissing: boolean
}

export interface EvolutionClient {
	readonly configured: boolean
	readonly instance: string
	readonly url: string
	qr(): QrPayload | null
	status(): Promise<EvolutionStatus>
	ensureInstance(): Promise<void>
	connect(number?: string): Promise<{
		pairingCode: string | null
		code: string | null
		base64: string | null
	}>
	/** Desconecta o WhatsApp atual (a instância continua; ao conectar de novo vem um QR novo para qualquer número). */
	logout(): Promise<void>
	sendText(
		number: string,
		text: string,
	): Promise<{ messageId: string; remoteJid: string }>
	/** `exists: false` quando o número não tem WhatsApp; `jid` é o identificador real devolvido pelo WhatsApp. */
	checkNumber(number: string): Promise<{ exists: boolean; jid: string }>
	handleWebhook(body: unknown): EvoEvent
}

type Json = Record<string, unknown>

export function asRecord(value: unknown): Json | null {
	return value && typeof value === 'object' && !Array.isArray(value)
		? (value as Json)
		: null
}

function pick(source: unknown, ...path: string[]): unknown {
	let current: unknown = source
	for (const key of path) {
		const record = asRecord(current)
		if (!record) return undefined
		current = record[key]
	}
	return current
}

function asString(value: unknown): string | null {
	return typeof value === 'string' && value ? value : null
}

export function normalizeState(value: unknown): EvoConnectionState {
	const state = typeof value === 'string' ? value.toLowerCase() : ''
	if (state === 'open' || state === 'connected' || state === 'online')
		return 'open'
	if (state === 'connecting' || state === 'qr' || state === 'pairing')
		return 'connecting'
	if (
		state === 'close' ||
		state === 'closed' ||
		state === 'disconnected' ||
		state === 'offline'
	) {
		return 'close'
	}
	return 'unknown'
}

export function extractQr(data: unknown): QrPayload {
	const record = asRecord(data)
	if (!record) return { base64: null, code: null }

	const candidates = [
		record,
		asRecord(record.qrcode),
		asRecord(record.qr),
	].filter(Boolean) as Json[]
	let base64: string | null = null
	let code: string | null = null

	for (const candidate of candidates) {
		if (!base64) base64 = asString(candidate.base64)
		if (!code) code = asString(candidate.code)
	}

	if (!base64) {
		const text = JSON.stringify(record)
		const hit = text.match(/"base64"\s*:\s*"(data:image\/[^"]+)"/)
		if (hit) base64 = hit[1]
		if (!code) {
			const cod = text.match(/"code"\s*:\s*"([^"]+)"/)
			if (cod) code = cod[1]
		}
	}

	if (base64 && !base64.startsWith('data:')) {
		base64 = `data:image/png;base64,${base64}`
	}
	return { base64, code }
}

export function messageText(message: Json): string {
	const candidates = [
		pick(message, 'message', 'conversation'),
		pick(message, 'message', 'extendedTextMessage', 'text'),
		pick(message, 'message', 'imageMessage', 'caption'),
		pick(message, 'message', 'videoMessage', 'caption'),
		pick(message, 'message', 'documentMessage', 'caption'),
		pick(message, 'message', 'buttonsResponseMessage', 'selectedDisplayText'),
		pick(message, 'message', 'listResponseMessage', 'title'),
		pick(
			message,
			'message',
			'templateButtonReplyMessage',
			'selectedDisplayText',
		),
	]
	for (const candidate of candidates) {
		if (typeof candidate === 'string' && candidate.trim())
			return candidate.trim()
	}
	return ''
}

export function parseEvolutionEvent(body: unknown): EvoEvent {
	const root = asRecord(body)
	if (!root) return { kind: 'ignore', reason: 'payload inválido' }

	const event = String(root.event ?? root.type ?? '').toLowerCase()
	const data = root.data

	if (event.includes('qrcode')) {
		const qr = extractQr(data)
		if (!qr.base64 && !qr.code) return { kind: 'ignore', reason: 'qr vazio' }
		return { kind: 'qr', ...qr }
	}

	if (event.includes('connection')) {
		return {
			kind: 'connection',
			state: normalizeState(pick(data, 'state') ?? pick(data, 'status')),
		}
	}

	if (event.includes('messages.upsert') || event.includes('send.message')) {
		const raw = Array.isArray(data) ? data[0] : data
		const message = asRecord(raw)
		const key = asRecord(message?.key)
		if (!message || !key) return { kind: 'ignore', reason: 'mensagem sem key' }

		const jid = String(key.remoteJid ?? '')
		if (!jid || jid.endsWith('@g.us') || jid.endsWith('@broadcast')) {
			return { kind: 'ignore', reason: 'grupo ou status' }
		}

		return {
			kind: 'message',
			fromMe: Boolean(key.fromMe),
			jid,
			text: messageText(message),
			pushName: String(message.pushName ?? ''),
			messageId: String(key.id ?? ''),
		}
	}

	return { kind: 'ignore', reason: event || 'evento desconhecido' }
}

function errorMessage(data: unknown, status: number): string {
	const detail =
		pick(data, 'response', 'message') ??
		pick(data, 'message') ??
		pick(data, 'error')
	const text = Array.isArray(detail)
		? detail.join('; ')
		: typeof detail === 'string'
			? detail
			: ''
	if (text) return text
	if (status === 401 || status === 403) {
		return 'Evolution API recusou a chave — confira EVOLUTION_APIKEY no .env.'
	}
	if (status === 404) return 'Instância não encontrada na Evolution API.'
	return `Evolution API respondeu ${status}.`
}

export function createEvolutionClient(
	options: EvolutionOptions,
): EvolutionClient {
	const url = (options.url || '').trim().replace(/\/+$/, '')
	const apiKey = (options.apiKey || '').trim()
	const instance = (options.instance || 'nulldev').trim()
	const webhookUrl = (options.webhookUrl || '').trim()
	const timeoutMs = options.timeoutMs ?? 10_000
	const configured = Boolean(url && apiKey)

	let qrCache: QrPayload | null = null

	async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
		if (!configured) {
			throw new EvolutionError(
				'Evolution API não configurada (EVOLUTION_URL/EVOLUTION_APIKEY).',
				0,
			)
		}

		let response: Response
		try {
			response = await fetch(`${url}${path}`, {
				...init,
				headers: {
					'Content-Type': 'application/json',
					apikey: apiKey,
					...(init.headers ?? {}),
				},
				signal: AbortSignal.timeout(timeoutMs),
			})
		} catch {
			throw new EvolutionError(
				`Evolution API indisponível em ${url}. Rode "docker compose up -d" e confira EVOLUTION_URL.`,
			)
		}

		const raw = await response.text()
		let data: unknown
		try {
			data = raw ? JSON.parse(raw) : null
		} catch {
			data = { raw }
		}

		if (!response.ok) {
			throw new EvolutionError(
				errorMessage(data, response.status),
				response.status,
			)
		}
		return data as T
	}

	async function ensureInstance(): Promise<void> {
		try {
			await request('/instance/create', {
				method: 'POST',
				body: JSON.stringify({
					instanceName: instance,
					integration: 'WHATSAPP-BAILEYS',
					qrcode: true,
					...(webhookUrl
						? {
								webhook: {
									url: webhookUrl,
									byEvents: false,
									base64: false,
									events: [
										'MESSAGES_UPSERT',
										'QRCODE_UPDATED',
										'CONNECTION_UPDATE',
									],
								},
							}
						: {}),
				}),
			})
		} catch (err) {
			const message = err instanceof Error ? err.message.toLowerCase() : ''
			if (
				message.includes('already in use') ||
				message.includes('already exists')
			) {
				return
			}
			throw err
		}
	}

	return {
		configured,
		instance,
		url,

		qr() {
			return qrCache
		},

		async status() {
			if (!configured) {
				return { state: 'unknown', qr: qrCache, instanceMissing: false }
			}
			try {
				const data = await request<unknown>(
					`/instance/connectionState/${encodeURIComponent(instance)}`,
				)
				const state = normalizeState(
					pick(data, 'instance', 'state') ?? pick(data, 'state'),
				)
				return { state, qr: qrCache, instanceMissing: false }
			} catch (err) {
				if (err instanceof EvolutionError && err.status === 404) {
					return { state: 'close', qr: qrCache, instanceMissing: true }
				}
				throw err
			}
		},

		ensureInstance,

		async connect(number) {
			await ensureInstance()
			const query = number ? `?number=${encodeURIComponent(number)}` : ''
			const data = await request<unknown>(
				`/instance/connect/${encodeURIComponent(instance)}${query}`,
			)
			const qr = extractQr(data)
			const pairingCode = asString(pick(data, 'pairingCode'))
			if (qr.base64 || qr.code) qrCache = qr
			return { pairingCode, code: qr.code, base64: qr.base64 }
		},

		async logout() {
			try {
				await request(`/instance/logout/${encodeURIComponent(instance)}`, {
					method: 'DELETE',
				})
			} catch (err) {
				// Já estar desconectado (ou a instância nem existir) é o resultado que o usuário queria.
				const alreadyOut =
					err instanceof EvolutionError &&
					(err.status === 404 ||
						/not connected|n[aã]o est[aá] conectad/i.test(err.message))
				if (!alreadyOut) throw err
			}
			qrCache = null
		},

		async sendText(number, text) {
			const digits = waDigits(number)
			if (!digits) {
				throw new EvolutionError(
					'Número de WhatsApp inválido para este lead.',
					400,
				)
			}
			const body = JSON.stringify({ number: digits, text })
			const data = await request<unknown>(
				`/message/sendText/${encodeURIComponent(instance)}`,
				{ method: 'POST', body },
			)
			return {
				messageId: asString(pick(data, 'key', 'id')) ?? '',
				remoteJid: asString(pick(data, 'key', 'remoteJid')) ?? '',
			}
		},

		async checkNumber(number) {
			const digits = waDigits(number)
			if (!digits) return { exists: false, jid: '' }
			const data = await request<unknown>(
				`/chat/whatsappNumbers/${encodeURIComponent(instance)}`,
				{
					method: 'POST',
					body: JSON.stringify({ numbers: [digits] }),
				},
			)
			const entry = asRecord(Array.isArray(data) ? data[0] : data)
			return { exists: entry?.exists === true, jid: asString(entry?.jid) ?? '' }
		},

		handleWebhook(body) {
			const event = parseEvolutionEvent(body)
			if (event.kind === 'qr' && (event.base64 || event.code)) {
				qrCache = { base64: event.base64, code: event.code }
			}
			return event
		},
	}
}
