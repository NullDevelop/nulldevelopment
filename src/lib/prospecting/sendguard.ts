export interface GuardOptions {
	/** Máximo de primeiros contatos/follow-ups por dia. 0 desliga o limite. */
	dailyLimit: number
	minGapSec: number
	maxGapSec: number
	startHour: number
	endHour: number
	/** 0 = domingo … 6 = sábado. */
	workDays: number[]
	timeZone: string
}

export type GuardBlock = 'daily_limit' | 'cooldown' | 'outside_hours'

export type GuardResult =
	| { ok: true }
	| { ok: false; code: GuardBlock; message: string; retryAfterSec: number }

export interface SendUsage {
	today: number
	week: number
}

export interface SendGuard {
	/** Quantos envios frios já foram feitos hoje e nesta semana (segunda a domingo, no fuso configurado). */
	usage(sentAt: string[]): SendUsage
	/** `sentAt`: horários (ISO) dos envios frios já feitos. */
	check(sentAt: string[]): GuardResult
	/** Sorteia o intervalo mínimo até o próximo envio e o guarda. */
	registerSend(): void
}

const WEEKDAYS: Record<string, number> = {
	Sun: 0,
	Mon: 1,
	Tue: 2,
	Wed: 3,
	Thu: 4,
	Fri: 5,
	Sat: 6,
}

interface LocalParts {
	ymd: string
	hour: number
	weekday: number
}

export function localParts(date: Date, timeZone: string): LocalParts {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		hourCycle: 'h23',
		weekday: 'short',
	}).formatToParts(date)
	const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
	return {
		ymd: `${get('year')}-${get('month')}-${get('day')}`,
		hour: Number(get('hour')),
		weekday: WEEKDAYS[get('weekday')] ?? 0,
	}
}

/** Segunda-feira (YYYY-MM-DD) da semana de uma data local `ymd` cujo dia da semana é `weekday`. */
export function mondayOf(ymd: string, weekday: number): string {
	const [y, m, d] = ymd.split('-').map(Number)
	const back = (weekday + 6) % 7
	return new Date(Date.UTC(y, m - 1, d - back)).toISOString().slice(0, 10)
}

function formatWait(sec: number): string {
	if (sec < 90) return `${sec}s`
	const min = Math.round(sec / 60)
	if (min < 90) return `${min} min`
	return `${Math.round(min / 60)} h`
}

export function createSendGuard(
	options: GuardOptions,
	now: () => Date = () => new Date(),
	random: () => number = Math.random,
): SendGuard {
	let nextAllowedAt = 0

	function secondsUntilOpen(date: Date): number {
		// Procura, minuto a minuto, o próximo instante dentro da janela (no máximo 8 dias).
		for (let minutes = 1; minutes <= 8 * 24 * 60; minutes++) {
			const probe = new Date(date.getTime() + minutes * 60_000)
			const local = localParts(probe, options.timeZone)
			if (
				options.workDays.includes(local.weekday) &&
				local.hour >= options.startHour &&
				local.hour < options.endHour
			) {
				return minutes * 60
			}
		}
		return 0
	}

	return {
		usage(sentAt) {
			const local = localParts(now(), options.timeZone)
			const monday = mondayOf(local.ymd, local.weekday)
			let today = 0
			let week = 0
			for (const at of sentAt) {
				const when = localParts(new Date(at), options.timeZone)
				if (when.ymd === local.ymd) today++
				if (when.ymd >= monday && when.ymd <= local.ymd) week++
			}
			return { today, week }
		},

		check(sentAt) {
			const current = now()
			const local = localParts(current, options.timeZone)

			if (
				!options.workDays.includes(local.weekday) ||
				local.hour < options.startHour ||
				local.hour >= options.endHour
			) {
				const wait = secondsUntilOpen(current)
				return {
					ok: false,
					code: 'outside_hours',
					message: `Fora do horário comercial (${options.startHour}h às ${options.endHour}h). Disponível de novo em ${formatWait(wait)}.`,
					retryAfterSec: wait,
				}
			}

			if (options.dailyLimit > 0) {
				const today = sentAt.filter(
					(at) => localParts(new Date(at), options.timeZone).ymd === local.ymd,
				).length
				if (today >= options.dailyLimit) {
					const tomorrow = new Date(
						current.getTime() + (24 - local.hour) * 3600_000,
					)
					const wait =
						Math.round((tomorrow.getTime() - current.getTime()) / 1000) +
						secondsUntilOpen(tomorrow)
					return {
						ok: false,
						code: 'daily_limit',
						message: `Limite de ${options.dailyLimit} envios por dia atingido. Volte amanhã: dar vazão aos poucos protege o número.`,
						retryAfterSec: wait,
					}
				}
			}

			const last = sentAt.reduce(
				(max, at) => Math.max(max, Date.parse(at) || 0),
				0,
			)
			const floor = last ? last + options.minGapSec * 1000 : 0
			const until = Math.max(nextAllowedAt, floor)
			if (until > current.getTime()) {
				const wait = Math.ceil((until - current.getTime()) / 1000)
				return {
					ok: false,
					code: 'cooldown',
					message: `Aguarde ${formatWait(wait)} antes do próximo envio. O intervalo entre mensagens evita que o WhatsApp veja o padrão de disparo.`,
					retryAfterSec: wait,
				}
			}

			return { ok: true }
		},

		registerSend() {
			const span = Math.max(0, options.maxGapSec - options.minGapSec)
			const gapSec = options.minGapSec + Math.floor(random() * (span + 1))
			nextAllowedAt = now().getTime() + gapSec * 1000
		},
	}
}
