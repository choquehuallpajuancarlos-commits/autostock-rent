import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {normalize, vehicleMatches, formatMoney, budgetQuery, recommendations} from '../server/budget.js'

const inventory = JSON.parse(readFileSync(new URL('../server/seed.json', import.meta.url), 'utf8')).vehicles

test('Normalize: mayúsculas, tildes, espacios, acentos', () => {
  assert.equal(normalize('  Hola Mundo  '), 'hola mundo')
  assert.equal(normalize('¿Cuántos autos hay?'), '¿cuantos autos hay?')
  assert.equal(normalize('Camión'), 'camion')
  assert.equal(normalize('C.C.'), 'c.c.')
  assert.equal(normalize(''), '')
})

test('vehicleMatches: placa exacta, transposición, nombre completo, modelo solo', () => {
  const p = vehicleMatches(inventory, 'RENT-001')
  assert.equal(p.named, true)
  assert.equal(p.vehicles.length, 1)
  assert.equal(p.vehicles[0].id, 'rent-001')

  // pregunta transpuesta
  const t = vehicleMatches(inventory, 'Yota')
  assert.equal(t.named, false)
  assert.deepEqual(t.brands, [])
  assert.deepEqual(t.models, [])

  // modelo solo
  const m = vehicleMatches(inventory, 'Yaris')
  assert.equal(m.named, true)
  assert.deepEqual(m.models, ['Yaris'])
  assert.deepEqual(m.vehicles.length, 5)

  // marca solo
  const b = vehicleMatches(inventory, 'Toyota')
  assert.equal(b.named, true)
  assert.ok(b.brands.includes('Toyota'))
  assert.equal(b.vehicles.length, 5)

  // desconocido
  const u = vehicleMatches(inventory, 'Ferrari')
  assert.equal(u.named, false)
  assert.equal(u.vehicles.length, 0)
  assert.equal(u.brands.length, 0)
  assert.equal(u.models.length, 0)
})

test('formatMoney: USD y Bs', () => {
  assert.equal(formatMoney(18, 'USD'), 'USD 18')
  assert.equal(formatMoney(180, 'BOB'), 'Bs 180')
  assert.equal(formatMoney(1000, 'USD'), 'USD 1,000')
  assert.equal(formatMoney(600, 'BOB'), 'Bs 600')
})

test('recommendations: presupuesto en Bs', () => {
  const q = budgetQuery('Tengo 600 Bs para 3 días')
  const res = recommendations(inventory, q)
  assert.equal(res.total, 10)
  assert.ok(res.vehicles.some(v => v.brand === 'Suzuki' && v.model === 'Alto'))
  assert.ok(res.vehicles.some(v => v.brand === 'Kia' && v.model === 'Picanto'))
  assert.ok(res.vehicles.some(v => v.brand === 'Kia' && v.model === 'Picanto'))
})

test('recommendations: presupuesto en USD', () => {
  const q = budgetQuery('Tengo 1000 usd')
  const res = recommendations(inventory, q)
  assert.equal(res.total, 25)
  assert.ok(res.vehicles.length === 5)
})

test('recommendations: por día (20 USD/día x 3 días)', () => {
  const q = budgetQuery('Tengo 20 USD por día para 3 días')
  const res = recommendations(inventory, q)
  assert.equal(res.total, 10)
  assert.ok(res.vehicles.some(v => v.brand === 'Suzuki' && v.model === 'Alto'))
  assert.ok(res.vehicles.some(v => v.brand === 'Kia' && v.model === 'Picanto'))
  // por día: precio diario <= importe
  assert.ok(res.vehicles.every(v => Number.isFinite(v.price) && v.price <= 20))
})

test('recommendations: categorías, condiciones, combustible, transmisión', () => {
  const cat = budgetQuery('Tengo 1000 Bs')
  const resCat = recommendations(inventory, { ...cat, categories: ['Sedán'] })
  assert.equal(resCat.total, 5)
  assert.ok(resCat.vehicles.every(v => v.category === 'Sedán'))

  const cond = budgetQuery('Tengo 1000 Bs')
  const resCond = recommendations(inventory, { ...cond, conditions: ['0 km'] })
  assert.equal(resCond.total, 0)

  const fuel = budgetQuery('Tengo 1000 Bs')
  const resFuel = recommendations(inventory, { ...fuel, fuels: ['GNV'] })
  assert.equal(resFuel.total, 0)

  const trans = budgetQuery('Tengo 1000 Bs')
  const resTrans = recommendations(inventory, { ...trans, transmissions: ['Manual'] })
  assert.ok(resTrans.total > 0)
  assert.ok(resTrans.vehicles.every(v => v.transmission === 'Manual'))
})
