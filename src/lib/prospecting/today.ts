import { fitOf } from './fit'
import { contactedAt, daysSince, stageOf } from './pipeline'
import type { LeadRecord, Place } from './types'

/** Depois deste número de follow-ups sem resposta, o melhor é encerrar o lead. */
export const MAX_FOLLOW_UPS = 2

export interface FollowUpItem {
	place: Place
	record: LeadRecord
	/** Dias desde o último envio. */
	days: number
	/** Número do follow-up que seria enviado agora (1 = primeiro). */
	attempt: number
	/** Já houve follow-ups demais: sugerir marcar como perdido em vez de insistir. */
	final: boolean
}

export interface FreshItem {
	place: Place
	mobile: boolean
}

export interface TodayPlan {
	followUps: FollowUpItem[]
	fresh: FreshItem[]
}

/** Celular brasileiro: 9 dígitos começando em 9 (ou 8 dígitos antigos começando em 6–9) depois do DDD. */
export function isMobilePhone(phone: string): boolean {
	let digits = String(phone ?? '').replace(/\D/g, '')
	if (digits.length > 11 && digits.startsWith('55')) digits = digits.slice(2)
	if (digits.length < 10) return false
	const local = digits.slice(2)
	if (local.length === 9) return local.startsWith('9')
	if (local.length === 8) return /^[6-9]/.test(local)
	return false
}

function leadKeyOf(place: Pick<Place, 'placeId' | 'title'>): string {
	return place.placeId || place.title
}

export function buildToday(
	places: Place[],
	records: Iterable<LeadRecord>,
	now: Date = new Date(),
	freshLimit = 10,
): TodayPlan {
	const byKey = new Map<string, LeadRecord>()
	for (const record of records) byKey.set(record.key, record)

	const followUps: FollowUpItem[] = []
	const fresh: FreshItem[] = []

	for (const place of places) {
		if (!place.phone) continue
		const record = byKey.get(leadKeyOf(place)) ?? byKey.get(place.title) ?? null
		const stage = stageOf(record, now)

		if (stage === 'sem_resposta' && record) {
			const done = record.followUps ?? 0
			followUps.push({
				place,
				record,
				days: daysSince(contactedAt(record), now) ?? 0,
				attempt: done + 1,
				final: done >= MAX_FOLLOW_UPS,
			})
		} else if (stage === 'novo') {
			fresh.push({ place, mobile: isMobilePhone(place.phone) })
		}
	}

	followUps.sort(
		(a, b) => b.days - a.days || a.place.title.localeCompare(b.place.title),
	)
	fresh.sort(
		(a, b) =>
			Number(b.mobile) - Number(a.mobile) ||
			fitOf(b.place).score - fitOf(a.place).score ||
			a.place.title.localeCompare(b.place.title),
	)

	return { followUps, fresh: fresh.slice(0, freshLimit) }
}
