import { todayInSaoPaulo } from '@/lib/domains'
import { requirePermission } from '@/lib/permissions'
import { FinanceManager } from './_components/finance-manager'
import { getFinanceItems } from './_data-access/get-finance-items'

export const dynamic = 'force-dynamic'

export default async function FinancePage({
	searchParams,
}: {
	searchParams: Promise<{ mes?: string | string[] }>
}) {
	await requirePermission('billing:read')
	const [{ mes }, items] = await Promise.all([searchParams, getFinanceItems()])

	const today = todayInSaoPaulo()
	const month =
		typeof mes === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes)
			? mes
			: today.slice(0, 7)

	return <FinanceManager items={items} month={month} today={today} />
}
