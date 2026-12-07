import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
	buildContractClauses,
	clauseSections,
	DEADLINE_PLACEHOLDER,
	ipClauses,
	standardClauses,
} from './contract-clauses'

const quote = {
	number: 'ORC-2026-0001',
	title: 'Loja',
	description: 'Resumo\nSite de catálogo.\n\nNão está incluído:\n- Checkout.',
	totalValue: 800,
	entryAmount: 0,
	installments: 1,
	items: [
		{
			name: 'Landing Page',
			description: 'Página única.',
			monthlyFee: 0,
			monthlyDuration: 12,
		},
	],
	bonuses: [
		{ name: 'Domínio', freeMonths: 12, renewalFee: 40, renewalCycle: 'anual' },
	],
}

// O Intl separa o R$ com um espaço não separável.
const clauses = (data = {}) => {
	const built = buildContractClauses({ ...quote, ...data })
	return JSON.parse(JSON.stringify(built).replace(/ /g, ' ')) as typeof built
}

test('o objeto cita o orçamento e traz escopo e itens', () => {
	const { objectClause } = clauses()
	assert.match(objectClause, /orçamento ORC-2026-0001/)
	assert.match(objectClause, /Não está incluído:\n- Checkout\./)
	assert.match(objectClause, /1\. Landing Page\nPágina única\./)
	assert.doesNotMatch(objectClause, /execução de Resumo/)
})

test('o prazo não usa a validade da proposta e pede preenchimento', () => {
	const { timelineClause } = clauses({ expirationDate: '2026-12-10' })
	assert.ok(timelineClause.includes(DEADLINE_PLACEHOLDER))
	assert.doesNotMatch(timelineClause, /2026/)
})

test('pagamento em parcela única', () => {
	const { paymentClause } = clauses()
	assert.match(paymentClause, /valor total de R\$ 800,00/)
	assert.match(paymentClause, /parcela única/)
})

test('pagamento com entrada e parcelas', () => {
	const { paymentClause, timelineClause } = clauses({
		entryAmount: 200,
		installments: 3,
	})
	assert.match(paymentClause, /Entrada de R\$ 200,00\./)
	assert.match(paymentClause, /Saldo de R\$ 600,00 em 3x de R\$ 200,00\./)
	assert.match(timelineClause, /pagamento da entrada/)
})

test('traz mensalidades com a duração', () => {
	const { paymentClause } = clauses({
		items: [{ name: 'Suporte', monthlyFee: 100, monthlyDuration: 6 }],
	})
	assert.match(paymentClause, /Suporte: R\$ 100,00 por mês, durante 6 meses/)
})

test('traz as gratuidades e o valor depois delas', () => {
	assert.match(
		clauses().paymentClause,
		/Domínio: Grátis por 12 meses, depois R\$ 40,00\/ano/,
	)
})

test('as duas opções de propriedade dizem coisas diferentes', () => {
	assert.match(ipClauses.transferencia, /passam em definitivo ao Contratante/)
	assert.match(ipClauses.licenca, /permanecem com o Contratado/)
	assert.match(ipClauses.licenca, /validade técnica/)
})

test('o orçamento não sobrescreve as cláusulas padrão', () => {
	assert.equal('ipClause' in clauses(), false)
})

test('toda cláusula padrão tem lugar no contrato', () => {
	const keys: string[] = clauseSections.map(([key]) => key)
	for (const key of Object.keys(standardClauses)) assert.ok(keys.includes(key))
})

test('o padrão entrega o código e mantém a gestão com o Contratado', () => {
	assert.equal(standardClauses.ipClause, ipClauses.gestao)
	assert.match(ipClauses.gestao, /passam em definitivo ao Contratante/)
	assert.match(ipClauses.gestao, /entregue ao Contratante/)
	assert.match(ipClauses.gestao, /manutenção, pelo domínio e pela hospedagem/)
	assert.match(ipClauses.gestao, /enquanto o Contratante desejar/)
})

test('o atraso tem multa, juros e suspensão com aviso', () => {
	assert.match(standardClauses.lateClause, /multa de 2%/)
	assert.match(standardClauses.lateClause, /juros de 1%/)
	assert.match(standardClauses.lateClause, /aviso escrito com 5/)
	assert.match(standardClauses.lateClause, /não apaga arquivos nem dados/)
})
