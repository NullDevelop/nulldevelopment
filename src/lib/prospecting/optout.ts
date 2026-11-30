import type { DiscardReason } from './types'

function fold(text: string): string {
	return text
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/\s+/g, ' ')
		.trim()
}

const WRONG_NUMBER: RegExp[] = [
	/\bnumero errado\b/,
	/\bengano\b/,
	/\bquem (e|eh) (voce|vc)\b.*\bnao\b/,
]

const OPT_OUT: RegExp[] = [
	/\bpare\b/,
	/\bpara de (me )?(mandar|enviar|chamar)\b/,
	/\bnao (me )?(mande|envie|chame|perturbe|incomode)\b/,
	/\bnao (tenho|temos) interesse\b/,
	/\b(sem|nenhum) interesse\b/,
	/\bnao quero\b/,
	/\bnao precisa(mos)?\b/,
	/\b(me )?(tire|remova|retire|exclua|apague)\b.*\b(lista|contato|numero|cadastro)\b/,
	/\bremover? (meu|o) (numero|contato)\b/,
	/\bdescadastr/,
	/\bspam\b/,
	/\bnao (e|eh) (pra|para) (mim|nos)\b/,
]

/** Motivo de descarte quando a resposta é um pedido claro para parar (ou aviso de número errado); senão `null`. */
export function optOutReason(text: string): DiscardReason | null {
	const folded = fold(text)
	if (!folded) return null
	if (WRONG_NUMBER.some((p) => p.test(folded))) return 'numero_errado'
	if (OPT_OUT.some((p) => p.test(folded))) return 'fora_do_publico'
	return null
}
