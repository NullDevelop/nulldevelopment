import { pickAngle, pickStyle, shortName } from './angles'
import { config } from './config'
import {
	effectiveOffer,
	OFFER,
	type OfferChoice,
	type ReadySystem,
} from './offer'
import type { Place } from './types'

export function offerName(choice: OfferChoice): string {
	if (choice === 'autosystem') return 'AutoSystem'
	if (choice === 'leadpage') return 'LeadPage (site/landing page)'
	return 'automática'
}

/** Limpa a mensagem gerada: sem bullets, travessões ou markdown, com espaçamento de WhatsApp. */
export function tidyMessage(input: string): string {
	let text = String(input || '')
		.replace(/\r\n?/g, '\n')
		.trim()
	text = text.replace(/^\s*[-*•]\s+/gm, '')
	text = text.replace(/\s+[-–—]\s+/g, ', ')
	text = text.replace(/\s*[–—]\s*/g, ', ')
	text = text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/[*_`]/g, '')
	text = text.replace(/,(\s*)([,.!?])/g, '$2')
	text = text.replace(/([?!])\1+/g, '$1')
	text = text.replace(/^["'“”]\s*/, '').replace(/\s*["'“”]$/, '')
	text = text.replace(/[ \t]+\n/g, '\n').replace(/[ \t]{2,}/g, ' ')
	text = text.replace(/\n{3,}/g, '\n\n')
	return text.trim()
}

type Offer = 'leadpage' | 'autosystem'

/** Quem escreve se apresenta. Sem nome configurado, a apresentação fica só na função. */
function intro(offer: Offer, seller: string): string {
	const what =
		offer === 'leadpage'
			? 'faço sites pra negócios da região'
			: 'tenho um sistema pra oficinas'
	return seller
		? `Aqui é o ${seller}, ${what}.`
		: `${what.charAt(0).toUpperCase()}${what.slice(1)}.`
}

function examples(offer: Offer, seller: string): string[] {
	const me = intro(offer, seller)
	if (offer === 'leadpage') {
		return [
			'Exemplo A (negócio sem site):',
			`Oi, tudo bem? ${me} Procurei a Barbearia Kanoha no Google e ela só aparece no mapa, sem um site.`,
			'',
			'Um cliente novo que pesquisa barbearia hoje consegue ver os serviços e já chamar no WhatsApp pra marcar?',
			'',
			'Posso te mandar um exemplo de como ficaria a página da Kanoha?',
			'',
			'Exemplo B (link do Google leva só para o Instagram):',
			`Olá! ${me} Vi a Eurodent no Google e o link leva só pro Instagram.`,
			'',
			'Quem não usa o Instagram, ou só quer ver os tratamentos e pedir um horário, consegue isso sem ligar?',
			'',
			'Quer ver um exemplo de página feito pra Eurodent?',
			'',
			'Exemplo C (serviço citado no nome):',
			`Fala! ${me} Vi que a Auto Elétrica Silva trabalha com ar condicionado automotivo.`,
			'',
			'Quando alguém pesquisa isso aqui na cidade, aparece uma página explicando o serviço, com botão de WhatsApp?',
			'',
			'Posso te mandar um exemplo?',
		]
	}
	return [
		'Exemplo A (orçamento e ordem de serviço):',
		`Fala! ${me} Quando o cliente aprova um orçamento, vocês passam isso pra ordem de serviço na mão ou já sai pronto?`,
		'',
		'No AutoSystem a OS sai direto do orçamento.',
		'',
		'Posso te mandar um print de como fica na tela?',
		'',
		'Exemplo B (peças):',
		`Oi! ${me} Uma dúvida: como vocês sabem se uma peça acabou antes de passar o prazo pro cliente?`,
		'',
		'O AutoSystem controla o estoque de peças junto com os orçamentos.',
		'',
		'Se quiser, te mostro em 5 minutos como funciona.',
		'',
		'Exemplo C (histórico do carro):',
		`Olá! ${me} Quando um carro volta pra oficina, dá pra ver rápido tudo que já foi feito nele?`,
		'',
		'No AutoSystem cada veículo fica ligado ao cliente, com o histórico de serviços.',
		'',
		'Posso te mandar um print?',
	]
}

/** Os exemplos do prompt, um por item, para os testes conferirem que eles mesmos seguem as regras. */
export function exampleMessages(offer: Offer, seller = ''): string[] {
	return examples(offer, seller)
		.join('\n')
		.split(/^Exemplo [A-Z] \(.*\):$/m)
		.slice(1)
		.map((block) => block.trim())
}

export function systemPrompt(
	sys: ReadySystem | null,
	choice: OfferChoice = 'auto',
	seller = config.seller,
): string {
	const offer = effectiveOffer(choice, sys)
	const max = config.maxChars

	const oferece =
		offer === 'leadpage'
			? [
					`Só uma página/site (${OFFER.leadpage.name}): ${OFFER.leadpage.pitch}.`,
					'É o único assunto. Não mencione sistema, software, gestão, estoque, agenda interna nem qualquer outro produto.',
				]
			: [
					`Só o ${sys?.name || 'AutoSystem'}${sys?.pitch ? `: ${sys.pitch}` : ''}.`,
					'É o único assunto. Não mencione site, página nem "não ter site". Cite no máximo UM recurso, o de RECURSO_PERMITIDO, e não invente recursos, integrações ou números.',
				]

	return [
		`Você escreve a PRIMEIRA mensagem de WhatsApp de um desenvolvedor autônomo para o dono de um pequeno negócio da região de Curitiba (PR).${seller ? ` Você é ${seller}.` : ' Você não sabe o nome de quem escreve: nunca invente um nome.'}`,
		'O dono não te conhece e o número é desconhecido. A mensagem precisa ser curta, educada e deixar claro quem é você e o que quer, como uma pessoa escreveria.',
		'',
		'O QUE VOCÊ OFERECE NESTA MENSAGEM',
		...oferece,
		'',
		'O QUE VOCÊ RECEBE',
		'SAUDACAO (como começar), NEGOCIO (como chamar o negócio), FATO (algo verdadeiro que você viu no Google; pode vir vazio), ASSUNTO (o que o dono ganharia, em palavras simples) e CONVITE (o pedido com que a mensagem termina).',
		'',
		'COMO ESCREVER',
		`1. Comece com a SAUDACAO e se apresente em uma frase: ${intro(offer, seller)}`,
		'2. Se vier FATO, diga com naturalidade. Nunca invente outro fato sobre o negócio.',
		'3. Faça UMA pergunta sobre o ASSUNTO, com as suas palavras, do jeito que se pergunta a um conhecido. Não copie o ASSUNTO palavra por palavra. Não afirme como o negócio funciona por dentro; só pergunte.',
		'4. Termine seguindo o CONVITE, em uma frase.',
		'',
		'SOE COMO GENTE',
		'- Frases curtas, português do dia a dia ("pra", "dá pra"), sem forçar gíria. Nada de "galera" ou "mano".',
		'- Sem promessa de marketing ("aparece bem no Google", "aumenta suas vendas") e sem jargão ("landing page", "SEO", "conversão", "captar clientes"). Diga "página" ou "site".',
		'- Não cite horário de funcionamento, nota, estrelas ou avaliações: parece que você está vigiando.',
		'- Nunca peça licença para falar de novo ("posso voltar a falar depois?", "se não for o momento"). O fecho é o CONVITE, concreto.',
		`- Texto puro de WhatsApp, em 3 ou 4 blocos curtos separados por uma linha em branco, até ${max} caracteres. Sem hífen, travessão, markdown ou lista. No máximo duas perguntas e nenhum emoji, de preferência.`,
		'- Se vierem MENSAGENS RECENTES, a nova não pode lembrar nenhuma delas: outra abertura, outras palavras, outra pergunta.',
		'',
		'EXEMPLOS (só mostram o tom, com outros negócios; não copie as frases):',
		'',
		...examples(offer, seller),
		'',
		'Responda só com o texto da mensagem, sem aspas, sem título e sem explicação.',
	].join('\n')
}

export interface PayloadContext {
	/** Avança a cada "Gerar outra" e troca o ângulo e o estilo. */
	variant?: number
	/** Últimas mensagens geradas ou enviadas, para a nova não repetir o molde. */
	recent?: string[]
}

/** Quantas mensagens recentes o modelo vê: as demais só servem para a checagem em código. */
const RECENT_IN_PROMPT = 3
const RECENT_MAX_CHARS = 260

/** Recurso do sistema que combina com o ângulo escolhido (um só, para não virar catálogo). */
function featureFor(angleId: string, sys: ReadySystem | null): string | null {
	if (!sys?.features?.length) return null
	const wanted: Record<string, RegExp> = {
		'orcamento-os': /ordens de servi/i,
		pecas: /estoque/i,
		historico: /ve[ií]culo/i,
		retorno: /or[cç]amento/i,
	}
	const re = wanted[angleId]
	return (
		(re && sys.features.find((feature) => re.test(feature))) || sys.features[0]
	)
}

export function userPayload(
	place: Place,
	sys: ReadySystem | null,
	choice: OfferChoice = 'auto',
	context: PayloadContext = {},
): string {
	const offer = effectiveOffer(choice, sys)
	const angle = pickAngle(place, offer, context.variant ?? 0)
	const style = pickStyle(place, offer, context.variant ?? 0)

	const payload: Record<string, unknown> = {
		NEGOCIO: shortName(place.title),
		categoria: place.category,
		cidade: place.city,
		SAUDACAO: style.saudacao,
		FATO: angle.fato || null,
		ASSUNTO: angle.assunto,
		CONVITE: style.convite,
	}

	if (offer === 'autosystem')
		payload.RECURSO_PERMITIDO = featureFor(angle.id, sys)
	const recent = (context.recent ?? [])
		.slice(-RECENT_IN_PROMPT)
		.map((text) => text.slice(0, RECENT_MAX_CHARS))
	if (recent.length) payload['MENSAGENS RECENTES'] = recent

	return JSON.stringify(payload, null, 1)
}

export interface FollowUpContext {
	/** Trecho recente da conversa, só com o que NÓS enviamos (e respostas, se houver). */
	conversation: string
	/** Dias desde o último envio. */
	days: number
	/** 1 = primeiro follow-up; 2 ou mais = tentativa final. */
	attempt: number
}

export function followUpSystemPrompt(
	sys: ReadySystem | null,
	choice: OfferChoice,
	ctx: FollowUpContext,
): string {
	const max = Math.min(config.maxChars, 320)
	const last = ctx.attempt >= 2
	const offer = effectiveOffer(choice, sys)
	const product =
		offer === 'leadpage'
			? `site/landing page (${OFFER.leadpage.name}): ${OFFER.leadpage.pitch}`
			: `${sys?.name || 'AutoSystem'}${sys?.pitch ? `: ${sys.pitch}` : ''}`
	const forbidden =
		offer === 'leadpage'
			? 'Não mencione sistema, software, gestão nem estoque.'
			: 'Não mencione site, página nem landing page.'

	return [
		'Você escreve FOLLOW-UPS de WhatsApp para donos de pequenos negócios locais no Brasil, como uma pessoa real escreveria.',
		`O dono não respondeu à primeira mensagem, enviada há ${ctx.days} dia(s). Este é o follow-up número ${ctx.attempt}.`,
		'Oferta (só para você saber do que se trata, NÃO repita o pitch): ' +
			product,
		forbidden,
		'',
		'COMO ESCREVER:',
		`- 1 a 3 frases curtas, no máximo ${max} caracteres.`,
		'- A apresentação JÁ foi feita na primeira mensagem: não se apresente de novo (nada de "Oi, sou fulano", "faço sites", "vi o seu negócio no Google").',
		'- NÃO repita a mensagem anterior nem o mesmo pitch. Traga UM ângulo novo e leve: um exemplo concreto, uma pergunta simples ou um print.',
		'- NUNCA cobre resposta: nada de "vi que você não respondeu", "estou aguardando", "retomando o contato", "só passando pra lembrar".',
		'- Sem jargão ("landing page", "SEO", "conversão"), sem promessa de marketing e sem "galera".',
		last
			? '- É a ÚLTIMA tentativa: faça um encerramento educado e curto ("não vou te incomodar mais, se fizer sentido mais pra frente é só chamar") e deixe a porta aberta. Sem nova pergunta.'
			: '- Termine com UMA pergunta fácil de responder com sim ou não, ou com um pedido concreto (um exemplo, um print).',
		'- Sem hífen, travessão, asteriscos, listas ou markdown. No máximo 1 emoji; o melhor é nenhum.',
		'- Nada de nota, estrelas ou avaliações. Não invente fatos sobre o negócio nem recursos do produto.',
		'- Varie a abertura. Chame o negócio pelo nome curto recebido, no máximo uma vez.',
		'',
		'Responda só com o texto da mensagem, sem aspas e sem explicação.',
	].join('\n')
}

export function followUpPayload(place: Place, ctx: FollowUpContext): string {
	return JSON.stringify(
		{
			NEGOCIO: shortName(place.title),
			categoria: place.category,
			cidade: place.city,
			conversa_ate_agora: ctx.conversation,
		},
		null,
		1,
	)
}
