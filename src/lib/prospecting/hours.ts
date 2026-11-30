import type { Place } from './types'

export const DAYS = [
	'domingo',
	'segunda-feira',
	'terça-feira',
	'quarta-feira',
	'quinta-feira',
	'sexta-feira',
	'sábado',
]
export const DAYS_ORDER = [
	'segunda-feira',
	'terça-feira',
	'quarta-feira',
	'quinta-feira',
	'sexta-feira',
	'sábado',
	'domingo',
]
export const DAY_LABEL: Record<string, string> = {
	'segunda-feira': 'Segunda',
	'terça-feira': 'Terça',
	'quarta-feira': 'Quarta',
	'quinta-feira': 'Quinta',
	'sexta-feira': 'Sexta',
	sábado: 'Sábado',
	domingo: 'Domingo',
}

type Range = [number, number]

export interface RangeInfo {
	state: 'open' | 'closed' | 'unknown'
	text: string
}

function parseRange(str: string): Range | null {
	const m = String(str).match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/)
	if (!m) return null
	const a = Number(m[1]) * 60 + Number(m[2])
	let b = Number(m[3]) * 60 + Number(m[4])
	if (b <= a) b += 1440
	return [a, b]
}

function hhmm(total: number): string {
	const hh = String(Math.floor((total % 1440) / 60)).padStart(2, '0')
	const mm = String(total % 60).padStart(2, '0')
	return `${hh}h${mm}`
}

export function rangeInfo(p: Place, now: Date): RangeInfo {
	const key = DAYS[now.getDay()]
	const list = p.hours[key]
	if (!list || !list.length) {
		return { state: 'unknown', text: 'Horário não informado' }
	}

	const flat = list.join(' ')
	const cur = now.getHours() * 60 + now.getMinutes()

	if (/fechado/i.test(flat)) return { state: 'closed', text: 'Fechado hoje' }

	const ranges = list.map(parseRange).filter((r): r is Range => r !== null)
	for (const [a, b] of ranges) {
		if ((cur >= a && cur < b) || (cur + 1440 >= a && cur + 1440 < b)) {
			return { state: 'open', text: `Aberto agora · fecha às ${hhmm(b)}` }
		}
	}

	const next = ranges.find(([a]) => a > cur)
	if (next)
		return { state: 'closed', text: `Fechado · abre às ${hhmm(next[0])}` }

	for (let i = 1; i <= 7; i++) {
		const d = DAYS[(now.getDay() + i) % 7]
		const l = p.hours[d]
		if (!l || !l.length || /fechado/i.test(l.join(' '))) continue
		const r = l.map(parseRange).find((x): x is Range => x !== null)
		if (r) {
			const when = i === 1 ? 'amanhã' : (DAY_LABEL[d] ?? d)
			return {
				state: 'closed',
				text: `Fechado · ${when} às ${hhmm(r[0])}`,
			}
		}
	}
	return { state: 'closed', text: 'Fechado' }
}

export function isOpenNow(p: Place, now: Date = new Date()): boolean {
	return rangeInfo(p, now).state === 'open'
}
