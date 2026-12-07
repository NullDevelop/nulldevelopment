import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatDay, getDomainStatus, todayInSaoPaulo } from './domains'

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
