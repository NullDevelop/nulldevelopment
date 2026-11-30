import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { evolutionConfigured } from '@/lib/prospecting/config'
import { evolutionClient as client } from '@/lib/prospecting/evolution-instance'

export const dynamic = 'force-dynamic'

export async function GET() {
	const session = await auth.api.getSession({ headers: await headers() })
	if (!session) {
		return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
	}

	if (!evolutionConfigured) {
		return NextResponse.json({
			configured: false,
			instance: client.instance,
			state: 'unknown',
			qr: null,
			instanceMissing: false,
		})
	}

	try {
		const status = await client.status()
		return NextResponse.json({
			configured: true,
			instance: client.instance,
			...status,
		})
	} catch (error) {
		return NextResponse.json(
			{
				configured: true,
				instance: client.instance,
				state: 'unknown',
				qr: client.qr(),
				instanceMissing: false,
				error:
					error instanceof Error
						? error.message
						: 'Não foi possível consultar a Evolution API.',
			},
			{ status: 502 },
		)
	}
}
