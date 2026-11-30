import { extractFacts } from './angles'
import { createClaudeLlm } from './claude'
import { config } from './config'
import { computeFit } from './fit'
import { createGroqLlm } from './groq'
import { type ChatTurn, extractJSON, type Llm, type LlmName } from './llm'
import {
	effectiveOffer,
	normalizeOffer,
	type OfferChoice,
	resolveSystem,
} from './offer'
import {
	type FollowUpContext,
	followUpPayload,
	followUpSystemPrompt,
	systemPrompt,
	tidyMessage,
	userPayload,
} from './prompt'
import { checkMessage } from './quality'
import type { Place, Temperature } from './types'

export interface GeneratedMessage {
	score: number
	temperature: Temperature
	reasons: string[]
	message: string
	/** Provedor que escreveu o texto. */
	source: LlmName
	system: { name: string; url: string } | null
	model: string
	offer: OfferChoice
	/** Problemas que a mensagem ainda tem depois das tentativas; vazio quando passou em tudo. */
	warnings: string[]
}

export interface GenerateOptions {
	/** Avança a cada "Gerar outra": troca o ângulo e o estilo da mensagem. */
	variant?: number
	/** Mensagens enviadas recentemente; a nova não pode se parecer com elas. */
	recent?: string[]
	followUp?: FollowUpContext
}

/** Tentativas por mensagem: a segunda recebe a lista exata do que a primeira errou. */
const MAX_ATTEMPTS = 2

let shared: Llm | null = null

/** Provedor escolhido em AI_PROVIDER (Groq por padrão). Lança erro claro se faltar a chave. */
export function defaultLlm(): Llm {
	if (!config.apiKey) {
		throw new Error(
			`${config.keyName} ausente — adicione a chave no arquivo .env (veja .env.example) e reinicie o servidor.`,
		)
	}
	shared ??=
		config.provider === 'claude'
			? createClaudeLlm(config.apiKey, config.model, config.workspaceId)
			: createGroqLlm({
					apiKey: config.apiKey,
					model: config.model,
					temperature: config.temp,
				})
	return shared
}

/** Aceita texto puro (o esperado) e também JSON com "message", caso o modelo embrulhe a resposta. */
function readMessage(raw: string): string {
	const json = extractJSON(raw)
	return tidyMessage(typeof json?.message === 'string' ? json.message : raw)
}

export async function generateMessage(
	place: Place,
	offerInput: unknown = 'auto',
	options: GenerateOptions = {},
	llm: Llm = defaultLlm(),
): Promise<GeneratedMessage> {
	const choice = normalizeOffer(offerInput)
	const sys = resolveSystem(place, choice)
	const offer = effectiveOffer(choice, sys)
	const { followUp } = options

	const system = followUp
		? followUpSystemPrompt(sys, offer, followUp)
		: systemPrompt(sys, offer)
	const conversation: ChatTurn[] = [
		{
			role: 'user',
			content: followUp
				? followUpPayload(place, followUp)
				: userPayload(place, sys, offer, {
						variant: options.variant,
						recent: options.recent,
					}),
		},
	]

	let message = ''
	let problems: string[] = []

	for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
		message = readMessage(
			await llm.complete({ system, messages: conversation }),
		)
		if (!message) throw new Error('A IA não devolveu texto. Tente de novo.')

		problems = checkMessage(message, {
			offer,
			maxChars: followUp ? Math.min(config.maxChars, 320) : config.maxChars,
			recent: options.recent,
			short: Boolean(followUp),
		})
		if (!problems.length) break

		if (attempt < MAX_ATTEMPTS) {
			conversation.push(
				{ role: 'assistant', content: message },
				{
					role: 'user',
					content: [
						'Essa versão tem problemas:',
						...problems.map((problem) => `- ${problem}`),
						'Reescreva corrigindo todos, mantendo o gancho e o estilo. Responda só com o novo texto.',
					].join('\n'),
				},
			)
		}
	}

	// Oferecer página a quem já tem site não faz sentido; avisar é mais honesto que fingir que encaixa.
	if (offer === 'leadpage' && extractFacts(place).site === 'proprio') {
		problems = [
			'Este negócio já tem site próprio: a oferta de página tem pouco encaixe. Considere outro lead.',
			...problems,
		]
	}

	// O score vem do cálculo local: é determinístico, e o modelo só precisa escrever.
	const fit = computeFit(place)

	return {
		score: fit.score,
		temperature: fit.temperature,
		reasons: fit.reasons,
		message,
		source: llm.name,
		system: sys ? { name: sys.name, url: sys.url || '' } : null,
		model: llm.model,
		offer,
		warnings: problems,
	}
}
