export type DomainStatus = 'congelado' | 'expirando' | 'publicado'

export const EXPIRING_DAYS = 30

/** Datas no formato AAAA-MM-DD, para o fuso horário não mudar o dia. */
export function getDomainStatus(
	expiresOn: string,
	today: string,
): DomainStatus {
	const days = (Date.parse(expiresOn) - Date.parse(today)) / 86_400_000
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
