import { todayInSaoPaulo } from '@/lib/domains'
import { requirePermission } from '@/lib/permissions'
import { SubscriptionsManager } from './_components/subscriptions-manager'
import {
	getSubscriptionOptions,
	getSubscriptions,
} from './_data-access/get-subscriptions'

export const dynamic = 'force-dynamic'

export default async function SubscriptionsPage() {
	await requirePermission('billing:read')
	const [subscriptions, options] = await Promise.all([
		getSubscriptions(),
		getSubscriptionOptions(),
	])

	return (
		<SubscriptionsManager
			subscriptions={subscriptions}
			today={todayInSaoPaulo()}
			{...options}
		/>
	)
}
