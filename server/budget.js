// Parser y recomendaciones deterministas: no se usa texto inventado por el modelo.
export const normalize = value => String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
const includes = (s, re) => re.test(s)
const categoryRules = [
  ['Sedán', /\b(sedan(?:es)?)\b/], ['Hatchback',/\b(hatchbacks?|compactos?)\b/],
  ['SUV',/\b(suvs?|todoterrenos?)\b/], ['Crossover',/\bcrossovers?\b/],
  ['Camioneta',/\b(camionetas?|pick[ -]?ups?)\b/], ['Miniván',/\b(mini[ -]?van(?:es)?|monovolumen(?:es)?)\b/],
  ['Van',/\b(van(?:es)?)\b/], ['Furgón',/\b(furgon(?:es)?|furgonetas?)\b/],
  ['Coupé',/\bcoupes?\b/], ['Deportivo',/\b(deportivos?)\b/]
]
export function parseMoney(raw) {
  let s=raw.toLowerCase().trim()
  let multiplier=1
  if(/(?:mil|k)\s*$/.test(s)){multiplier=1000;s=s.replace(/\s*(mil|k)\s*$/,'')}
  s=s.replace(/\s+/g,'')
  if(!/^\d+(?:[.,]\d+)*$/.test(s))return null
  const groups=s.split(/[.,]/)
  let amount
  if(groups.length>1 && groups.slice(1).every(g=>g.length===3)) amount=Number(groups.join(''))
  else if(groups.length>1 && groups.at(-1).length<=2 && groups.slice(1,-1).every(g=>g.length===3)) amount=Number(groups.slice(0,-1).join('')+'.'+groups.at(-1))
  else if(groups.length===1) amount=Number(s)
  else return null
  amount*=multiplier
  return Number.isFinite(amount)&&amount>0&&amount<=1e9 ? Math.round(amount*100)/100:null
}
export function budgetQuery(raw) {
  const s=normalize(raw)
  const duration=s.match(/\b(\d+)\s*dias?\b/)
  const days=duration?Number(duration[1]):1
  if(days<1||days>90)return {error:'Indica una duración entre 1 y 90 días.'}
  const perDay=/\b(por dia|diario|diaria|al dia)\b/.test(s)
  if(/\b(diesel|electric[oa]s?)\b/.test(s) && !/\b(gasolina|gnv|hibrid[oa]s?)\b/.test(s))
    return {error:'El catálogo de AutoStock Rent ofrece actualmente vehículos a gasolina. Puedo buscar opciones de esos modelos.'}
  const usd=/\b(usd|dolares?|us\$|dolar)\b|\d(?:usd|dolares?)\b|\$/.test(s)
  const bob=/\b(bs\.?|bob|bolivianos?)\b|\d(?:bs|bob|bolivianos?)\b/.test(s)
  const cue=/\b(presupuesto|tengo|dispongo|hasta|gastar|precio maximo|maximo|me alcanza|puedo pagar|por debajo|menor a|cuento con|capital disponible|con cuanto|recomienda|sugiere)\b/.test(s)
  const numberOnly=/^\s*(?:(?:us\$|\$|usd|bob|bs\.?)\s*)?\d+(?:[.,]\d+)*(?:\s*(?:mil|k))?\s*(?:usd|dolares?|bob|bolivianos?|bs\.?)?\s*$/.test(s)
  if(!cue&&!numberOnly&&!((usd||bob)&&/\b(busco|quiero|alquilar|rentar|recomiendame|sugiereme|opciones|vehiculos?|autos?|camionetas?|suvs?)\b/.test(s)))return null
  if(usd&&bob)return {error:'Indica un presupuesto en una sola moneda: USD o Bs.'}
  const candidates=[]
  const re=/\d+(?:[.,]\d+)*(?:\s*(?:mil\b|k\b))?/g
  for (const m of s.matchAll(re)) {
    const amount=parseMoney(m[0])
    if(amount===null)continue
    const before=s.slice(Math.max(0,m.index-42),m.index)
    const after=s.slice(m.index+m[0].length,m.index+m[0].length+20)
    if(/^\s*(?:km|kilometros?|anos?|dias?)\b/.test(after)&&!/(?:precio|presupuesto)\s*(?:de\s*)?$/.test(before))continue
    let score=numberOnly?10:0
    if(/(?:\b(?:usd|bs\.?|bob)|\$)\s*$/.test(before)||/^\s*(?:usd|dolares?|bob|bolivianos?|bs\.?)(?:\b|$)/.test(after))score+=10
    if(/\b(?:tengo|presupuesto|dispongo|hasta|gastar|maximo|cuento con|puedo pagar|de|por)\s*(?:de\s*|unos?\s*|aprox(?:imadamente)?\s*)?(?:bs\.?|usd|bob|\$)?\s*$/.test(before))score+=5
    if(m[0].includes('mil')||m[0].endsWith('k'))score+=4
    if(amount>=1000)score+=1
    candidates.push({amount,score,index:m.index})
  }
  if(!candidates.length)return /\b(presupuesto|dinero|gastar|puedo pagar)\b/.test(s)?{error:'Indica el importe de tu presupuesto, por ejemplo: Tengo 60 USD para 3 días o 600 Bs para 3 días.'}:null
  candidates.sort((a,b)=>b.score-a.score||a.index-b.index)
  const best=candidates[0]
  if(best.score<3)return null
  const categories=categoryRules.filter(([,re])=>includes(s,re)).map(([n])=>n)
  const isNew=/\b(?:0\s*km|cero\s*(?:km|kilometros?)|nuev[oa]s?|sin uso)\b/.test(s.replace(/\bsemi\s*nuev[oa]s?\b/g,''))
  const isUsed=/\b(?:semi\s*nuev[oa]s?|usad[oa]s?|segunda mano)\b/.test(s)
  const conditions=isNew&&!isUsed?['0 km']:isUsed&&!isNew?['Seminuevo']:[]
  const fuelRules=[['Gasolina',/\bgasolina\b/],['GNV',/\bgnv\b|\bgas natural vehicular\b/],['Híbrido',/\bhibrid[oa]s?\b/]]
  const fuels=fuelRules.filter(([,re])=>re.test(s)).map(([f])=>f)
  const transmissions=[['Automática',/\bautomatic[oa]s?\b/],['Manual',/\bmanual(?:es)?\b/]].filter(([,re])=>re.test(s)).map(([t])=>t)
  return {days,perDay,amount:best.amount,currency:bob?'BOB':'USD',assumed:!usd&&!bob,categories,conditions,fuels,transmissions,economical:/\b(mas barat[oa]|economico|ahorrar|menor precio)\b/.test(s),text:s}
}

// Reconoce nombres registrados con variaciones mínimas, incluida una transposición.
const keyName = value => normalize(value).replace(/[^a-z0-9]+/g,' ').trim()
function oneEdit(a,b) {
  if (a===b)return true
  if (Math.abs(a.length-b.length)>1)return false
  if (a.length===b.length) {
    const differences=[]
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])differences.push(i)
    return differences.length===1 || (differences.length===2 &&
      a[differences[0]]===b[differences[1]] &&
      a[differences[1]]===b[differences[0]])
  }
  const shorter=a.length<b.length?a:b, longer=a.length<b.length?b:a
  return Array.from({length:longer.length},(_,i)=>longer.slice(0,i)+longer.slice(i+1)).includes(shorter)
}
export function vehicleMatches(items, question) {
  const text=keyName(question)
  const words=text.split(' ')
  const whole=n=>n.length>=3&&(' '+text+' ').includes(' '+n+' ')
  const near=n=>n.length>=5&&!n.includes(' ')&&words.some(w=>w.length>=4&&oneEdit(w,n))
  const distinct=xs=>[...new Set(xs)]
  const code=items.filter(v=>whole(keyName(v.plate)))
  if(code.length)return {vehicles:code,brands:[],models:[],named:true}
  const allBrands=distinct(items.map(v=>v.brand))
  const allModels=distinct(items.map(v=>v.model))
  const exactBrands=allBrands.filter(b=>whole(keyName(b)))
  const brands=exactBrands.length?exactBrands:allBrands.filter(b=>near(keyName(b)))
  const relevant=brands.length?items.filter(v=>brands.includes(v.brand)):items
  const relevantModels=distinct(relevant.map(v=>v.model))
  const modelsExact=relevantModels.filter(m=>{
    const key=keyName(m), first=key.split(' ')[0]
    return whole(key)||(key.includes(' ')&&first.length>=4&&whole(first))
  })
  const models=modelsExact.length?modelsExact:relevantModels.filter(m=>near(keyName(m)))
  const named=brands.length>0||models.length>0
  const vehicles=named?relevant.filter(v=>!models.length||models.includes(v.model)):[]
  return {vehicles,brands,models,named}
}

export function recommendations(items, query) {
  const field=query.currency==='BOB'?'priceBs':'price'
  const match=vehicleMatches(items,query.text)
  const brands=match.brands, specificModels=match.models
  const ids=new Set(match.vehicles.map(v=>v.id))
  const candidates=items.filter(v=>v.status==='Disponible' && ['Gasolina','GNV','Híbrido'].includes(v.fuel) &&
    (!query.categories.length||query.categories.includes(v.category)) &&
    (!query.conditions.length||query.conditions.includes(v.condition)) &&
    (!query.fuels.length||query.fuels.includes(v.fuel)) &&
    (!query.transmissions.length||query.transmissions.includes(v.transmission)) &&
    (!match.named||ids.has(v.id)))
  const days=query.days||1, factor=query.perDay?1:days
  const matches=candidates.filter(v=>Number.isFinite(v[field])&&v[field]>0&&v[field]*factor<=query.amount)
  matches.sort((a,b)=>a[field]-b[field]||a.mileage-b.mileage)
  const distinct=[...new Map(matches.map(v=>[v.brand+' '+v.model,v])).values()]
  return {total:matches.length, filters:[...query.categories,...query.conditions,...query.fuels,...query.transmissions,...brands,...specificModels], vehicles:distinct.slice(0,5).map(v=>({...v,days,quotedPrice:Math.round(v[field]*days*100)/100,remaining:Math.round((query.amount-v[field]*factor)*100)/100,perDay:query.perDay,currency:query.currency,available:matches.filter(x=>x.brand===v.brand&&x.model===v.model).length}))}
}
export const formatMoney = (amount,currency='USD') => currency==='BOB'?'Bs '+new Intl.NumberFormat('es-BO',{maximumFractionDigits:2}).format(amount):'USD '+new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(amount)
