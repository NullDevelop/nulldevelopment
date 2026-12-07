import {
	describeBonusRenewal,
	describePayment,
	formatCurrency,
} from './billing-format'

/** Marcador do que o orçamento não informa; o formulário não salva com ele. */
export const DEADLINE_PLACEHOLDER = '[PREENCHER PRAZO]'

interface QuoteForClauses {
	number: string
	title: string
	description?: string | null
	totalValue: number
	entryAmount: number
	installments: number
	items: {
		name: string
		description?: string | null
		monthlyFee: number
		monthlyDuration: number
	}[]
	bonuses: {
		name: string
		freeMonths: number
		renewalFee: number
		renewalCycle: string
	}[]
}

function objectClause(quote: QuoteForClauses) {
	const items = quote.items.map((item, index) =>
		[`${index + 1}. ${item.name}`, item.description?.trim()]
			.filter(Boolean)
			.join('\n'),
	)

	return [
		`O presente contrato tem por objeto a execução do projeto "${quote.title}", conforme o orçamento ${quote.number}, parte integrante deste instrumento.`,
		quote.description?.trim(),
		items.length > 0 && `Itens contratados:\n\n${items.join('\n\n')}`,
	]
		.filter(Boolean)
		.join('\n\n')
}

function paymentClause(quote: QuoteForClauses) {
	const payment = describePayment(
		quote.totalValue,
		quote.entryAmount,
		quote.installments,
	)
	const lines =
		payment.entry <= 0 && payment.installments === 1
			? ['Pagamento em parcela única.']
			: payment.lines

	const monthly = quote.items
		.filter((item) => item.monthlyFee > 0)
		.map(
			(item) =>
				`- ${item.name}: ${formatCurrency(item.monthlyFee)} por mês, durante ${item.monthlyDuration} meses`,
		)
	const bonuses = quote.bonuses.map(
		(bonus) => `- ${bonus.name}: ${describeBonusRenewal(bonus)}`,
	)

	return [
		`Pelos serviços, o Contratante pagará ao Contratado o valor total de ${formatCurrency(quote.totalValue)}.`,
		lines.join('\n'),
		monthly.length > 0 && `Mensalidades:\n${monthly.join('\n')}`,
		bonuses.length > 0 && `Gratuidades incluídas:\n${bonuses.join('\n')}`,
	]
		.filter(Boolean)
		.join('\n\n')
}

export function buildContractClauses(quote: QuoteForClauses) {
	const entry = quote.entryAmount > 0 ? ', o pagamento da entrada' : ''

	return {
		title: `Contrato - ${quote.title}`,
		objectClause: objectClause(quote),
		timelineClause: `Os serviços terão início após a assinatura deste contrato${entry} e o recebimento dos materiais de responsabilidade do Contratante, e serão concluídos em até ${DEADLINE_PLACEHOLDER} dias úteis.`,
		paymentClause: paymentClause(quote),
	}
}

/** Pela Lei 9.609/98 (art. 4º) o código é de quem contrata, salvo se o contrato disser o contrário. */
export const ipClauses = {
	gestao: [
		'Após a quitação integral, os direitos patrimoniais sobre o programa de computador desenvolvido especificamente para este projeto passam em definitivo ao Contratante, e o código-fonte é entregue ao Contratante, nos termos da Lei nº 9.609/1998. Bibliotecas e componentes de terceiros ou de código aberto seguem as próprias licenças. O Contratado pode citar o projeto em seu portfólio.',
		'O Contratado fica responsável pela manutenção, pelo domínio e pela hospedagem do projeto enquanto o Contratante desejar, nos valores previstos na cláusula de pagamento, observada a cláusula de rescisão. A manutenção compreende a correção de falhas e as atualizações necessárias para o projeto permanecer no ar; novas funcionalidades são orçadas à parte.',
		'O Contratante pode encerrar esses serviços a qualquer momento, sem multa, mediante aviso escrito com 15 (quinze) dias de antecedência. No encerramento, o Contratado transfere o domínio ao Contratante e entrega os arquivos e os dados do projeto.',
	].join('\n\n'),
	transferencia: [
		'Após a quitação integral, os direitos patrimoniais sobre o programa de computador desenvolvido especificamente para este projeto, incluindo o código-fonte, passam em definitivo ao Contratante, nos termos da Lei nº 9.609/1998.',
		'Bibliotecas e componentes de terceiros ou de código aberto seguem as próprias licenças. O Contratado pode citar o projeto em seu portfólio.',
	].join('\n\n'),
	licenca: [
		'Em estipulação contrária ao art. 4º da Lei nº 9.609/1998, os direitos sobre o programa e o código-fonte permanecem com o Contratado, que concede ao Contratante licença de uso não exclusiva, para o próprio negócio, enquanto cumpridas as obrigações deste contrato. O código-fonte e a hospedagem ficam sob responsabilidade do Contratado.',
		'Após a quitação integral, o Contratante pode solicitar por escrito a transferência do projeto, incluindo código-fonte, hospedagem e domínio, formalizada em termo próprio.',
		'O prazo de validade técnica da versão entregue é de 12 (doze) meses a contar da entrega, período em que o Contratado presta a assistência técnica prevista no art. 8º da Lei nº 9.609/1998.',
	].join('\n\n'),
}

/** Cláusulas que não dependem do orçamento; todo contrato novo já começa com elas. */
export const standardClauses = {
	ipClause: ipClauses.gestao,
	lateClause: [
		'O pagamento em atraso, inclusive de mensalidades e renovações, tem multa de 2% (dois por cento) sobre o valor vencido, juros de 1% (um por cento) ao mês, calculados por dia, e correção monetária pelo IPCA.',
		'Com atraso superior a 15 (quinze) dias, o Contratado pode suspender o desenvolvimento, a manutenção e a hospedagem, mediante aviso escrito com 5 (cinco) dias de antecedência (art. 476 do Código Civil). A suspensão não apaga arquivos nem dados, e os serviços voltam em até 2 (dois) dias úteis após o pagamento. O prazo de entrega é prorrogado pelo período do atraso.',
		'O atraso não regularizado também autoriza a rescisão, na forma da cláusula de rescisão, sem prejuízo da cobrança dos valores devidos.',
	].join('\n\n'),
	warrantyClause: [
		'O Contratado garante os serviços por 90 (noventa) dias contados da entrega, corrigindo sem custo os defeitos de funcionamento em relação ao escopo contratado (art. 26, II, do Código de Defesa do Consumidor). No defeito oculto, o prazo começa quando ele aparecer.',
		'A garantia não cobre novas funcionalidades, mudanças de escopo, mau uso, alterações feitas por terceiros nem falhas de serviços de terceiros fora do controle do Contratado.',
	].join('\n\n'),
	terminationClause: [
		'Qualquer das partes pode encerrar este contrato mediante aviso escrito com 15 (quinze) dias de antecedência (art. 473 do Código Civil). O descumprimento não corrigido em 10 (dez) dias após a notificação autoriza a rescisão imediata, com as perdas e danos cabíveis (art. 475 do Código Civil).',
		'Na rescisão, o Contratante paga os serviços executados até a data, em proporção ao valor total, e o Contratado devolve o que tiver recebido além disso.',
		'Se o Contratante for consumidor e a contratação ocorrer fora do estabelecimento do Contratado, pode desistir em 7 (sete) dias da assinatura, com devolução dos valores pagos (art. 49 do Código de Defesa do Consumidor).',
	].join('\n\n'),
	forumClause:
		'Fica eleito o Foro Regional de Campina Grande do Sul, da Comarca da Região Metropolitana de Curitiba/PR, para resolver as questões deste contrato, ressalvado o direito do Contratante, quando consumidor, de propor a ação no foro do seu domicílio.',
}

/** Ordem e títulos usados no formulário, no painel, na página do cliente e no PDF. */
export const clauseSections = [
	['objectClause', 'Objeto'],
	['timelineClause', 'Prazo'],
	['paymentClause', 'Pagamento'],
	['lateClause', 'Atraso no pagamento'],
	['ipClause', 'Propriedade intelectual'],
	['warrantyClause', 'Garantia'],
	['terminationClause', 'Rescisão'],
	['forumClause', 'Foro'],
] as const
