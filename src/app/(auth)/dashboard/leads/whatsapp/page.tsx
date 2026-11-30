import { requirePermission } from '@/lib/permissions'
import { LeadsNav } from '../_components/leads-nav'
import { WhatsAppView } from '../_components/whatsapp-view'

export const dynamic = 'force-dynamic'

export default async function WhatsAppPage() {
	await requirePermission('billing:read')

	return (
		<div className="flex flex-col gap-4">
			<LeadsNav />
			<WhatsAppView />
		</div>
	)
}
