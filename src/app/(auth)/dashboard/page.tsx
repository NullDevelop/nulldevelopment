import { todayInSaoPaulo } from '@/lib/domains'
import { requirePermission } from '@/lib/permissions'
import { DomainsAlert } from './_components/domains-alert'
import { Overview } from './_components/overview'
import { SubscriptionsAlert } from './_components/subscriptions-alert'
import { getOverview } from './_data-access/get-overview'
import { getDomains } from './domains/_data-access/get-domains'
import { getSubscriptions } from './subscriptions/_data-access/get-subscriptions'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
	await requirePermission('billing:read')
	const [overview, domains, subscriptions] = await Promise.all([
		getOverview(),
		getDomains(),
		getSubscriptions(),
	])

	return (
		<div className="flex flex-col gap-6">
			<DomainsAlert domains={domains} />
			<SubscriptionsAlert
				subscriptions={subscriptions}
				today={todayInSaoPaulo()}
			/>
			<Overview data={overview} />
		</div>
	)
}
