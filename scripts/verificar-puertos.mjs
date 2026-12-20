// Verificación de ambos puertos sin modificar flota ni contratos.
import assert from 'node:assert/strict'
const host=process.argv[2]||'172.25.4.220'
const read=async(port,path)=>{
  const r=await fetch('http://'+host+':'+port+path,{signal:AbortSignal.timeout(15000)})
  assert.ok(r.ok,port+' '+path+' HTTP '+r.status)
  return path==='/'?r.text():r.json()
}
try{
  const snapshots=[]
  for(const port of [5173,8080]){
    assert.match(await read(port,'/'),/AutoStock Rent/)
    const health=await read(port,'/api/health');assert.equal(health.api,true);assert.equal(health.exchangeRate,10)
    const vehicles=await read(port,'/api/vehicles'), rentals=await read(port,'/api/rentals'),catalog=await read(port,'/api/catalog')
    assert.equal(catalog.length,5);assert.ok(vehicles.length<=25)
    for(const c of catalog)assert.ok(vehicles.filter(v=>v.brand===c.brand&&v.model===c.model).length<=5)
    snapshots.push({vehicles,rentals,catalog})
    console.log('Puerto '+port+': HTML y API OK. Unidades: '+vehicles.length+'. Ollama:',health.ollama,'Modelo:',health.model)
  }
  assert.deepEqual(snapshots[0],snapshots[1])
  console.log('Flota, catálogo y alquileres compartidos entre Vue 5173 y Nginx 8080: OK.')
}catch(e){console.error(e.message);process.exitCode=1}
