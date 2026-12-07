import { requirePermission } from '@/lib/permissions'
import { DomainsAlert } from './_components/domains-alert'
import { Overview } from './_components/overview'
import { getOverview } from './_data-access/get-overview'
import { getDomains } from './domains/_data-access/get-domains'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
	await requirePermission('billing:read')
	const [overview, domains] = await Promise.all([getOverview(), getDomains()])

	return (
		<div className="flex flex-col gap-6">
			<DomainsAlert domains={domains} />
			<Overview data={overview} />
		</div>
	)
}
