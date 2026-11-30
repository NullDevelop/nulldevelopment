/** Contrato mínimo de um provedor de IA: recebe o prompt e a conversa, devolve o texto da resposta. */
export type LlmName = 'groq' | 'claude'

export interface ChatTurn {
	role: 'user' | 'assistant'
	content: string
}

export interface Llm {
	name: LlmName
	model: string
	/** Lança Error com mensagem pronta para o painel; `LlmRefusal` quando o modelo recusa responder. */
	complete(request: { system: string; messages: ChatTurn[] }): Promise<string>
}

export class LlmRefusal extends Error {
	constructor(
		message = 'A IA recusou gerar esta mensagem. Tente de novo ou escreva manualmente.',
	) {
		super(message)
		this.name = 'LlmRefusal'
	}
}

function scanBalanced(text: string, start: number): string | null {
	let depth = 0
	let inStr = false
	let escaped = false

	for (let i = start; i < text.length; i++) {
		const c = text[i]
		if (escaped) {
			escaped = false
			continue
		}
		if (c === '\\') {
			escaped = true
			continue
		}
		if (c === '"') {
			inStr = !inStr
			continue
		}
		if (inStr) continue
		if (c === '{') depth++
		else if (c === '}') {
			depth--
			if (depth === 0) return text.slice(start, i + 1)
		}
	}
	return null
}

function parseObject(text: string): Record<string, unknown> | null {
	try {
		const value: unknown = JSON.parse(text)
		if (value && typeof value === 'object' && !Array.isArray(value)) {
			return value as Record<string, unknown>
		}
	} catch {
		/* tenta o próximo método */
	}
	return null
}

export function extractJSON(text: string): Record<string, unknown> | null {
	if (!text) return null
	let t = String(text).trim()

	const fence = t.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
	if (fence) t = fence[1].trim()

	const direct = parseObject(t)
	if (direct) return direct

	const start = t.indexOf('{')
	if (start !== -1) {
		const candidate = scanBalanced(t, start)
		if (candidate) {
			const value = parseObject(candidate)
			if (value) return value
		}
	}

	const cleaned = t.replace(/,\s*([}\]])/g, '$1')
	const cleanStart = cleaned.indexOf('{')
	if (cleanStart !== -1) {
		const candidate = scanBalanced(cleaned, cleanStart)
		if (candidate) return parseObject(candidate)
	}

	return null
}
