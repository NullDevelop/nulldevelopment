import { formatCurrency } from './billing-format'

export type FinanceKind = 'gasto' | 'recebimento'

export const financeCategories: Record<FinanceKind, readonly string[]> = {
	gasto: [
		'IA e assinaturas',
		'Domínios e hospedagem',
		'Internet e telefone',
		'Impostos',
		'Equipamentos',
		'Serviços de terceiros',
		'Outros',
	],
	recebimento: ['Projetos', 'Mensalidades', 'Outros'],
}

export interface FinanceItem {
	id: string
	kind: FinanceKind
	description: string
	category: string
	amountCents: number
	/** Conta ou cartão de onde saiu ou onde entrou o dinheiro. */
	account: string | null
	/** AAAA-MM-DD; no fixo, é a primeira cobrança. */
	date: string
	monthly: boolean
	/** AAAA-MM do último mês de um fixo encerrado. */
	endsOn: string | null
}

/** Aceita "550", "99,90", "99.90" e "R$ 1.234,56". Devolve centavos. */
export function parseAmount(text: string) {
	let value = text.replace(/R\$|\s/g, '')
	if (value.includes(',') || !/\.\d{1,2}$/.test(value)) {
		value = value.replace(/\./g, '').replace(',', '.')
	}
	if (!/^\d+(\.\d{1,2})?$/.test(value)) return null
	const cents = Math.round(Number(value) * 100)
	return cents > 0 ? cents : null
}

/** Máscara do campo de valor: os dígitos entram pelos centavos. */
export function maskAmount(text: string) {
	const cents = Number(text.replace(/\D/g, '').slice(0, 9))
	return cents ? formatCurrency(cents / 100) : ''
}

export function shiftMonth(month: string, delta: number) {
	const [year, number] = month.split('-').map(Number)
	return new Date(Date.UTC(year, number - 1 + delta, 1))
		.toISOString()
		.slice(0, 7)
}

function dayInMonth(item: FinanceItem, month: string) {
	const start = item.date.slice(0, 7)
	if (!item.monthly) return start === month ? item.date : null
	if (month < start || (item.endsOn && month > item.endsOn)) return null

	const [year, number] = month.split('-').map(Number)
	const lastDay = new Date(Date.UTC(year, number, 0)).getUTCDate()
	const day = Math.min(Number(item.date.slice(8)), lastDay)
	return `${month}-${String(day).padStart(2, '0')}`
}

export function summarize(items: FinanceItem[], month: string) {
	const entries = items
		.flatMap((item) => {
			const day = dayInMonth(item, month)
			return day ? [{ ...item, day }] : []
		})
		.sort((a, b) => a.day.localeCompare(b.day))

	let received = 0
	let spent = 0
	const categories = new Map<string, number>()
	for (const entry of entries) {
		if (entry.kind === 'recebimento') {
			received += entry.amountCents
		} else {
			spent += entry.amountCents
			categories.set(
				entry.category,
				(categories.get(entry.category) ?? 0) + entry.amountCents,
			)
		}
	}

	return {
		entries,
		received,
		spent,
		balance: received - spent,
		byCategory: [...categories].sort((a, b) => b[1] - a[1]),
	}
}

/** Saldo de janeiro até o mês informado. */
export function summarizeYear(items: FinanceItem[], month: string) {
	const [year, number] = month.split('-')
	let balance = 0
	for (let current = 1; current <= Number(number); current++) {
		balance += summarize(
			items,
			`${year}-${String(current).padStart(2, '0')}`,
		).balance
	}
	return balance
}
