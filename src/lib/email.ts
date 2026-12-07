import { company } from '@/lib/company'

/** Envia pelo Resend um e-mail para o endereço da própria empresa. */
export async function sendCompanyEmail({
	subject,
	text,
	replyTo,
}: {
	subject: string
	text: string
	replyTo?: string
}) {
	const apiKey = process.env.RESEND_API_KEY
	if (!apiKey) {
		throw new Error('RESEND_API_KEY is not configured')
	}

	const response = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			from: `Null Development <${company.email}>`,
			to: [company.email],
			reply_to: replyTo,
			subject,
			text,
		}),
		cache: 'no-store',
	})

	if (!response.ok) {
		throw new Error(`Resend request failed with status ${response.status}`)
	}
}
