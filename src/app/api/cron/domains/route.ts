import { getDomains } from '@/app/(auth)/dashboard/domains/_data-access/get-domains'
import { buildAlertEmail } from '@/lib/domains'
import { sendCompanyEmail } from '@/lib/email'

export const dynamic = 'force-dynamic'

/** Chamada uma vez por dia pelo Cron da Vercel (ver vercel.json). */
export async function GET(request: Request) {
	const secret = process.env.CRON_SECRET
	if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
		return Response.json({ error: 'Unauthorized' }, { status: 401 })
	}

	const email = buildAlertEmail(await getDomains())
	if (email) await sendCompanyEmail(email)

	return Response.json({ sent: Boolean(email) })
}
