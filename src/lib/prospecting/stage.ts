import type { LeadStatus, Temperature } from './types'

/** Cores por estágio do funil (fundo suave + texto + ponto), claras e escuras. */
export const STAGE_STYLE: Record<
	LeadStatus,
	{ chip: string; dot: string; bar: string }
> = {
	novo: {
		chip: 'bg-slate-500/12 text-slate-700 dark:text-slate-300',
		dot: 'bg-slate-400',
		bar: 'bg-slate-400',
	},
	enviado: {
		chip: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
		dot: 'bg-sky-500',
		bar: 'bg-sky-500',
	},
	sem_resposta: {
		chip: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
		dot: 'bg-amber-500',
		bar: 'bg-amber-500',
	},
	respondendo: {
		chip: 'bg-violet-500/12 text-violet-700 dark:text-violet-300',
		dot: 'bg-violet-500',
		bar: 'bg-violet-500',
	},
	fechou: {
		chip: 'bg-emerald-500/14 text-emerald-700 dark:text-emerald-300',
		dot: 'bg-emerald-500',
		bar: 'bg-emerald-500',
	},
	perdido: {
		chip: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
		dot: 'bg-rose-400',
		bar: 'bg-rose-400',
	},
	descartado: {
		chip: 'bg-zinc-500/12 text-zinc-600 dark:text-zinc-400',
		dot: 'bg-zinc-400',
		bar: 'bg-zinc-400',
	},
}

export const TEMP_STYLE: Record<
	Temperature,
	{ chip: string; bar: string; label: string }
> = {
	quente: {
		chip: 'bg-red-500/12 text-red-700 dark:text-red-300',
		bar: 'bg-red-500',
		label: 'Quente',
	},
	morno: {
		chip: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
		bar: 'bg-amber-500',
		label: 'Morno',
	},
	frio: {
		chip: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
		bar: 'bg-sky-500',
		label: 'Frio',
	},
}
