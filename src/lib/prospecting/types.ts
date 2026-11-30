export interface Review {
	name: string
	pic: string
	rating: number
	text: string
	when: string
	date: string
	reply: string
}

export interface AboutOption {
	name: string
	enabled: boolean
}

export interface AboutGroup {
	id?: string
	name: string
	options: AboutOption[]
}

export interface Place {
	id: string
	city: string
	state: string
	title: string
	category: string
	address: string
	street: string
	postal: string
	phone: string
	website: string
	thumb: string
	link: string
	rating: number
	count: number
	dist: Record<string, number>
	lat: number | null
	lng: number | null
	hours: Record<string, string[]>
	plusCode: string
	status: string
	owner: string
	about: AboutGroup[]
	menu: string
	order: string
	placeId: string
	cid: string
	tz: string
	reviews: Review[]
	_fit?: FitResult
}

export type Temperature = 'quente' | 'morno' | 'frio'

export interface FitResult {
	score: number
	temperature: Temperature
	reasons: string[]
}

export type LeadStatus =
	| 'novo'
	| 'enviado'
	| 'sem_resposta'
	| 'respondendo'
	| 'fechou'
	| 'perdido'
	| 'descartado'

export type DiscardReason =
	| 'sem_numero'
	| 'numero_errado'
	| 'fora_do_publico'
	| 'ja_tem_fornecedor'
	| 'outro'

export interface LeadEvent {
	at: string
	status: LeadStatus
	reason: DiscardReason | null
	via: string | null
}

export interface LeadRecord {
	key: string
	placeId: string
	title: string
	phone: string
	status: LeadStatus
	reason: DiscardReason | null
	note: string
	lastReply: string | null
	lastReplyAt: string | null
	sentAt: string | null
	/** Último envio nosso (primeiro contato ou follow-up). Ausente em registros antigos. */
	lastContactAt?: string | null
	/** Quantos follow-ups já foram enviados depois do primeiro contato. */
	followUps?: number
	/** Oferta usada no primeiro contato (auto, autosystem ou leadpage). */
	offer?: string | null
	createdAt: string
	updatedAt: string
	history: LeadEvent[]
}

export interface ChatMessage {
	id: string
	key: string
	placeId: string
	title: string
	phone: string
	direction: 'in' | 'out'
	text: string
	at: string
	messageId: string | null
}

export type StatusFilter = '' | 'em_aberto' | LeadStatus
