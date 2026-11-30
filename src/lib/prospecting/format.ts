import type { Place } from './types'

export function norm(value: unknown): string {
	return String(value || '')
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
}

export function fmt(n: number): string {
	return n.toLocaleString('pt-BR')
}

export function fmt1(n: number): string {
	return n.toLocaleString('pt-BR', {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1,
	})
}

export function mapsUrl(
	p: Pick<Place, 'link' | 'lat' | 'lng' | 'title'>,
): string {
	if (p.link) return p.link
	if (p.lat != null && p.lng != null) {
		return `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`
	}
	return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.title)}`
}
