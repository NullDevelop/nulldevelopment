import { prisma } from '@/lib/prisma'
import { fitOf } from '@/lib/prospecting/fit'
import { buildMetrics, type Metrics } from '@/lib/prospecting/metrics'
import { matchSystem, normalizeOffer } from '@/lib/prospecting/offer'
import {
	buildPipeline,
	contactedAt,
	daysSince,
	responseRate,
	type StageCounts,
	stageLabel,
	stageOf,
} from '@/lib/prospecting/pipeline'
import { toPlace, toRecord } from '@/lib/prospecting/records'
import { buildToday } from '@/lib/prospecting/today'
import type {
	AboutGroup,
	DiscardReason,
	FitResult,
	LeadStatus,
	Place,
	Review,
} from '@/lib/prospecting/types'

export interface LeadHistoryEntry {
	at: string
	status: LeadStatus
	reason: DiscardReason | null
	via: string | null
}

export interface LeadView {
	id: string
	key: string
	title: string
	category: string
	address: string
	city: string
	state: string
	phone: string
	website: string
	link: string
	rating: number
	reviewCount: number
	lat: number | null
	lng: number | null
	hours: Record<string, string[]>
	about: AboutGroup[]
	reviews: Review[]
	menu: string
	orderLink: string
	plusCode: string
	status: LeadStatus
	reason: DiscardReason | null
	note: string
	lastReply: string | null
	lastReplyAt: string | null
	sentAt: string | null
	lastContactAt: string | null
	followUps: number
	offer: string | null
	clientId: string | null
	importBatchId: string | null
	createdAt: string
	updatedAt: string
	// Derivados
	stage: LeadStatus
	stageLabel: string
	days: number | null
	fit: FitResult
	history: LeadHistoryEntry[]
}

export interface ImportBatchView {
	id: string
	filename: string
	total: number
	created: number
	updated: number
	skipped: number
	createdAt: string
}

export interface LeadsPageData {
	leads: LeadView[]
	counts: StageCounts
	responseRate: number | null
	batches: ImportBatchView[]
}

async function fetchLeads() {
	return prisma.lead.findMany({
		include: { events: { orderBy: { at: 'asc' } } },
		orderBy: { createdAt: 'desc' },
	})
}

type FetchedLead = Awaited<ReturnType<typeof fetchLeads>>[number]

function toView(lead: FetchedLead, now: Date): LeadView {
	const place = toPlace(lead)
	const record = toRecord(lead)
	const stage = stageOf(record, now)
	return {
		id: lead.id,
		key: lead.key,
		title: lead.title,
		category: lead.category,
		address: lead.address,
		city: lead.city,
		state: lead.state,
		phone: lead.phone,
		website: lead.website,
		link: lead.link,
		rating: lead.rating,
		reviewCount: lead.reviewCount,
		lat: lead.lat,
		lng: lead.lng,
		hours: place.hours,
		about: place.about,
		reviews: place.reviews,
		menu: place.menu,
		orderLink: place.order,
		plusCode: place.plusCode,
		status: record.status,
		reason: record.reason,
		note: record.note,
		lastReply: record.lastReply,
		lastReplyAt: record.lastReplyAt,
		sentAt: record.sentAt,
		lastContactAt: record.lastContactAt ?? null,
		followUps: lead.followUps,
		offer: lead.offer,
		clientId: lead.clientId,
		importBatchId: lead.importBatchId,
		createdAt: record.createdAt,
		updatedAt: record.updatedAt,
		stage,
		stageLabel: stageLabel(record, now),
		days: daysSince(contactedAt(record), now),
		fit: fitOf(place),
		history: record.history,
	}
}

export async function getLeadsPageData(): Promise<LeadsPageData> {
	const now = new Date()
	const [leads, batchRows] = await Promise.all([
		fetchLeads(),
		prisma.importBatch.findMany({ orderBy: { createdAt: 'desc' }, take: 12 }),
	])

	const views = leads.map((lead) => toView(lead, now))
	const counts = buildPipeline(
		leads.map((lead) => toRecord(lead)),
		leads.length,
		now,
	)

	return {
		leads: views,
		counts,
		responseRate: responseRate(counts),
		batches: batchRows.map((batch) => ({
			id: batch.id,
			filename: batch.filename,
			total: batch.total,
			created: batch.created,
			updated: batch.updated,
			skipped: batch.skipped,
			createdAt: batch.createdAt.toISOString(),
		})),
	}
}

export interface TodayView {
	id: string
	title: string
	category: string
	city: string
	address: string
	phone: string
	website: string
	rating: number
	score: number
	temperature: FitResult['temperature']
	reasons: string[]
	days: number
	attempt: number
	final: boolean
	mobile: boolean
}

export interface TodayData {
	followUps: TodayView[]
	fresh: TodayView[]
}

export async function getTodayData(): Promise<TodayData> {
	const now = new Date()
	const [leads, placesCount] = await Promise.all([
		fetchLeads(),
		prisma.lead.count(),
	])
	void placesCount

	const places: Place[] = leads.map(toPlace)
	const records = leads.map(toRecord)
	const idByKey = new Map(leads.map((lead) => [lead.key, lead.id]))
	const idByTitle = new Map(leads.map((lead) => [lead.title, lead.id]))
	const plan = buildToday(places, records, now, 15)

	const base = (
		place: Place,
		extra: { days: number; attempt: number; final: boolean; mobile: boolean },
	): TodayView => {
		const fit = fitOf(place)
		return {
			id: idByKey.get(place.placeId) ?? idByTitle.get(place.title) ?? '',
			title: place.title,
			category: place.category,
			city: place.city,
			address: place.address,
			phone: place.phone,
			website: place.website,
			rating: place.rating,
			score: fit.score,
			temperature: fit.temperature,
			reasons: fit.reasons,
			...extra,
		}
	}

	return {
		followUps: plan.followUps.map((item) =>
			base(item.place, {
				days: item.days,
				attempt: item.attempt,
				final: item.final,
				mobile: false,
			}),
		),
		fresh: plan.fresh.map((item) =>
			base(item.place, {
				days: 0,
				attempt: 0,
				final: false,
				mobile: item.mobile,
			}),
		),
	}
}

export async function getMetricsData(): Promise<Metrics> {
	const [leads, messageRows] = await Promise.all([
		fetchLeads(),
		prisma.leadMessage.findMany({ orderBy: { at: 'asc' } }),
	])

	const places = leads.map(toPlace)
	const offerOf = (place: Place | null) => {
		if (!place) return 'leadpage' as const
		return normalizeOffer(matchSystem(place) ? 'autosystem' : 'leadpage')
	}

	return buildMetrics(
		places,
		leads.map(toRecord),
		messageRows.map((message) => ({
			id: message.id,
			key: message.key,
			placeId: message.leadId ?? message.key,
			title: '',
			phone: '',
			direction: message.direction === 'out' ? 'out' : 'in',
			text: message.text,
			at: message.at.toISOString(),
			messageId: message.messageId,
		})),
		offerOf,
	)
}

export interface ConversationMessage {
	id: string
	direction: 'in' | 'out'
	text: string
	at: string
}

export interface ConversationThread {
	key: string
	leadId: string | null
	title: string
	phone: string
	city: string
	lastText: string
	lastAt: string
	messages: ConversationMessage[]
}

export async function getConversationsData(): Promise<ConversationThread[]> {
	const messages = await prisma.leadMessage.findMany({
		orderBy: { at: 'asc' },
		include: { lead: true },
	})

	const threads = new Map<string, ConversationThread>()
	for (const message of messages) {
		let thread = threads.get(message.key)
		if (!thread) {
			thread = {
				key: message.key,
				leadId: message.lead?.id ?? message.leadId ?? null,
				title: message.lead?.title ?? message.key,
				phone: message.lead?.phone ?? '',
				city: message.lead?.city ?? '',
				lastText: '',
				lastAt: '',
				messages: [],
			}
			threads.set(message.key, thread)
		}
		thread.messages.push({
			id: message.id,
			direction: message.direction === 'out' ? 'out' : 'in',
			text: message.text,
			at: message.at.toISOString(),
		})
		thread.lastText = message.text
		thread.lastAt = message.at.toISOString()
	}

	return [...threads.values()].sort((a, b) => b.lastAt.localeCompare(a.lastAt))
}
