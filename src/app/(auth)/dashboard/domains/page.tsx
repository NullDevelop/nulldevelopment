import { requirePermission } from '@/lib/permissions'
import { DomainsManager } from './_components/domains-manager'
import { getDomains } from './_data-access/get-domains'

export const dynamic = 'force-dynamic'

export default async function DomainsPage() {
	await requirePermission('billing:read')
	const domains = await getDomains()

	return <DomainsManager domains={domains} />
}
