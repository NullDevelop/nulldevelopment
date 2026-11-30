import type { Prisma } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import { parseCSV } from './csv'
import { parsePlaces, placeKey, waDigits } from './places'
import type { Place } from './types'

export interface ImportResult {
	batchId: string
	total: number
	created: number
	updated: number
	skipped: number
}

function json(value: unknown): Prisma.InputJsonValue {
	return value as Prisma.InputJsonValue
}

function leadData(place: Place) {
	return {
		placeId: place.placeId || null,
		title: place.title,
		category: place.category,
		address: place.address,
		street: place.street,
		city: place.city,
		state: place.state,
		postal: place.postal,
		phone: place.phone,
		phoneDigits: waDigits(place.phone),
		website: place.website,
		link: place.link,
		thumb: place.thumb,
		plusCode: place.plusCode,
		owner: place.owner,
		menu: place.menu,
		orderLink: place.order,
		cid: place.cid,
		tz: place.tz,
		statusRaw: place.status,
		rating: place.rating,
		reviewCount: place.count,
		lat: place.lat,
		lng: place.lng,
		dist: json(place.dist),
		hours: json(place.hours),
		about: json(place.about),
		reviews: json(place.reviews),
	}
}

function isValid(place: Place): boolean {
	if (!place.title || place.title === 'Sem nome') return false
	if (!place.placeId && !place.address) return false
	return true
}

/**
 * Importa um CSV do scraper do Google Maps. O mesmo lugar (por place_id ou
 * título + endereço) é atualizado; dados de acompanhamento (status, notas,
 * oferta, cliente) são preservados.
 */
export async function importPlacesCsv(
	filename: string,
	text: string,
): Promise<ImportResult> {
	const rows = parseCSV(text)
	const places = rows.length < 2 ? [] : parsePlaces(rows)

	const batch = await prisma.importBatch.create({
		data: { filename: filename || 'importacao.csv', total: places.length },
	})

	let created = 0
	let updated = 0
	let skipped = 0
	const seen = new Set<string>()

	for (const place of places) {
		const key = placeKey(place)
		if (!isValid(place) || !key || seen.has(key)) {
			skipped++
			continue
		}
		seen.add(key)

		try {
			const existing = await prisma.lead.findUnique({
				where: { key },
				select: { id: true },
			})

			if (existing) {
				await prisma.lead.update({
					where: { key },
					data: { ...leadData(place), importBatchId: batch.id },
				})
				updated++
			} else {
				await prisma.lead.create({
					data: {
						key,
						...leadData(place),
						importBatchId: batch.id,
					},
				})
				created++
			}
		} catch (error) {
			console.error('Falha ao importar lead', key, error)
			skipped++
		}
	}

	await prisma.importBatch.update({
		where: { id: batch.id },
		data: { created, updated, skipped },
	})

	return { batchId: batch.id, total: places.length, created, updated, skipped }
}
