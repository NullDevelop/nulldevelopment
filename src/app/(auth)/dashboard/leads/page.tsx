import { requirePermission } from '@/lib/permissions'
import { LeadsManager } from './_components/leads-manager'
import { getLeadsPageData } from './_data-access/get-leads'

export const dynamic = 'force-dynamic'

export default async function LeadsPage({
	searchParams,
}: {
	searchParams: Promise<{ lead?: string }>
}) {
	await requirePermission('billing:read')
	const [{ lead }, data] = await Promise.all([searchParams, getLeadsPageData()])

	return <LeadsManager data={data} initialLeadId={lead} />
}
