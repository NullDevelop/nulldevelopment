import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
	buildAlertEmail,
	daysUntil,
	formatDay,
	getDomainStatus,
	shouldNotify,
	todayInSaoPaulo,
} from './domains'

const today = '2026-12-07'

test('vencido fica congelado', () => {
	assert.equal(getDomainStatus('2026-09-26', today), 'congelado')
	assert.equal(getDomainStatus('2026-12-06', today), 'congelado')
})

test('de hoje até 30 dias fica expirando', () => {
	assert.equal(getDomainStatus('2026-12-07', today), 'expirando')
	assert.equal(getDomainStatus('2026-12-22', today), 'expirando')
	assert.equal(getDomainStatus('2027-01-06', today), 'expirando')
})

test('mais de 30 dias fica publicado', () => {
	assert.equal(getDomainStatus('2027-01-07', today), 'publicado')
})

test('o dia de hoje segue o fuso de São Paulo', () => {
	assert.equal(todayInSaoPaulo(new Date('2026-12-08T01:00:00Z')), '2026-12-07')
})

test('formata a data sem mudar o dia', () => {
	assert.equal(formatDay('2026-12-22'), '22/12/2026')
})

test('conta os dias até vencer', () => {
	assert.equal(daysUntil('2026-12-22', today), 15)
	assert.equal(daysUntil('2026-12-06', today), -1)
})

test('avisa só nos marcos antes de vencer', () => {
	for (const days of [30, 15, 7, 3, 1, 0])
		assert.ok(shouldNotify(days), `${days}`)
	for (const days of [31, 29, 14, 8, 2])
		assert.ok(!shouldNotify(days), `${days}`)
})

test('depois de vencido avisa uma vez por semana', () => {
	assert.ok(shouldNotify(-7))
	assert.ok(shouldNotify(-77))
	assert.ok(!shouldNotify(-1))
	assert.ok(!shouldNotify(-72))
})

test('não monta e-mail em dia sem marco', () => {
	const domains = [{ name: 'a.com.br', expiresOn: '2026-12-21', daysLeft: 14 }]
	assert.equal(buildAlertEmail(domains), null)
})

test('o e-mail lista tudo que está pendente', () => {
	const email = buildAlertEmail([
		{ name: 'fut.com.br', expiresOn: '2026-09-26', daysLeft: -72 },
		{ name: 'null.com.br', expiresOn: '2026-12-22', daysLeft: 15 },
		{ name: 'ok.com.br', expiresOn: '2027-04-02', daysLeft: 116 },
	])
	assert.ok(email)
	assert.equal(email.subject, 'Domínios para pagar: 2')
	assert.match(email.text, /FUT\.COM\.BR: venceu há 72 dias \(26\/09\/2026\)/)
	assert.match(email.text, /NULL\.COM\.BR: vence em 15 dias \(22\/12\/2026\)/)
	assert.doesNotMatch(email.text, /OK\.COM\.BR/)
})
