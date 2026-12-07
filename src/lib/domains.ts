export type DomainStatus = 'congelado' | 'expirando' | 'publicado'

export const EXPIRING_DAYS = 30
export const PAYMENT_URL = 'https://registro.br/'

const NOTICE_DAYS = [EXPIRING_DAYS, 15, 7, 3, 1, 0]

export function daysUntil(expiresOn: string, today: string) {
	return (Date.parse(expiresOn) - Date.parse(today)) / 86_400_000
}

/** Datas no formato AAAA-MM-DD, para o fuso horário não mudar o dia. */
export function getDomainStatus(
	expiresOn: string,
	today: string,
): DomainStatus {
	const days = daysUntil(expiresOn, today)
	if (days < 0) return 'congelado'
	return days <= EXPIRING_DAYS ? 'expirando' : 'publicado'
}

export function todayInSaoPaulo(now = new Date()) {
	// O locale en-CA formata como AAAA-MM-DD.
	return new Intl.DateTimeFormat('en-CA', {
		timeZone: 'America/Sao_Paulo',
	}).format(now)
}

export function formatDay(day: string) {
	return day.split('-').reverse().join('/')
}

export function describeDaysLeft(days: number) {
	if (days === 0) return 'vence hoje'
	const count = Math.abs(days)
	const period = count === 1 ? '1 dia' : `${count} dias`
	return days > 0 ? `vence em ${period}` : `venceu há ${period}`
}

/** Marcos antes do vencimento e, depois de vencido, uma vez por semana. */
export function shouldNotify(daysLeft: number) {
	if (daysLeft < 0) return daysLeft % 7 === 0
	return NOTICE_DAYS.includes(daysLeft)
}

/** Devolve null nos dias em que nenhum domínio atingiu um marco. */
export function buildAlertEmail(
	domains: { name: string; expiresOn: string; daysLeft: number }[],
) {
	if (!domains.some((domain) => shouldNotify(domain.daysLeft))) return null

	const pending = domains.filter((domain) => domain.daysLeft <= EXPIRING_DAYS)
	return {
		subject: `Domínios para pagar: ${pending.length}`,
		text: [
			...pending.map(
				(domain) =>
					`${domain.name.toUpperCase()}: ${describeDaysLeft(domain.daysLeft)} (${formatDay(domain.expiresOn)})`,
			),
			'',
			`Pagar: ${PAYMENT_URL}`,
			'Depois de pagar, atualize a data na aba Domínios do painel.',
		].join('\n'),
	}
}
