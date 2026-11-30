import type { OfferChoice } from './offer'
import type { Place } from './types'

/**
 * Ganchos de abertura: o código escolhe o ângulo da mensagem a partir de fatos públicos
 * verdadeiros do lead, e o modelo só escreve. Sem isso, com apenas nome e cidade, toda
 * mensagem sai igual.
 */

export type SiteKind = 'nenhum' | 'rede_social' | 'proprio'

export interface Facts {
	bairro: string | null
	site: SiteKind
	/** Serviços listados no próprio nome do negócio (ex.: "Transm. Automática | Ar Condicionado"). */
	servicos: string[]
}

export interface Angle {
	id: string
	/** Fato público e verdadeiro para abrir a conversa. Vazio quando não há um bom. */
	fato: string
	/** O que o dono ganharia, em palavras simples. O modelo escreve a pergunta com as próprias palavras. */
	assunto: string
}

export interface Style {
	saudacao: string
	/** O pedido concreto com que a mensagem termina. */
	convite: string
}

const SOCIAL =
	/instagram|facebook|fb\.com|linktr\.ee|linktree|beacons\.ai|bio\.link|wa\.me|whatsapp|tiktok|youtube/i

function fold(value: string): string {
	return value
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
}

/** "…- Rua X, 10 - Jardim Rafaela, Alm. Tamandaré - PR, 83512-000" -> "Jardim Rafaela". */
export function bairroOf(
	place: Pick<Place, 'address' | 'city'>,
): string | null {
	const parts = (place.address || '').split(' - ').map((part) => part.trim())
	if (parts.length < 3) return null
	const candidate = parts[parts.length - 2]
	if (!candidate.includes(',')) return null
	const bairro = candidate.split(',')[0].trim()
	if (!bairro || /\d/.test(bairro) || fold(bairro) === fold(place.city || '')) {
		return null
	}
	return bairro
}

/** Abreviações comuns em nomes do Google, escritas por extenso para soar natural numa mensagem. */
function expandAbbreviations(text: string): string {
	return text
		.replace(/\bTransm\.?(?=\s|$)/gi, 'Transmissão')
		.replace(/\bMec\.?(?=\s|$)/gi, 'Mecânica')
		.replace(/\bEl[eé]tr?\.?(?=\s|$)/gi, 'Elétrica')
		.replace(/\bAut\.?(?=\s|$)/gi, 'Automática')
}

function servicosDoNome(title: string): string[] {
	const inner = title.match(/\(([^)]+)\)/)?.[1] ?? ''
	const afterBar = title.includes('|')
		? title.split('|').slice(1).join('|')
		: ''
	const raw = `${inner}|${afterBar}`
	const seen = new Set<string>()
	const out: string[] = []
	for (const piece of raw.split(/[|/;]/)) {
		const clean = expandAbbreviations(piece.replace(/\s+/g, ' ').trim())
		const key = fold(clean)
		if (clean.length < 4 || clean.length > 40 || seen.has(key)) continue
		seen.add(key)
		out.push(clean)
	}
	return out.slice(0, 3)
}

export function extractFacts(place: Place): Facts {
	const site: SiteKind = !place.website
		? 'nenhum'
		: SOCIAL.test(place.website)
			? 'rede_social'
			: 'proprio'
	return {
		bairro: bairroOf(place),
		site,
		servicos: servicosDoNome(place.title || ''),
	}
}

type Kind = 'clinica' | 'barbearia' | 'oficina' | 'comida' | 'outro'

function kindOf(category: string): Kind {
	const text = fold(category)
	if (
		/clinica|odonto|dentista|medic|consultorio|veterin|fisio|psicolog/.test(
			text,
		)
	) {
		return 'clinica'
	}
	if (/barbear|salao|cabelei|estetica|manicure|beleza/.test(text))
		return 'barbearia'
	if (/oficina|mecanic|automotiv|funilaria|auto/.test(text)) return 'oficina'
	if (
		/restaurante|churrasc|pizzaria|lanchonete|padaria|bar\b|cafe|hamburg|marmit/.test(
			text,
		)
	) {
		return 'comida'
	}
	return 'outro'
}

/** O que o cliente do negócio quer fazer pelo celular: é o benefício concreto de ter uma página. */
const QUER_FAZER: Record<Kind, string> = {
	clinica: 'ver os tratamentos e pedir um horário',
	barbearia: 'ver os serviços e marcar horário',
	oficina: 'ver os serviços e pedir orçamento',
	comida: 'ver o cardápio e fazer o pedido',
	outro: 'ver os serviços e pedir um orçamento',
}

/**
 * Só entram ganchos que dizem algo útil sobre a oferta. Horário de funcionamento e bairro
 * ficaram de fora: citar "vi que vocês fecham às 19h" soa como vigilância.
 */
function leadpageAngles(place: Place, facts: Facts): Angle[] {
	const querFazer = QUER_FAZER[kindOf(place.category)]
	const angles: Angle[] = []

	if (facts.site === 'nenhum') {
		const fato =
			'Procurei o negócio no Google e ele só aparece no mapa, sem um site.'
		// Três benefícios verdadeiros e diferentes: "Gerar outra" troca o argumento, não só a saudação.
		angles.push(
			{
				id: 'sem-site',
				fato,
				assunto: `um cliente novo que pesquisa no Google conseguir ${querFazer} direto pelo celular, sem precisar ligar`,
			},
			{
				id: 'sem-site-indicacao',
				fato,
				assunto: `quem ouve falar do negócio por um amigo conseguir ver o trabalho e ${querFazer} antes de ir até lá`,
			},
			{
				id: 'sem-site-fora-expediente',
				fato,
				assunto: `o cliente conseguir ${querFazer} a qualquer hora do dia, sem esperar alguém atender`,
			},
		)
	} else if (facts.site === 'rede_social') {
		const fato =
			'No Google o link do negócio leva só para uma rede social, não para um site.'
		angles.push(
			{
				id: 'so-rede-social',
				fato,
				assunto: `quem não usa essa rede, ou quer só ${querFazer} rápido, conseguir isso sem depender dela`,
			},
			{
				id: 'so-rede-social-organizado',
				fato,
				assunto:
					'ter os serviços e os preços num lugar só, organizados, sem o cliente precisar rolar o feed para achar',
			},
		)
	} else {
		angles.push({
			id: 'site-existente',
			fato: 'O negócio já tem site.',
			assunto:
				'quem entra no site conseguir chamar no WhatsApp com um toque, sem procurar o número',
		})
	}

	if (facts.servicos.length) {
		const servico = facts.servicos[0]
		angles.push({
			id: 'servico',
			fato: `Eles trabalham com ${servico.toLowerCase()}.`,
			assunto: `quem pesquisa ${servico.toLowerCase()} na cidade achar uma página que explica o serviço e tem botão de WhatsApp`,
		})
	}

	return angles
}

function autosystemAngles(facts: Facts): Angle[] {
	const servico = facts.servicos[0]
	const fato = servico ? `Eles trabalham com ${servico.toLowerCase()}.` : ''
	return [
		{
			id: 'orcamento-os',
			fato,
			assunto:
				'o orçamento aprovado virar ordem de serviço sem precisar digitar tudo de novo',
		},
		{
			id: 'pecas',
			fato,
			assunto:
				'saber o que tem de peça em estoque antes de passar o prazo para o cliente',
		},
		{
			id: 'historico',
			fato,
			assunto:
				'ver na hora o histórico de serviços de um carro quando ele volta para a oficina',
		},
		{
			id: 'retorno',
			fato,
			assunto:
				'não esquecer de cobrar retorno dos orçamentos que o cliente deixou parados',
		},
	]
}

export function anglesFor(
	place: Place,
	offer: OfferChoice,
	facts: Facts = extractFacts(place),
): Angle[] {
	return offer === 'leadpage'
		? leadpageAngles(place, facts)
		: autosystemAngles(facts)
}

/** Hash estável: o mesmo lead sempre começa no mesmo ângulo, mas leads diferentes se espalham. */
function hash(text: string): number {
	let h = 0
	for (const char of text) h = (h * 31 + char.charCodeAt(0)) >>> 0
	return h
}

/** `variant` avança a cada "Gerar outra" e troca o ângulo. */
export function pickAngle(
	place: Place,
	offer: OfferChoice,
	variant = 0,
): Angle {
	const angles = anglesFor(place, offer)
	const base = hash(place.placeId || place.title)
	return angles[(base + Math.max(0, variant)) % angles.length]
}

/** O pedido concreto que fecha a mensagem. "Posso voltar a falar depois?" não é um pedido. */
const CONVITES: Record<'leadpage' | 'autosystem', string[]> = {
	leadpage: [
		'perguntar se pode mandar um exemplo de como ficaria a página do negócio dele',
		'perguntar se ele quer ver um exemplo de página feito para o negócio dele',
	],
	autosystem: [
		'perguntar se pode mandar um print de como o sistema fica na tela',
		'oferecer mostrar o sistema em 5 minutos, por chamada ou aqui mesmo no WhatsApp',
	],
}

export function pickStyle(
	place: Place,
	offer: OfferChoice,
	variant = 0,
): Style {
	const base =
		hash(`${place.placeId || place.title}|estilo`) + Math.max(0, variant)
	const formal = kindOf(place.category) === 'clinica'
	const saudacoes = formal ? ['Olá', 'Oi'] : ['Oi', 'Fala', 'Olá']
	const convites = CONVITES[offer === 'leadpage' ? 'leadpage' : 'autosystem']
	return {
		saudacao: saudacoes[base % saudacoes.length],
		convite: convites[(base >>> 2) % convites.length],
	}
}

const CONECTIVOS = new Set([
	'e',
	'de',
	'da',
	'do',
	'das',
	'dos',
	'em',
	'a',
	'o',
])

/** Nome falável: sem emoji, sem lista de serviços e sem endereço, e com caixa normal quando vem GRITANDO. */
export function shortName(title: string): string {
	let name = (title || '')
		.replace(/\p{Extended_Pictographic}/gu, '')
		.replace(/\([^)]*\)/g, '')
		.split(/\s[|\-–—]\s/)[0]
		.replace(/\s+/g, ' ')
		.trim()
	const letters = name.replace(/[^A-Za-zÀ-ÿ]/g, '')
	if (letters.length > 3 && letters === letters.toUpperCase()) {
		name = name
			.toLowerCase()
			.split(' ')
			.map((word, i) =>
				i > 0 && CONECTIVOS.has(word)
					? word
					: word.charAt(0).toUpperCase() + word.slice(1),
			)
			.join(' ')
	}
	return name.length > 40
		? name.slice(0, 40).replace(/\s\S*$/, '')
		: name || title
}
