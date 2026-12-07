import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
	type FinanceItem,
	maskAmount,
	parseAmount,
	shiftMonth,
	summarize,
	summarizeYear,
} from './finance'

const item = (data: Partial<FinanceItem>): FinanceItem => ({
	id: 'x',
	kind: 'gasto',
	description: 'x',
	category: 'Outros',
	amountCents: 1000,
	account: null,
	date: '2026-10-10',
	monthly: false,
	endsOn: null,
	...data,
})

test('entende o valor digitado em reais', () => {
	assert.equal(parseAmount('550'), 55000)
	assert.equal(parseAmount('99,90'), 9990)
	assert.equal(parseAmount('99.90'), 9990)
	assert.equal(parseAmount('R$ 1.234,56'), 123456)
	assert.equal(parseAmount('1.234'), 123400)
})

test('recusa valor inválido, zero ou negativo', () => {
	for (const text of ['', 'abc', '0', '-5', '1,234']) {
		assert.equal(parseAmount(text), null, text)
	}
})

test('troca de mês atravessando o ano', () => {
	assert.equal(shiftMonth('2026-12', 1), '2027-01')
	assert.equal(shiftMonth('2027-01', -1), '2026-12')
})

test('lançamento avulso conta só no mês dele', () => {
	const items = [item({})]
	assert.equal(summarize(items, '2026-10').spent, 1000)
	assert.equal(summarize(items, '2026-11').spent, 0)
})

test('fixo conta do mês inicial até o final', () => {
	const items = [item({ monthly: true, endsOn: '2026-12' })]
	assert.equal(summarize(items, '2026-09').spent, 0)
	assert.equal(summarize(items, '2026-10').spent, 1000)
	assert.equal(summarize(items, '2026-12').spent, 1000)
	assert.equal(summarize(items, '2027-01').spent, 0)
})

test('fixo no dia 31 cai no último dia do mês curto', () => {
	const items = [item({ monthly: true, date: '2026-01-31' })]
	assert.equal(summarize(items, '2026-02').entries[0].day, '2026-02-28')
})

test('soma entradas, saídas, saldo e categorias', () => {
	const summary = summarize(
		[
			item({ kind: 'recebimento', amountCents: 5000 }),
			item({ category: 'Internet', amountCents: 1200 }),
			item({ category: 'IA', amountCents: 2000 }),
			item({ category: 'IA', amountCents: 500 }),
		],
		'2026-10',
	)
	assert.equal(summary.received, 5000)
	assert.equal(summary.spent, 3700)
	assert.equal(summary.balance, 1300)
	assert.deepEqual(summary.byCategory, [
		['IA', 2500],
		['Internet', 1200],
	])
})

test('saldo do ano vai de janeiro até o mês escolhido', () => {
	const items = [
		item({ monthly: true, date: '2025-11-05' }),
		item({ kind: 'recebimento', amountCents: 9000, date: '2026-02-01' }),
	]
	assert.equal(summarizeYear(items, '2026-03'), 9000 - 3000)
})

test('formata o valor enquanto digita', () => {
	// O Intl separa o R$ com um espaço não separável.
	const mask = (text: string) => maskAmount(text).replace(/\s/g, ' ')
	assert.equal(mask('5'), 'R$ 0,05')
	assert.equal(mask('55000'), 'R$ 550,00')
	assert.equal(mask('R$ 1.234,567'), 'R$ 12.345,67')
	assert.equal(mask(''), '')
	assert.equal(mask('R$ 0,0'), '')
	assert.equal(parseAmount(maskAmount('123456')), 123456)
})
