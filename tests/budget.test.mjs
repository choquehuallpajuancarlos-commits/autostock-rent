import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseMoney,budgetQuery,recommendations} from '../server/budget.js'
const inventory=JSON.parse(readFileSync(new URL('../server/seed.json',import.meta.url),'utf8')).vehicles
test('Flota inicial: exactamente cinco modelos de cinco unidades',()=>{
  assert.equal(inventory.length,25)
  const groups=Map.groupBy(inventory,v=>v.brand+' '+v.model)
  assert.equal(groups.size,5)
  assert.ok([...groups.values()].every(g=>g.length===5&&g.every(v=>v.price===g[0].price&&v.priceBs===v.price*10&&v.status==='Disponible')))
})
test('Importes y duración del alquiler',()=>{
  for(const [input,expected] of [['1.000',1000],['1,000',1000],['100,50',100.5],['100.50',100.5]])assert.equal(parseMoney(input),expected)
  const q=budgetQuery('Tengo 600 Bs para 3 días')
  assert.equal(q.currency,'BOB');assert.equal(q.amount,600);assert.equal(q.days,3)
  assert.ok(budgetQuery('Tengo 100 USD y 500 Bs').error)
  assert.ok(budgetQuery('Tengo 300 Bs para 91 días').error)
  assert.equal(budgetQuery('¿Cuánto cuesta alquilar Yaris por 3 días?'),null)
})
test('Recomendaciones: importe total, modelos únicos, disponibilidad y moneda',()=>{
  const r=recommendations(inventory,budgetQuery('Tengo 600 Bs para 3 días'))
  assert.equal(r.total,10);assert.equal(r.vehicles.length,2)
  assert.deepEqual(r.vehicles.map(v=>v.quotedPrice),[540,600])
  assert.ok(r.vehicles.every(v=>v.remaining>=0&&v.available===5))
  const r2=recommendations(inventory.map(v=>({...v,status:'Alquilado'})),budgetQuery('Tengo 1000 Bs'))
  assert.equal(r2.total,0)
  const r3=recommendations(inventory,budgetQuery('Tengo 20 USD por día para 3 días'))
  assert.equal(r3.total,10);assert.deepEqual(r3.vehicles.map(v=>v.quotedPrice),[54,60])
  assert.equal(recommendations(inventory,budgetQuery('Tengo 100 Bs para 1 día')).total,0)
  assert.equal(recommendations(inventory,budgetQuery('Tengo 60 USD para 3 días y quiero Toyota Yaris')).total,0)
})
