import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { evolutionClient as client } from '@/lib/prospecting/evolution-instance'

export const dynamic = 'force-dynamic'

export async function POST() {
	const session = await auth.api.getSession({ headers: await headers() })
	if (!session) {
		return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
	}

	if (!client.configured) {
		return NextResponse.json(
			{
				error:
					'WhatsApp não configurado. Defina EVOLUTION_URL e EVOLUTION_APIKEY no .env.',
			},
			{ status: 400 },
		)
	}

	try {
		await client.logout()
		return NextResponse.json({ ok: true })
	} catch (error) {
		return NextResponse.json(
			{
				error:
					error instanceof Error
						? error.message
						: 'Não foi possível desconectar o WhatsApp.',
			},
			{ status: 502 },
		)
	}
}
