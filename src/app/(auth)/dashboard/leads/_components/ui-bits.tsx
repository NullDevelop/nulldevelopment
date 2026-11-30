import { STAGE_LABELS } from '@/lib/prospecting/pipeline'
import { STAGE_STYLE, TEMP_STYLE } from '@/lib/prospecting/stage'
import type { LeadStatus, Temperature } from '@/lib/prospecting/types'
import { cn } from '@/lib/utils'

export function StageChip({
	stage,
	label,
	className,
}: {
	stage: LeadStatus
	label?: string
	className?: string
}) {
	const style = STAGE_STYLE[stage]
	return (
		<span
			className={cn(
				'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium',
				style.chip,
				className,
			)}
		>
			<span className={cn('size-1.5 rounded-full', style.dot)} />
			{label ?? STAGE_LABELS[stage]}
		</span>
	)
}

export function FitBadge({
	score,
	temperature,
	title,
}: {
	score: number
	temperature: Temperature
	title?: string
}) {
	const style = TEMP_STYLE[temperature]
	return (
		<span
			title={title ?? style.label}
			className={cn(
				'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold',
				style.chip,
			)}
		>
			<b>{score}</b>
			<span className="text-[9px] uppercase tracking-wide opacity-70">fit</span>
		</span>
	)
}

export function formatDateTime(iso: string | null | undefined): string {
	if (!iso) return '—'
	const date = new Date(iso)
	if (Number.isNaN(date.getTime())) return '—'
	return new Intl.DateTimeFormat('pt-BR', {
		day: '2-digit',
		month: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
	}).format(date)
}

export function formatDate(iso: string | null | undefined): string {
	if (!iso) return '—'
	const date = new Date(iso)
	if (Number.isNaN(date.getTime())) return '—'
	return new Intl.DateTimeFormat('pt-BR').format(date)
}

export function waLink(phone: string): string {
	const digits = phone.replace(/\D/g, '')
	if (!digits) return '#'
	const withCountry =
		digits.length <= 11 && !digits.startsWith('55') ? `55${digits}` : digits
	return `https://wa.me/${withCountry}`
}

export function mapsLink(place: {
	link: string
	lat: number | null
	lng: number | null
	title: string
}): string {
	if (place.link) return place.link
	if (place.lat != null && place.lng != null) {
		return `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`
	}
	return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.title)}`
}
