import type {
	DiscardReason,
	LeadRecord,
	LeadStatus,
	StatusFilter,
} from './types'

export const FOLLOW_UP_DAYS = 3
const DAY_MS = 86_400_000

export const STAGE_ORDER: readonly LeadStatus[] = [
	'novo',
	'enviado',
	'sem_resposta',
	'respondendo',
	'fechou',
	'perdido',
	'descartado',
]

export const STAGE_LABELS: Record<LeadStatus, string> = {
	novo: 'Novo',
	enviado: 'Enviado',
	sem_resposta: 'Sem resposta',
	respondendo: 'Respondendo',
	fechou: 'Fechou',
	perdido: 'Perdido',
	descartado: 'Descartado',
}

export const STAGE_HINTS: Record<LeadStatus, string> = {
	novo: 'Ainda não contatado',
	enviado: 'Mensagem enviada, aguardando retorno',
	sem_resposta: `Sem retorno há ${FOLLOW_UP_DAYS}+ dias ou marcado manualmente`,
	respondendo: 'Lead respondeu — conversa em andamento',
	fechou: 'Fechou negócio',
	perdido: 'Não fechou (perdido para concorrência, sem budget…)',
	descartado: 'Fora do processo: sem número, número errado ou fora do público',
}

export const REASON_LABELS: Record<DiscardReason, string> = {
	sem_numero: 'Sem número',
	numero_errado: 'Número errado',
	fora_do_publico: 'Fora do público',
	ja_tem_fornecedor: 'Já tem fornecedor',
	outro: 'Outro motivo',
}

export const OPEN_STAGES: readonly LeadStatus[] = [
	'novo',
	'enviado',
	'sem_resposta',
	'respondendo',
]

export function daysSince(
	iso: string | null | undefined,
	now: Date = new Date(),
): number | null {
	if (!iso) return null
	const time = Date.parse(iso)
	if (Number.isNaN(time)) return null
	return Math.max(0, Math.floor((now.getTime() - time) / DAY_MS))
}

/** Data a partir da qual contamos o silêncio: o último envio (follow-up incluso), senão o primeiro. */
export function contactedAt(
	record: LeadRecord | null | undefined,
): string | null {
	return record?.lastContactAt ?? record?.sentAt ?? null
}

/** Estágio efetivo: um "enviado" parado há 3+ dias conta como "sem resposta". */
export function stageOf(
	record: LeadRecord | null | undefined,
	now: Date = new Date(),
): LeadStatus {
	if (!record) return 'novo'
	if (record.status === 'enviado') {
		const days = daysSince(contactedAt(record), now)
		if (days !== null && days >= FOLLOW_UP_DAYS) return 'sem_resposta'
	}
	return record.status
}

export function stageIndex(status: LeadStatus): number {
	const index = STAGE_ORDER.indexOf(status)
	return index === -1 ? 0 : index
}

export function matchesStatus(
	record: LeadRecord | null | undefined,
	filter: StatusFilter,
	now: Date = new Date(),
): boolean {
	if (!filter) return true
	const stage = stageOf(record, now)
	if (filter === 'em_aberto') return OPEN_STAGES.includes(stage)
	return stage === filter
}

export type StageCounts = Record<LeadStatus, number>

export function emptyCounts(): StageCounts {
	return Object.fromEntries(STAGE_ORDER.map((s) => [s, 0])) as StageCounts
}

/** Contagem por estágio sobre todos os leads (inclusive os sem registro = novos). */
export function buildPipeline(
	records: Iterable<LeadRecord>,
	placeCount: number,
	now: Date = new Date(),
): StageCounts {
	const counts = emptyCounts()
	counts.novo = placeCount
	for (const record of records) {
		const stage = stageOf(record, now)
		if (stage === 'novo') continue
		counts[stage]++
		counts.novo--
	}
	return counts
}

/** % de contatados que tiveram retorno (respondendo + fechou). */
export function responseRate(counts: StageCounts): number | null {
	const contacted =
		counts.enviado +
		counts.sem_resposta +
		counts.respondendo +
		counts.fechou +
		counts.perdido
	if (!contacted) return null
	return Math.round(((counts.respondendo + counts.fechou) / contacted) * 100)
}

export function stageLabel(
	record: LeadRecord | null | undefined,
	now: Date = new Date(),
): string {
	const stage = stageOf(record, now)
	if (stage === 'enviado' || stage === 'sem_resposta') {
		const days = daysSince(contactedAt(record), now)
		if (days !== null) return `${STAGE_LABELS[stage]} · ${days}d`
	}
	return STAGE_LABELS[stage]
}
