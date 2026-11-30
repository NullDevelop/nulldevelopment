import { DAY_LABEL, DAYS, rangeInfo } from './hours'
import type { Place } from './types'

export type OfferChoice = 'auto' | 'autosystem' | 'leadpage'

export interface ReadySystem {
	name: string
	url: string
	match: string[]
	pitch: string
	features: string[]
}

export interface Offer {
	name: string
	products: string[]
	systems: ReadySystem[]
	differentiators: string[]
	target: string
	cta: string
	leadpage: { name: string; pitch: string }
}

export const OFFER_LABEL: Record<OfferChoice, string> = {
	auto: 'Automático',
	autosystem: 'AutoSystem',
	leadpage: 'LeadPage',
}

export const OFFER: Offer = {
	name: 'Null Development',

	products: [
		'Sites profissionais e landing pages de conversão',
		'Sistemas e software sob medida (agendamento, PDV, ERP, CRM, portais)',
		'Integração com WhatsApp e automações',
	],

	systems: [
		{
			name: 'AutoSystem',
			url: 'https://autosystem.nulldev.com.br',
			match: [
				'oficina',
				'mecanica',
				'automotiva',
				'funilaria',
				'auto eletrica',
				'suspensao',
				'transmissao',
			],
			pitch:
				'sistema de gestão para oficinas e empresas de serviço: orçamentos e ordens de serviço com status, ' +
				'cadastro de clientes (CPF/CNPJ) e veículos com histórico, estoque com SKU e preço, PDF dos documentos, ' +
				'dashboard de atendimento e planos Basic, Plus e Professional',
			features: [
				'Gestão multi-empresa com convite de membros',
				'Clientes com CPF e CNPJ',
				'Veículos vinculados ao cliente com histórico de serviços',
				'Estoque de peças e insumos com SKU e preço',
				'Orçamentos com status: pendente, aprovado ou rejeitado',
				'Ordens de serviço geradas do orçamento, com status: aberto, em progresso, concluído ou cancelado',
				'PDF profissional de orçamento e de ordem de serviço',
				'Planos Basic, Plus e Professional com limites de recursos e checkout',
				'Dashboard com métricas de atendimento',
			],
		},
	],

	differentiators: [
		'Entrega rápida e preço justo para o tamanho do negócio',
		'Suporte próximo e humano, sem call center',
		'Foco em gerar clientes, não só em estética',
	],

	target:
		'Pequenas e médias empresas locais: oficinas, barbearias, clínicas, odontológicos, consultórios, restaurantes, lojas de bairro',

	cta: 'Posso te mandar um exemplo parecido com o seu tipo de negócio?',

	leadpage: {
		name: 'LeadPage',
		pitch:
			'site/landing page de conversão, rápido e feito para o negócio local: apresenta serviços e fotos, ' +
			'abre direto no WhatsApp e aparece bem no Google',
	},
}

function normText(value: unknown): string {
	return String(value || '')
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
}

export function matchSystem(
	place: Pick<Place, 'category' | 'title' | 'status'>,
): ReadySystem | null {
	const list = OFFER.systems
	if (!list.length) return null

	const hay = normText([place.category, place.title, place.status].join(' '))
	for (const sys of list) {
		const kws = (sys.match || []).map(normText).filter(Boolean)
		if (kws.some((k) => hay.includes(k))) return sys
	}
	return null
}

export function autoSystem(): ReadySystem | null {
	return OFFER.systems.find((s) => s.name === 'AutoSystem') ?? null
}

/**
 * Resolve o produto a oferecer na mensagem:
 * - auto: escolhe o sistema pronto pela categoria;
 * - autosystem: força o AutoSystem, mesmo fora de oficina;
 * - leadpage: sem sistema, oferece só site/landing page.
 */
export function resolveSystem(
	place: Pick<Place, 'category' | 'title' | 'status'>,
	choice: OfferChoice = 'auto',
): ReadySystem | null {
	if (choice === 'leadpage') return null
	if (choice === 'autosystem') return autoSystem()
	return matchSystem(place)
}

export function normalizeOffer(value: unknown): OfferChoice {
	return value === 'autosystem' || value === 'leadpage' ? value : 'auto'
}

/** `auto` deixa de existir aqui: com sistema pronto para a categoria é AutoSystem, senão é LeadPage. */
export function effectiveOffer(
	choice: OfferChoice,
	sys: ReadySystem | null,
): 'autosystem' | 'leadpage' {
	if (choice === 'leadpage') return 'leadpage'
	if (choice === 'autosystem') return 'autosystem'
	return sys ? 'autosystem' : 'leadpage'
}

/** Oferta que combina com a categoria (usada pelo UI antes de gerar). */
export function matchesAutoSystem(
	place: Pick<Place, 'title' | 'category' | 'status'>,
): boolean {
	return Boolean(matchSystem(place))
}

/** Próximo aberto, usado na página de hoje. */
export function nextOpenLabel(place: Place, now: Date = new Date()): string {
	const info = rangeInfo(place, now)
	if (info.state === 'open') return info.text
	for (let i = 1; i <= 7; i++) {
		const day = DAYS[(now.getDay() + i) % 7]
		const list = place.hours[day]
		if (!list?.length || /fechado/i.test(list.join(' '))) continue
		const label = i === 1 ? 'amanhã' : (DAY_LABEL[day] ?? day)
		return `${label}: ${list[0]}`
	}
	return info.text
}
