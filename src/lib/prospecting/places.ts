import { parseCSV } from './csv'
import type { AboutGroup, Place, Review } from './types'

function json<T>(value: string | undefined): T | null {
	if (!value || !value.trim()) return null
	try {
		return JSON.parse(value) as T
	} catch {
		return null
	}
}

function clean(value: string | undefined): string | null {
	const v =
		value && String(value).trim() && String(value).trim() !== 'null'
			? String(value).trim()
			: ''
	return v || null
}

export function parsePlaces(rows: string[][]): Place[] {
	const header = rows[0]
	return rows.slice(1).map((r) => {
		const o: Record<string, string> = {}
		header.forEach((h, i) => {
			o[h] = r[i] === undefined ? '' : r[i]
		})

		const addr = json<Record<string, string>>(o.complete_address) || {}
		const hours = json<Record<string, string[]>>(o.open_hours) || {}
		const owner = json<Record<string, string>>(o.owner) || {}
		const about = json<AboutGroup[]>(o.about) || []
		const menu = json<{ link?: string }>(o.menu) || {}
		const order = json<{ link?: string }>(o.order_online)
		const dist = json<Record<string, number>>(o.reviews_per_rating) || {}
		const revs = json<Record<string, unknown>[]>(o.user_reviews) || []

		const reviews: Review[] = revs
			.map((rv) => ({
				name: String(rv.Name || ''),
				pic: String(rv.ProfilePicture || ''),
				rating: Number(rv.rating_float || rv.Rating || 0),
				text: String(rv.text_original || rv.Description || ''),
				when: String(rv.When || ''),
				date: rv.published_at ? String(rv.published_at).slice(0, 10) : '',
				reply: String(rv.reply_text_original || ''),
			}))
			.filter((rv) => rv.text)

		return {
			id: o.input_id || '',
			city: addr.city || '',
			state: addr.state || '',
			title: clean(o.title) || 'Sem nome',
			category: clean(o.category) || '',
			address: clean(o.address) || '',
			street: addr.street || '',
			postal: addr.postal_code || '',
			phone: clean(o.phone) || '',
			website: clean(o.website) || '',
			thumb: clean(o.thumbnail) || '',
			link: clean(o.link) || '',
			rating: Number.parseFloat(o.review_rating) || 0,
			count: Number.parseInt(o.review_count, 10) || 0,
			dist: {
				'1': Number(dist['1']) || 0,
				'2': Number(dist['2']) || 0,
				'3': Number(dist['3']) || 0,
				'4': Number(dist['4']) || 0,
				'5': Number(dist['5']) || 0,
			},
			lat: Number.parseFloat(o.latitude) || null,
			lng: Number.parseFloat(o.longitude) || null,
			hours,
			plusCode: clean(o.plus_code) || '',
			status: clean(o.status) || '',
			owner: owner.name || '',
			about: Array.isArray(about) ? about : [],
			menu: menu.link || '',
			order: order?.link ? order.link : '',
			placeId: clean(o.place_id) || '',
			cid: clean(o.cid) || '',
			tz: clean(o.timezone) || '',
			reviews,
		}
	})
}

/** Lê o texto de um CSV do scraper e devolve os lugares. */
export function placesFromCsv(text: string): Place[] {
	const rows = parseCSV(text)
	return rows.length < 2 ? [] : parsePlaces(rows)
}

/** Chave estável do lead: `place_id` do Google ou título + endereço. */
export function placeKey(
	p: Pick<Place, 'placeId' | 'title' | 'address'>,
): string {
	return p.placeId || `${p.title}|${p.address}`
}

/** Junta lugares de várias coletas; o mesmo lugar só entra uma vez, vale o primeiro. */
export function mergePlaces(...lists: Place[][]): Place[] {
	const seen = new Set<string>()
	const out: Place[] = []
	for (const list of lists) {
		for (const p of list) {
			const key = placeKey(p)
			if (seen.has(key)) continue
			seen.add(key)
			out.push(p)
		}
	}
	return out
}

/** Normaliza para o formato do WhatsApp: só dígitos, com DDI 55 quando for número brasileiro. */
export function waDigits(raw: string | null | undefined): string {
	const digits = String(raw ?? '').replace(/\D/g, '')
	if (!digits) return ''
	if (digits.length > 13) return digits.slice(-13)
	if (digits.length === 10 || digits.length === 11) return `55${digits}`
	if (digits.length === 12 && digits.startsWith('0'))
		return `55${digits.slice(1)}`
	return digits
}

/** Últimos 8 dígitos: usado como fallback quando o nono dígito do celular difere. */
export function phoneSuffix(digits: string): string {
	return digits.length > 8 ? digits.slice(-8) : digits
}

export function findPlaceByPhone(
	places: Place[],
	jidOrNumber: string | null | undefined,
): Place | null {
	const digits = waDigits(jidOrNumber)
	if (!digits) return null
	const suffix = phoneSuffix(digits)
	for (const place of places) {
		const phone = waDigits(place.phone)
		if (!phone) continue
		if (phone === digits || phoneSuffix(phone) === suffix) return place
	}
	return null
}
