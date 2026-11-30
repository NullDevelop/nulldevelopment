import { headers } from 'next/headers'
import { type NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { evolutionClient } from '@/lib/prospecting/evolution-instance'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
	const session = await auth.api.getSession({ headers: await headers() })
	if (!session) {
		return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
	}

	const client = evolutionClient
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
		let number: string | undefined
		try {
			const body = (await request.json()) as { number?: string }
			number = body?.number?.trim() || undefined
		} catch {
			number = undefined
		}

		const result = await client.connect(number)
		return NextResponse.json(result)
	} catch (error) {
		return NextResponse.json(
			{
				error:
					error instanceof Error
						? error.message
						: 'Não foi possível conectar o WhatsApp.',
			},
			{ status: 502 },
		)
	}
}
