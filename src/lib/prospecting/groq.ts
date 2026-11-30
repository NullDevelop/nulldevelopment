import type { Llm } from './llm'

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'

/** Quanto esperar antes de repetir após 429, lendo Retry-After ou o texto do erro. */
export function retryDelayMs(
	detail: string,
	header?: string | null,
	fallback = 15000,
): number {
	const fromHeader = header ? Number(header) : NaN
	if (Number.isFinite(fromHeader) && fromHeader >= 0) {
		return Math.min(30000, fromHeader * 1000)
	}

	const match = detail.match(/try again in ([\d.]+)\s*(ms|s)/i)
	if (match) {
		const value = Number(match[1])
		const ms = /^ms$/i.test(match[2]) ? value : value * 1000
		return Math.min(30000, Math.max(1000, Math.ceil(ms) + 500))
	}

	return fallback
}

/** Escreve melhor em português que o gpt-oss nos testes com leads reais, e responde em meio segundo. */
export const DEFAULT_MODEL = 'qwen/qwen3.8-27b'

const DEPRECATED: Record<string, string> = {
	'llama-3.3-70b-versatile': 'openai/gpt-oss-120b',
	'llama-3.1-8b-instant': 'openai/gpt-oss-20b',
	'llama-3.1-70b-versatile': 'openai/gpt-oss-120b',
	'llama-3.1-405b-reasoning': 'openai/gpt-oss-120b',
	'meta-llama/llama-4-maverick-17b-128e-instruct': 'openai/gpt-oss-120b',
	'meta-llama/llama-4-scout-17b-16e-instruct': 'openai/gpt-oss-120b',
	'qwen/qwen3.6-27b': 'qwen/qwen3.8-27b',
	'qwen/qwen3-32b': 'openai/gpt-oss-120b',
	'mixtral-8x7b-32768': 'openai/gpt-oss-20b',
	'gemma2-9b-it': 'openai/gpt-oss-20b',
	'llama3-70b-8192': 'openai/gpt-oss-120b',
	'llama3-8b-8192': 'openai/gpt-oss-20b',
}

export function resolveModel(raw: string): string {
	const model = (raw || '').trim() || DEFAULT_MODEL
	return DEPRECATED[model] || model
}

export interface GroqOptions {
	apiKey: string
	model: string
	temperature: number
	fetchImpl?: typeof fetch
	/** Para os testes não esperarem de verdade. */
	sleep?: (ms: number) => Promise<void>
}

/** Até quanto vale esperar sozinho depois de um 429, em vez de devolver o erro ao usuário. */
const MAX_AUTO_WAIT_MS = 15_000
const MAX_AUTO_RETRIES = 2

/** Esperas antes de repetir quando a Groq responde "over capacity" e afins. */
const OVERLOAD_BACKOFF_MS = [2000, 5000, 10000]
const OVERLOAD_STATUS = new Set([500, 502, 503, 504])

interface GroqResponse {
	choices?: { message?: { content?: string | null }; finish_reason?: string }[]
}

/** Mensagem de erro pronta para o painel, a partir do status e do corpo da resposta da Groq. */
export function groqErrorMessage(
	status: number,
	detail: string,
	retryAfter?: string | null,
): string {
	if (status === 401 || status === 403) {
		return 'GROQ_API_KEY recusada pela Groq — confira a chave no .env e reinicie o servidor.'
	}
	if (status === 429) {
		const wait = Math.ceil(retryDelayMs(detail, retryAfter) / 1000)
		return `Limite do plano gratuito da Groq atingido (tokens por minuto). Tente de novo em ${wait}s.`
	}
	return `Groq HTTP ${status}${detail ? ` — ${detail}` : ''}`
}

export function createGroqLlm(options: GroqOptions): Llm {
	const model = resolveModel(options.model)
	// Modelos de raciocínio (gpt-oss) gastam tokens "pensando" antes de responder.
	const reasoning = /^openai\/gpt-oss/.test(model)
	const doFetch = options.fetchImpl ?? fetch
	const sleep =
		options.sleep ??
		((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)))

	return {
		name: 'groq',
		model,

		async complete({ system, messages }) {
			const send = async (): Promise<Response> => {
				try {
					return await doFetch(GROQ_URL, {
						method: 'POST',
						headers: {
							'Content-Type': 'application/json',
							Authorization: `Bearer ${options.apiKey}`,
						},
						body: JSON.stringify({
							model,
							temperature: options.temperature,
							max_tokens: reasoning ? 3200 : 900,
							// Mensagem curta de WhatsApp: pouco raciocínio basta e poupa o limite gratuito.
							...(reasoning ? { reasoning_effort: 'low' } : {}),
							messages: [{ role: 'system', content: system }, ...messages],
						}),
					})
				} catch (err) {
					throw new Error(
						'Não foi possível falar com a Groq. Confira a conexão com a internet.',
						{ cause: err },
					)
				}
			}

			const detailOf = async (response: Response): Promise<string> => {
				try {
					const body = (await response.json()) as {
						error?: { message?: string }
					}
					return body.error?.message || ''
				} catch {
					return ''
				}
			}

			let res = await send()

			// Limite por minuto do plano gratuito: se a espera é curta, aguarda e tenta de novo (até 2 vezes).
			for (
				let retry = 0;
				retry < MAX_AUTO_RETRIES && res.status === 429;
				retry++
			) {
				const detail = await detailOf(res)
				const wait = retryDelayMs(detail, res.headers.get('retry-after'))
				if (wait > MAX_AUTO_WAIT_MS) {
					throw new Error(
						groqErrorMessage(429, detail, res.headers.get('retry-after')),
					)
				}
				await sleep(wait)
				res = await send()
			}

			// Modelo sem capacidade ou falha momentânea da Groq (5xx): tenta de novo com espera crescente.
			for (
				let retry = 0;
				retry < OVERLOAD_BACKOFF_MS.length && OVERLOAD_STATUS.has(res.status);
				retry++
			) {
				await sleep(OVERLOAD_BACKOFF_MS[retry])
				res = await send()
			}

			if (!res.ok) {
				throw new Error(
					groqErrorMessage(
						res.status,
						await detailOf(res),
						res.headers.get('retry-after'),
					),
				)
			}

			const data = (await res.json()) as GroqResponse
			const choice = data.choices?.[0]
			const text = choice?.message?.content ?? ''
			if (!text.trim() && choice?.finish_reason === 'length') {
				throw new Error(
					'A resposta da Groq foi cortada antes do fim. Tente de novo.',
				)
			}
			return text
		},
	}
}
