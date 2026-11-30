import type { OfferChoice } from './offer'

/**
 * Verificações objetivas da mensagem gerada. O prompt pede; este código confere.
 * Cada item devolvido vira instrução de correção na segunda tentativa.
 */

export interface QualityOptions {
	offer: OfferChoice
	maxChars: number
	/** Mensagens enviadas recentemente, para não repetir o mesmo molde. */
	recent?: string[]
	/** Follow-up: mais curto, sem exigir várias linhas. */
	short?: boolean
}

/** Assuntos que só fazem sentido na outra oferta: misturar é o erro mais grave. */
const SISTEMA =
	/\b(sistema|software|erp|pdv|crm|autosystem|ordens? de servi[cç]o|gest[aã]o|estoque|financeiro)\b/i
const SITE = /\b(site|landing|leadpage|lead page|p[aá]gina)\b/i

const NOTA =
	/estrela|avalia[cç][aã]o|avalia[cç][oõ]es|\bnota\b|elogi|\b\d[.,]\d\s*(no|do)\s*google/i
const ENCHIMENTO =
	/tudo (no|pelo|em) (pc|computador)|solu[cç][aã]o completa|potencialize|revolucione|n[aã]o perca|dispon[ií]vel 24|ao seu alcance/i
const AFIRMA_OPERACAO =
	/sem controle|no papel|desorganiz|bagun[cç]|perdendo (clientes|dinheiro)/i
const CONECTIVO =
	/\b(al[eé]m disso|portanto|dessa forma|vale ressaltar|por fim|prezado)\b/i
/** Jargão de marketing e promessa vazia: o dono de uma barbearia não fala assim e desconfia de quem fala. */
const JARGAO =
	/landing|\bseo\b|convers[aã]o|captar|\bleads?\b|funil|aumentar? (as |suas )?vendas|(aparec\w+|fic\w+|apareç\w+) bem no google|bem posicionad/i
/** Citar o horário de funcionamento parece vigilância e não leva a nenhuma conversa. */
const VIGILANCIA =
	/fecha(m)? (às|as) \d|n[aã]o (abre|atende)(m)? (aos? )?domingo|vi que (voc[eê]s? |a \S+ )?(fecha|abre)/i
/** Expressões que denunciam texto de IA ou de empresa grande; ninguém fala assim no WhatsApp. */
const ESTILO_IA =
	/\b(ser[aá] que|voc[eê] acha que|gostaria de saber|estabelecimentos?|facilitaria|otimiz\w+|potencializ\w+|sku)\b/i
/** Texto entre aspas costuma ser o nome ou o título do Google copiado; ninguém escreve assim. */
const ASPAS = /"[^"]{2,}"|“[^”]{2,}”/
const GIRIA = /\bgalera\b|\bmano\b|\bbrother\b|\bparceiro\b/i
/** Pedir licença para falar de novo não é um pedido: a mensagem tem que terminar numa ação concreta. */
const FECHO_FROUXO =
	/posso voltar a (falar|conversar)|mais (pra|para) frente|se n[aã]o for o momento|quem cuida (da|do|de) (divulga|marketing|site|redes)/i

function words(text: string): string[] {
	return text
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9\s]/g, ' ')
		.split(/\s+/)
		.filter(Boolean)
}

function trigrams(text: string): Set<string> {
	const list = words(text)
	const out = new Set<string>()
	for (let i = 0; i + 2 < list.length; i++) {
		out.add(`${list[i]} ${list[i + 1]} ${list[i + 2]}`)
	}
	return out
}

/** Semelhança de 0 a 1 entre dois textos (Jaccard de trigramas de palavras). */
export function similarity(a: string, b: string): number {
	const left = trigrams(a)
	const right = trigrams(b)
	if (!left.size || !right.size) return 0
	let shared = 0
	for (const item of left) if (right.has(item)) shared++
	return shared / (left.size + right.size - shared)
}

/** Mensagens sobre negócios diferentes ficam em torno de 0,05 a 0,15; clones do mesmo molde passam de 0,22. */
export const MAX_SIMILARITY = 0.22

export function checkMessage(
	message: string,
	options: QualityOptions,
): string[] {
	const problems: string[] = []
	const text = message.trim()

	if (text.length < (options.short ? 30 : 80)) {
		problems.push('Está curta demais; escreva de 2 a 4 parágrafos curtos.')
	}
	if (text.length > options.maxChars * 1.15) {
		problems.push(
			`Passou do limite de ${options.maxChars} caracteres; corte o que não é essencial.`,
		)
	}

	if (options.offer === 'leadpage' && SISTEMA.test(text)) {
		problems.push(
			'Falou de sistema, gestão ou estoque. Esta mensagem oferece SÓ site/página; tire qualquer menção a sistema.',
		)
	}
	if (options.offer !== 'leadpage' && SITE.test(text)) {
		problems.push(
			'Falou de site ou página. Esta mensagem oferece SÓ o sistema de gestão; tire qualquer menção a site.',
		)
	}

	if (NOTA.test(text))
		problems.push('Citou nota, estrelas ou avaliações; não use isso.')
	if (AFIRMA_OPERACAO.test(text)) {
		problems.push(
			'Afirmou como o negócio funciona por dentro; faça só perguntas.',
		)
	}
	if (ENCHIMENTO.test(text)) {
		problems.push(
			'Tem frase de enchimento de propaganda; troque por algo concreto.',
		)
	}
	if (CONECTIVO.test(text)) {
		problems.push(
			'Tem conectivo de redação formal; escreva como se fala no WhatsApp.',
		)
	}
	if (JARGAO.test(text)) {
		problems.push(
			'Tem jargão ou promessa de marketing ("landing page", "aparece bem no Google"); diga só "página" ou "site".',
		)
	}
	if (VIGILANCIA.test(text)) {
		problems.push(
			'Citou horário de funcionamento; isso parece vigilância, tire.',
		)
	}
	if (ESTILO_IA.test(text)) {
		problems.push(
			'Tem expressão de texto de IA ("será que", "você acha que", "estabelecimento"); fale como no dia a dia.',
		)
	}
	if (ASPAS.test(text)) {
		problems.push(
			'Tem trecho entre aspas; fale do jeito natural, sem copiar o que aparece no Google.',
		)
	}
	if (GIRIA.test(text)) {
		problems.push(
			'Tem gíria forçada ("galera", "mano"); escreva natural, sem forçar.',
		)
	}
	if (!options.short && FECHO_FROUXO.test(text)) {
		problems.push(
			'O fecho é fraco (pede licença para falar de novo); termine com o pedido concreto do CONVITE.',
		)
	}
	if (/https?:\/\/\S+\s*$/i.test(text) || /confira:?\s*$/i.test(text)) {
		problems.push(
			'Terminou num link; termine com uma pergunta fácil de responder.',
		)
	}
	const perguntas = (text.replace(/tudo bem\?/gi, '').match(/\?/g) ?? []).length
	if (perguntas > 2) problems.push('Tem perguntas demais; no máximo duas.')

	const linhas = text.split(/\n+/).filter((line) => line.trim()).length
	if (!options.short && linhas < 2) {
		problems.push(
			'Separe em 2 a 4 linhas ou parágrafos curtos, como no WhatsApp.',
		)
	}

	for (const previous of options.recent ?? []) {
		if (similarity(text, previous) > MAX_SIMILARITY) {
			problems.push(
				'Está parecida demais com uma mensagem recente; mude a abertura, as palavras e o fecho.',
			)
			break
		}
	}

	return problems
}
