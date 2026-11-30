import { headers } from 'next/headers'
import { type NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { importPlacesCsv } from '@/lib/prospecting/import'

// CSVs do scraper costumam ter alguns MB; o limite do corpo é 20 MB no runtime Node.
export const maxDuration = 60

export async function POST(request: NextRequest) {
	const session = await auth.api.getSession({ headers: await headers() })
	if (!session) {
		return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
	}

	try {
		const formData = await request.formData()
		const file = formData.get('file')

		if (!file || typeof file === 'string') {
			return NextResponse.json(
				{ error: 'Envie um arquivo CSV.' },
				{ status: 400 },
			)
		}

		if (!/\.csv$/i.test(file.name) && file.type !== 'text/csv') {
			return NextResponse.json(
				{ error: 'O arquivo precisa ser um CSV exportado do scraper.' },
				{ status: 400 },
			)
		}

		const text = await file.text()
		if (!text.trim()) {
			return NextResponse.json(
				{ error: 'O arquivo está vazio.' },
				{ status: 400 },
			)
		}

		const result = await importPlacesCsv(file.name, text)
		return NextResponse.json(result)
	} catch (error) {
		console.error('Erro na importação de leads:', error)
		return NextResponse.json(
			{
				error: 'Não foi possível importar o CSV. Confira o formato do arquivo.',
			},
			{ status: 500 },
		)
	}
}
