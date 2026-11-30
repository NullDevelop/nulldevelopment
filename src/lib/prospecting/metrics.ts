import { OFFER_LABEL, type OfferChoice } from './offer'
import type { ChatMessage, LeadRecord, Place } from './types'

/** Abaixo disso a taxa oscila demais para decidir qualquer coisa. */
export const MIN_SAMPLE = 10
const CATEGORY_LIMIT = 8

export interface MetricBucket {
	key: string
	label: string
	contacted: number
	replied: number
	closed: number
	replyRate: number | null
	closeRate: number | null
}

export interface Metrics {
	totals: MetricBucket
	byOffer: MetricBucket[]
	byCategory: MetricBucket[]
	/** Mediana, em horas, entre o primeiro envio e a primeira resposta. */
	medianReplyHours: number | null
	/** Poucos envios no total: os números ainda não permitem comparar. */
	lowSample: boolean
}

function percent(part: number, whole: number): number | null {
	return whole ? Math.round((part / whole) * 100) : null
}

function bucket(key: string, label: string): MetricBucket {
	return {
		key,
		label,
		contacted: 0,
		replied: 0,
		closed: 0,
		replyRate: null,
		closeRate: null,
	}
}

function finish(b: MetricBucket): MetricBucket {
	return {
		...b,
		replyRate: percent(b.replied, b.contacted),
		closeRate: percent(b.closed, b.contacted),
	}
}

function median(values: number[]): number | null {
	if (!values.length) return null
	const sorted = [...values].sort((a, b) => a - b)
	const mid = Math.floor(sorted.length / 2)
	return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export function hasReplied(record: LeadRecord): boolean {
	return (
		Boolean(record.lastReplyAt) ||
		record.status === 'respondendo' ||
		record.status === 'fechou'
	)
}

export function medianReplyHours(messages: ChatMessage[]): number | null {
	const firstOut = new Map<string, number>()
	const replied = new Set<string>()
	const hours: number[] = []

	for (const m of [...messages].sort((a, b) => a.at.localeCompare(b.at))) {
		const at = Date.parse(m.at)
		if (Number.isNaN(at)) continue
		if (m.direction === 'out') {
			if (!firstOut.has(m.key)) firstOut.set(m.key, at)
			continue
		}
		const sent = firstOut.get(m.key)
		if (sent === undefined || replied.has(m.key)) continue
		replied.add(m.key)
		hours.push(Math.max(0, (at - sent) / 3_600_000))
	}
	return median(hours)
}

function bucketFor(
	map: Map<string, MetricBucket>,
	key: string,
	label: string,
): MetricBucket {
	let found = map.get(key)
	if (!found) {
		found = bucket(key, label)
		map.set(key, found)
	}
	return found
}

/**
 * Agrupa os leads já contatados por oferta e por categoria.
 * `offerOf` resolve a oferta de registros antigos, que não guardaram qual foi usada.
 */
export function buildMetrics(
	places: Place[],
	records: Iterable<LeadRecord>,
	messages: ChatMessage[],
	offerOf: (place: Place | null) => OfferChoice,
): Metrics {
	const byKey = new Map<string, Place>()
	for (const place of places) {
		byKey.set(place.title, place)
		if (place.placeId) byKey.set(place.placeId, place)
	}

	const totals = bucket('total', 'Todos')
	const offers = new Map<string, MetricBucket>()
	const categories = new Map<string, MetricBucket>()

	const add = (b: MetricBucket, replied: boolean, closed: boolean) => {
		b.contacted++
		if (replied) b.replied++
		if (closed) b.closed++
	}

	for (const record of records) {
		if (!record.sentAt) continue
		const place = byKey.get(record.key) ?? null
		const replied = hasReplied(record)
		const closed = record.status === 'fechou'

		const offer =
			record.offer && record.offer in OFFER_LABEL
				? (record.offer as OfferChoice)
				: offerOf(place)
		const category = place?.category || 'Sem categoria'

		add(totals, replied, closed)
		add(bucketFor(offers, offer, OFFER_LABEL[offer]), replied, closed)
		add(bucketFor(categories, category, category), replied, closed)
	}

	const ranked = (
		map: Map<string, MetricBucket>,
		limit = Number.POSITIVE_INFINITY,
	) =>
		[...map.values()]
			.sort(
				(a, b) => b.contacted - a.contacted || a.label.localeCompare(b.label),
			)
			.slice(0, limit)
			.map(finish)

	return {
		totals: finish(totals),
		byOffer: ranked(offers),
		byCategory: ranked(categories, CATEGORY_LIMIT),
		medianReplyHours: medianReplyHours(messages),
		lowSample: totals.contacted < MIN_SAMPLE,
	}
}
