import type { FitResult, Place, Temperature } from './types'

export function computeFit(p: Place): FitResult {
	let s = 0
	const reasons: string[] = []

	if (!p.website) {
		s += 30
		reasons.push('Sem site — oportunidade clara')
	} else {
		s -= 8
		reasons.push('Já possui site — foco vira sistema/automação')
	}

	if (p.rating >= 4.5) {
		s += 20
	} else if (p.rating >= 4) {
		s += 12
	} else if (p.rating < 3.5) {
		s -= 6
	}

	if (p.count >= 50) {
		s += 15
	} else if (p.count >= 20) {
		s += 8
	}

	if (p.phone) {
		s += 10
		reasons.push('Tem telefone — contato facilitado')
	}

	if (p.reviews.some((r) => r.reply)) {
		s += 10
	}

	if (
		/cl[ií]nica|odontol|dentista|veterin|advocac|imobili|oficina|mec[aâ]nica|sal[aã]o|est[eé]tica|barbear/i.test(
			p.category,
		)
	) {
		s += 10
		reasons.push(`Categoria de ticket alto (${p.category})`)
	}

	if (p.about.length) s += 4
	if (p.order || p.menu) s += 3
	if (!p.city) s -= 3

	s = Math.max(0, Math.min(100, Math.round(s)))
	return {
		score: s,
		temperature: s >= 70 ? 'quente' : s >= 40 ? 'morno' : 'frio',
		reasons: reasons.slice(0, 3),
	}
}

export function fitOf(p: Place): FitResult {
	if (!p._fit) p._fit = computeFit(p)
	return p._fit
}

export function fitTempClass(t: Temperature): 'hot' | 'warm' | 'cold' {
	return t === 'quente' ? 'hot' : t === 'morno' ? 'warm' : 'cold'
}
