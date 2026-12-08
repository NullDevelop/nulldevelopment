import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
	buildSubscriptionEmail,
	chargeMessage,
	groupByClient,
	lateAmount,
	shiftDueDate,
	subscriptionStatus,
	suggestFromQuote,
	whatsappLink,
} from './subscriptions'

test('vencimento no dia 31 cai no fim do mês curto e volta ao 31', () => {
	assert.equal(shiftDueDate('2027-01-31', 'mensal', 31, 1), '2027-02-28')
	assert.equal(shiftDueDate('2027-02-28', 'mensal', 31, 1), '2027-03-31')
	assert.equal(shiftDueDate('2027-03-31', 'mensal', 31, -1), '2027-02-28')
	assert.equal(shiftDueDate('2028-02-29', 'anual', 29, 1), '2029-02-28')
})

test('situação considera o prazo de aviso de cada ciclo', () => {
	const today = '2026-12-07'
	const status = (due: string, cycle: 'mensal' | 'anual', active = true) =>
		subscriptionStatus({ nextDueOn: due, cycle, active }, today)

	assert.equal(status('2026-12-06', 'mensal'), 'atrasada')
	assert.equal(status('2026-12-07', 'mensal'), 'vence em breve')
	assert.equal(status('2026-12-14', 'mensal'), 'vence em breve')
	assert.equal(status('2026-12-15', 'mensal'), 'em dia')
	assert.equal(status('2027-01-06', 'anual'), 'vence em breve')
	assert.equal(status('2027-01-07', 'anual'), 'em dia')
	assert.equal(status('2026-01-01', 'anual', false), 'encerrada')
})

test('atraso soma multa de 2% e juros de 1% ao mês por dia', () => {
	assert.equal(lateAmount(10_000, 0), 10_000)
	assert.equal(lateAmount(10_000, 1), 10_203)
	assert.equal(lateAmount(10_000, 30), 10_300)
})

test('link do WhatsApp aceita máscara e completa o 55', () => {
	assert.equal(
		whatsappLink('(41) 98526-7950', 'oi você'),
		'https://wa.me/5541985267950?text=oi%20voc%C3%AA',
	)
	assert.match(whatsappLink('+55 41 98526-7950', 'a') ?? '', /wa\.me\/5541985/)
	assert.equal(whatsappLink('123', 'a'), null)
	assert.equal(whatsappLink(null, 'a'), null)
})

test('mensagem de cobrança muda quando está atrasada', () => {
	const charge = {
		clientName: 'Matheus Gubert',
		service: 'Hospedagem',
		amountCents: 4990,
		nextDueOn: '2026-12-10',
	}

	const before = chargeMessage(charge, '2026-12-07')
	assert.match(before, /Olá, Matheus!/)
	assert.match(before, /vence em 10\/12\/2026/)
	assert.match(before, /49,90/)

	const late = chargeMessage(charge, '2026-12-20')
	assert.match(late, /venceu em 10\/12\/2026/)
	assert.match(late, /multa e juros/)
})

test('e-mail sai só nos dias de aviso e lista o que está pendente', () => {
	const base = {
		clientName: 'Cliente A',
		service: 'Hospedagem',
		amountCents: 4990,
		cycle: 'mensal' as const,
		active: true,
	}
	const today = '2026-12-07'

	assert.equal(
		buildSubscriptionEmail([{ ...base, nextDueOn: '2026-12-13' }], today),
		null,
	)
	for (const nextDueOn of ['2026-12-14', '2026-12-07', '2026-11-30']) {
		assert.ok(buildSubscriptionEmail([{ ...base, nextDueOn }], today))
	}
	assert.equal(
		buildSubscriptionEmail(
			[{ ...base, nextDueOn: '2026-12-07', active: false }],
			today,
		),
		null,
	)

	const email = buildSubscriptionEmail(
		[
			{ ...base, nextDueOn: '2026-12-07' },
			{ ...base, clientName: 'Cliente B', nextDueOn: '2026-12-05' },
			{ ...base, clientName: 'Em dia', nextDueOn: '2027-03-01' },
		],
		today,
	)
	assert.match(email?.subject ?? '', /2/)
	assert.match(email?.text ?? '', /Cliente A/)
	assert.match(email?.text ?? '', /Cliente B/)
	assert.doesNotMatch(email?.text ?? '', /Em dia/)
})

test('orçamento sugere mensalidades e renovações de gratuidades', () => {
	const suggestions = suggestFromQuote(
		{
			items: [
				{ name: 'Manutenção', monthlyFee: 99.9, monthlyDuration: 12 },
				{ name: 'Site', monthlyFee: 0, monthlyDuration: 12 },
			],
			bonuses: [
				{
					name: 'Domínio',
					freeMonths: 12,
					renewalFee: 40,
					renewalCycle: 'anual',
				},
				{ name: 'Brinde', freeMonths: 3, renewalFee: 0, renewalCycle: 'anual' },
			],
		},
		'2026-12-07',
	)

	assert.deepEqual(suggestions, [
		{
			service: 'Manutenção',
			amountCents: 9990,
			cycle: 'mensal',
			nextDueOn: '2027-01-07',
			endsOn: '2027-12-07',
		},
		{
			service: 'Domínio',
			amountCents: 4000,
			cycle: 'anual',
			nextDueOn: '2027-12-07',
			endsOn: null,
		},
	])
})

test('agrupa por cliente, com quem precisa de atenção primeiro', () => {
	const charge = (
		clientName: string,
		nextDueOn: string,
		cycle: 'mensal' | 'anual' = 'mensal',
		active = true,
	) => ({ clientName, nextDueOn, cycle, active, amountCents: 1000 })

	const groups = groupByClient(
		[
			charge('Ana', '2027-06-01'),
			charge('Beto', '2027-03-01', 'anual'),
			charge('beto ', '2026-12-01'),
			charge('Beto', '2026-01-01', 'mensal', false),
		],
		'2026-12-07',
	)

	assert.deepEqual(
		groups.map((group) => group.clientName),
		['beto', 'Ana'],
	)
	assert.equal(groups[0].charges.length, 3)
	assert.equal(groups[0].status, 'atrasada')
	assert.equal(groups[0].nextDueOn, '2026-12-01')
	assert.equal(groups[0].monthlyCents, 1000)
	assert.equal(groups[0].yearlyCents, 1000)
	assert.equal(groups[1].status, 'em dia')
})
