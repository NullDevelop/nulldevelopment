import { requirePermission } from '@/lib/permissions'
import { ConversationsView } from '../_components/conversations-view'
import { LeadsNav } from '../_components/leads-nav'
import { getConversationsData } from '../_data-access/get-leads'

export const dynamic = 'force-dynamic'

export default async function ConversationsPage() {
	await requirePermission('billing:read')
	const threads = await getConversationsData()

	return (
		<div className="flex flex-col gap-4">
			<LeadsNav />
			<ConversationsView threads={threads} />
		</div>
	)
}
