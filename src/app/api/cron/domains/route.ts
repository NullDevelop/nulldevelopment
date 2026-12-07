import { getDomains } from '@/app/(auth)/dashboard/domains/_data-access/get-domains'
import { getSubscriptions } from '@/app/(auth)/dashboard/subscriptions/_data-access/get-subscriptions'
import { buildAlertEmail, todayInSaoPaulo } from '@/lib/domains'
import { sendCompanyEmail } from '@/lib/email'
import { buildSubscriptionEmail } from '@/lib/subscriptions'

export const dynamic = 'force-dynamic'

/**
 * Avisos diários (domínios e mensalidades), só para a empresa.
 * Chamada pelo Cron da Vercel (ver vercel.json).
 */
export async function GET(request: Request) {
	const secret = process.env.CRON_SECRET
	if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
		return Response.json({ error: 'Unauthorized' }, { status: 401 })
	}

	const [domains, subscriptions] = await Promise.all([
		getDomains(),
		getSubscriptions(),
	])
	const emails = [
		buildAlertEmail(domains),
		buildSubscriptionEmail(subscriptions, todayInSaoPaulo()),
	].filter((email) => email !== null)

	for (const email of emails) await sendCompanyEmail(email)

	return Response.json({ sent: emails.length })
}
