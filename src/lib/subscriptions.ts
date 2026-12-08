import { formatCurrency } from './billing-format'
import { daysUntil, describeDaysLeft, formatDay } from './domains'
import { shiftMonth } from './finance'

export type Cycle = 'mensal' | 'anual'
export type SubscriptionStatus =
	| 'atrasada'
	| 'vence em breve'
	| 'em dia'
	| 'encerrada'

/** Com quantos dias de antecedência a cobrança passa a aparecer nos avisos. */
export const WARNING_DAYS: Record<Cycle, number> = { mensal: 7, anual: 30 }

export interface Charge {
	clientName: string
	service: string
	amountCents: number
	/** AAAA-MM-DD */
	nextDueOn: string
}

type Dated = Pick<Charge, 'nextDueOn'> & { cycle: Cycle; active: boolean }

function dateInMonth(month: string, day: number) {
	const [year, number] = month.split('-').map(Number)
	const lastDay = new Date(Date.UTC(year, number, 0)).getUTCDate()
	return `${month}-${String(Math.min(day, lastDay)).padStart(2, '0')}`
}

/** `dueDay` é o dia combinado: o 31 vira 28 em fevereiro e volta em março. */
export function shiftDueDate(
	date: string,
	cycle: Cycle,
	dueDay: number,
	steps: number,
) {
	const months = steps * (cycle === 'mensal' ? 1 : 12)
	return dateInMonth(shiftMonth(date.slice(0, 7), months), dueDay)
}

export function subscriptionStatus(
	{ nextDueOn, cycle, active }: Dated,
	today: string,
): SubscriptionStatus {
	if (!active) return 'encerrada'
	const days = daysUntil(nextDueOn, today)
	if (days < 0) return 'atrasada'
	return days <= WARNING_DAYS[cycle] ? 'vence em breve' : 'em dia'
}

const STATUS_ORDER: SubscriptionStatus[] = [
	'atrasada',
	'vence em breve',
	'em dia',
	'encerrada',
]

/** Um grupo por cliente: a pior situação e o vencimento mais próximo dela. */
export function groupByClient<
	T extends Dated & Pick<Charge, 'clientName' | 'amountCents'>,
>(charges: T[], today: string) {
	const byName = new Map<string, (T & { status: SubscriptionStatus })[]>()
	const sorted = charges
		.map((charge) => ({
			...charge,
			status: subscriptionStatus(charge, today),
		}))
		.sort(
			(a, b) =>
				STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
				a.nextDueOn.localeCompare(b.nextDueOn),
		)
	for (const charge of sorted) {
		const key = charge.clientName.trim().toLocaleLowerCase('pt-BR')
		byName.set(key, [...(byName.get(key) ?? []), charge])
	}

	// Como as cobranças já vêm ordenadas, a primeira de cada grupo manda.
	return [...byName].map(([key, list]) => {
		const total = (cycle: Cycle) =>
			list
				.filter((charge) => charge.active && charge.cycle === cycle)
				.reduce((sum, charge) => sum + charge.amountCents, 0)
		return {
			key,
			clientName: list[0].clientName.trim(),
			status: list[0].status,
			nextDueOn: list[0].nextDueOn,
			monthlyCents: total('mensal'),
			yearlyCents: total('anual'),
			charges: list,
		}
	})
}

/** Multa de 2% e juros de 1% ao mês por dia, como no contrato (sem o IPCA). */
export function lateAmount(amountCents: number, daysLate: number) {
	if (daysLate <= 0) return amountCents
	return Math.round(amountCents * (1.02 + (0.01 * daysLate) / 30))
}

export function whatsappLink(phone: string | null, message: string) {
	let digits = (phone ?? '').replace(/\D/g, '')
	if (digits.length === 10 || digits.length === 11) digits = `55${digits}`
	if (digits.length < 12) return null
	return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function chargeMessage(charge: Charge, today: string) {
	const daysLate = -daysUntil(charge.nextDueOn, today)
	const greeting = `Olá, ${charge.clientName.split(' ')[0]}! Tudo bem?`
	const value = formatCurrency(charge.amountCents / 100)
	const day = formatDay(charge.nextDueOn)

	if (daysLate > 0) {
		const total = formatCurrency(lateAmount(charge.amountCents, daysLate) / 100)
		return `${greeting} O pagamento de ${charge.service} (${value}) venceu em ${day}. Com multa e juros, o valor de hoje é ${total}. Consegue regularizar?`
	}
	return `${greeting} Passando para lembrar que o pagamento de ${charge.service}, no valor de ${value}, vence em ${day}.`
}

/** No começo do aviso, no dia e, depois de vencida, uma vez por semana. */
function shouldNotify(daysLeft: number, cycle: Cycle) {
	if (daysLeft < 0) return daysLeft % 7 === 0
	return daysLeft === 0 || daysLeft === WARNING_DAYS[cycle]
}

/** Devolve null nos dias em que nenhuma cobrança atingiu um marco. */
export function buildSubscriptionEmail(
	charges: (Charge & Dated)[],
	today: string,
) {
	const active = charges.filter((charge) => charge.active)
	const notify = active.some((charge) =>
		shouldNotify(daysUntil(charge.nextDueOn, today), charge.cycle),
	)
	if (!notify) return null

	const pending = active.filter(
		(charge) => subscriptionStatus(charge, today) !== 'em dia',
	)
	return {
		subject: `Cobranças para receber: ${pending.length}`,
		text: [
			...pending.map(
				(charge) =>
					`${charge.clientName} · ${charge.service} · ${formatCurrency(charge.amountCents / 100)}: ${describeDaysLeft(daysUntil(charge.nextDueOn, today))} (${formatDay(charge.nextDueOn)})`,
			),
			'',
			'Nada foi enviado aos clientes. Cobre e marque como recebido na aba Mensalidades do painel.',
		].join('\n'),
	}
}

export interface QuoteForSubscriptions {
	items: { name: string; monthlyFee: number; monthlyDuration: number }[]
	bonuses: {
		name: string
		freeMonths: number
		renewalFee: number
		renewalCycle: string
	}[]
}

/** O que o orçamento promete cobrar depois, contando a partir de `start`. */
export function suggestFromQuote(quote: QuoteForSubscriptions, start: string) {
	const day = Number(start.slice(8))
	const after = (months: number) => shiftDueDate(start, 'mensal', day, months)

	const monthly = quote.items
		.filter((item) => item.monthlyFee > 0)
		.map((item) => ({
			service: item.name,
			amountCents: Math.round(item.monthlyFee * 100),
			cycle: 'mensal' as Cycle,
			nextDueOn: after(1),
			endsOn: after(item.monthlyDuration) as string | null,
		}))
	const renewals = quote.bonuses
		.filter((bonus) => bonus.renewalFee > 0)
		.map((bonus) => ({
			service: bonus.name,
			amountCents: Math.round(bonus.renewalFee * 100),
			cycle: (bonus.renewalCycle === 'mensal' ? 'mensal' : 'anual') as Cycle,
			nextDueOn: after(bonus.freeMonths),
			endsOn: null as string | null,
		}))

	return [...monthly, ...renewals]
}
