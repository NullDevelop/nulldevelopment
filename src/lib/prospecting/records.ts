import type {
	LeadEvent,
	LeadMessage,
	Lead as LeadRow,
} from '@/generated/prisma/client'
import type {
	AboutGroup,
	ChatMessage,
	DiscardReason,
	LeadRecord,
	LeadStatus,
	Place,
	Review,
} from './types'

export type LeadWithHistory = LeadRow & { events: LeadEvent[] }

function jsonObject<T>(value: unknown, fallback: T): T {
	return value && typeof value === 'object' && !Array.isArray(value)
		? (value as T)
		: fallback
}

function jsonArray<T>(value: unknown): T[] {
	return Array.isArray(value) ? (value as T[]) : []
}

/** Chave estável do lead: `place_id` do Google ou título + endereço. */
export function leadKeyOf(
	place: Pick<Place, 'placeId' | 'title' | 'address'>,
): string {
	return place.placeId || `${place.title}|${place.address}`
}

export function toPlace(lead: LeadRow): Place {
	return {
		id: lead.id,
		city: lead.city,
		state: lead.state,
		title: lead.title,
		category: lead.category,
		address: lead.address,
		street: lead.street,
		postal: lead.postal,
		phone: lead.phone,
		website: lead.website,
		thumb: lead.thumb,
		link: lead.link,
		rating: lead.rating,
		count: lead.reviewCount,
		dist: jsonObject<Record<string, number>>(lead.dist, {
			'1': 0,
			'2': 0,
			'3': 0,
			'4': 0,
			'5': 0,
		}),
		lat: lead.lat,
		lng: lead.lng,
		hours: jsonObject<Record<string, string[]>>(lead.hours, {}),
		plusCode: lead.plusCode,
		status: lead.statusRaw,
		owner: lead.owner,
		about: jsonArray<AboutGroup>(lead.about),
		menu: lead.menu,
		order: lead.orderLink,
		placeId: lead.placeId ?? '',
		cid: lead.cid,
		tz: lead.tz,
		reviews: jsonArray<Review>(lead.reviews),
	}
}

function iso(value: Date | null): string | null {
	return value ? value.toISOString() : null
}

export function toRecord(lead: LeadWithHistory | LeadRow): LeadRecord {
	const events = 'events' in lead ? lead.events : []
	return {
		key: lead.key,
		placeId: lead.placeId ?? '',
		title: lead.title,
		phone: lead.phone,
		status: lead.status as LeadStatus,
		reason: (lead.reason as DiscardReason | null) ?? null,
		note: lead.note,
		lastReply: lead.lastReply,
		lastReplyAt: iso(lead.lastReplyAt),
		sentAt: iso(lead.sentAt),
		lastContactAt: iso(lead.lastContactAt),
		followUps: lead.followUps,
		offer: lead.offer,
		createdAt: lead.createdAt.toISOString(),
		updatedAt: lead.updatedAt.toISOString(),
		history: [...events]
			.sort((a, b) => a.at.getTime() - b.at.getTime())
			.map((event) => ({
				at: event.at.toISOString(),
				status: event.status as LeadStatus,
				reason: (event.reason as DiscardReason | null) ?? null,
				via: event.via,
			})),
	}
}

export function toChatMessage(
	message: LeadMessage,
	lead?: { title: string; phone: string } | null,
): ChatMessage {
	return {
		id: message.id,
		key: message.key,
		placeId: message.leadId ?? message.key,
		title: lead?.title ?? '',
		phone: lead?.phone ?? '',
		direction: message.direction === 'out' ? 'out' : 'in',
		text: message.text,
		at: message.at.toISOString(),
		messageId: message.messageId,
	}
}
