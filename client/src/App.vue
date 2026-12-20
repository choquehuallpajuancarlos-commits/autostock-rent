<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { ArrowDownToLine, ArrowRight, ArrowUpRight, Bot, CarFront, CheckCircle2, LayoutDashboard, Menu, MessageCircle, Plus, RefreshCw, Search, Send, Sparkles, Trash2, Pencil, Wrench, X, Eye, AlertCircle, Moon, Sun, Grid3X3, List, Fuel, Settings2, Gauge, ChevronLeft, ChevronRight, Wallet, KeyRound, CalendarDays, RotateCcw } from 'lucide-vue-next'

const statusList = ['Disponible','Alquilado','Mantenimiento']
const categories = ['Sedán','Hatchback']
const conditions = ['0 km','Seminuevo']
const fuels = ['Gasolina']
const transmissions = ['Manual','Automática']
function storageGet(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }
function storageSet(key, value) { try { localStorage.setItem(key, JSON.stringify(value)) } catch {} }
const currentView = ref('overview')
const navigation = [{id:'overview',label:'Panel general',icon:LayoutDashboard},{id:'inventory',label:'Flota',icon:CarFront},{id:'rentals',label:'Alquileres',icon:KeyRound},{id:'assistant',label:'Asistente IA',icon:MessageCircle}]
const mobileMenu = ref(false)
const isDark = ref(storageGet('rent-dark',false)===true)
watch(isDark, value=>storageSet('rent-dark',value))
const vehicles = ref([]), catalog=ref([]), rentals=ref([])
const rentalForm=ref({customer:'',days:1})
const rentalFilter=ref('Todos')
const shownRentals=computed(()=>rentals.value.filter(r=>rentalFilter.value==='Todos'||r.status===rentalFilter.value))
const modelKey=v=>v.brand+'|'+v.model
const modelOptions=computed(()=>catalog.value.map(c=>({...c,units:vehicles.value.filter(v=>modelKey(v)===modelKey(c)).length,available:vehicles.value.filter(v=>modelKey(v)===modelKey(c)&&v.status==='Disponible').length})))
const selectedModel=computed(()=>catalog.value.find(c=>modelKey(c)===modelKey(form.value)))
const rentalTotal=computed(()=>Number(selected.value?.price||0)*Number(rentalForm.value.days||0))
const rentalEnd=computed(()=>{const d=new Date();d.setDate(d.getDate()+Number(rentalForm.value.days||0));return d.toLocaleDateString('es-BO')})
function selectModel(key){const c=catalog.value.find(x=>modelKey(x)===key);if(c)Object.assign(form.value,c)}
function browseModel(c){go('inventory');resetFilters();search.value=c.brand+' '+c.model}

const loading = ref(true), inventoryError = ref(''), saving = ref(false)
const search = ref(''), filter = ref('Todos'), order = ref('recent')
const categoryFilter=ref('Todas'), conditionFilter=ref('Todas'), fuelFilter=ref('Todos'), layout=ref('grid'), page=ref(1)
const budgetAmount=ref(''), budgetCurrency=ref('USD'), budgetCondition=ref('Todas'), budgetCategory=ref('Todas'), budgetDays=ref(1)
const modal = ref(''), selected = ref(null), error = ref(''), form = ref(blank())
const toast = ref('')
let toastTimer, healthTimer, modalOpener
const modalEl = ref(null), chatLog = ref(null), chatInput = ref(null)
const health = ref({api:false,ollama:false,models:[],model:'carlos:latest'})
const exchangeRate = computed(()=>Number(health.value.exchangeRate)||10)
const rateLabel = n => new Intl.NumberFormat('es-BO',{maximumFractionDigits:4}).format(n)
const convertedPrice = computed(()=>Math.round((Number(form.value.price||0)*exchangeRate.value+Number.EPSILON)*100)/100)

const checking = ref(false)
const chosen = ref(storageGet('rent-model','carlos:latest'))
const messages = ref(storageGet('rent-chat',[]))
if (!Array.isArray(messages.value)) messages.value = []
messages.value = messages.value.filter(m=> m && ['user','assistant'].includes(m.role) && typeof m.content === 'string').slice(-60)
const draft = ref(''), chatError = ref(''), busy = ref(false)
watch(chosen, x=>storageSet('rent-model',x))
watch(messages,x=>storageSet('rent-chat',x.at(-1)?.role==='user'?x.slice(0,-1):x),{deep:true})
const suggestions = ['Tengo 600 Bs para 3 días, ¿qué autos puedo alquilar?','¿Cuánto cuesta alquilar un Toyota Yaris por 3 días?','¿Cuántos vehículos están disponibles?','¿Cómo registro una devolución?']
const fmt = (n)=>new Intl.NumberFormat('es-BO',{maximumFractionDigits:0}).format(Number(n||0))
const money = n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0}).format(Number(n||0))
const bs = n => 'Bs '+new Intl.NumberFormat('es-BO',{maximumFractionDigits:2}).format(Number(n||0))
const cash = (n,c) => c==='BOB'?bs(n):'USD '+new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(Number(n||0))
const maxYear = new Date().getFullYear()+1
const counts = computed(()=>Object.fromEntries(statusList.map(s=>[s,vehicles.value.filter(v=>v.status===s).length])))
const filtered = computed(()=>{
  let list=vehicles.value.filter(v=>
    [v.brand,v.model,v.plate,v.category,v.color,v.year,v.condition,v.fuel,v.transmission].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()) &&
    (filter.value==='Todos'||v.status===filter.value) && (categoryFilter.value==='Todas'||v.category===categoryFilter.value) && (conditionFilter.value==='Todas'||v.condition===conditionFilter.value) && (fuelFilter.value==='Todos'||v.fuel===fuelFilter.value))
  if(order.value==='price-low')list.sort((a,b)=>a.price-b.price)
  if(order.value==='price-high')list.sort((a,b)=>b.price-a.price)
  if(order.value==='name')list.sort((a,b)=>(a.brand+' '+a.model).localeCompare(b.brand+' '+b.model))
  return list
})
const pageSize=computed(()=>layout.value==='grid'?9:10)
const pageCount=computed(()=>Math.max(1,Math.ceil(filtered.value.length/pageSize.value)))
const displayed=computed(()=>filtered.value.slice((page.value-1)*pageSize.value,page.value*pageSize.value))
watch([search,filter,order,categoryFilter,conditionFilter,fuelFilter,layout],()=>page.value=1)
watch(pageCount,n=>{if(page.value>n)page.value=n})
const stats = computed(()=>[
  {label:'Vehículos registrados',value:fmt(vehicles.value.length),detail:'Catálogo completo',icon:CarFront,tone:'teal'},
  {label:'Disponibles',value:fmt(counts.value.Disponible),detail:'Listos para alquilar',icon:CheckCircle2,tone:'green'},
  {label:'Alquilados',value:fmt(counts.value.Alquilado),detail:'En alquiler activo',icon:KeyRound,tone:'orange'},
  {label:'Mantenimiento',value:fmt(counts.value.Mantenimiento),detail:'Fuera de servicio',icon:Wrench,tone:'blue'}
])
const pageTitle = computed(()=>({overview:'Panel general',inventory:'Flota de alquiler',rentals:'Alquileres y devoluciones',assistant:'Asistente inteligente'}[currentView.value]))
const availableModels = computed(()=>health.value.models||[])
const modelReady = computed(()=>health.value.ollama && availableModels.value.includes(chosen.value))
function blank(){return {brand:'',model:'',year:new Date().getFullYear(),category:'Hatchback',plate:'',color:'',condition:'Seminuevo',fuel:'Gasolina',transmission:'Manual',mileage:0,price:0,priceBs:0,status:'Disponible',notes:''}}
watch(()=>form.value.condition,c=>{if(c==='0 km')form.value.mileage=0})
function notify(message){toast.value=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.value='',4500)}
async function api(path, options={}){
  let r
  try { r=await fetch('/api'+path,{...options,headers:{'Content-Type':'application/json',...options.headers}}) }
  catch { throw new Error('No hay conexión con el servidor. Comprueba los servicios de MiniOS.') }
  if(r.status===204)return null
  const data=await r.json().catch(()=>null)
  if(!r.ok||data===null) throw new Error(data?.error||'El servidor no respondió correctamente.')
  return data
}
async function refreshInventory(){
  loading.value=true; inventoryError.value=''
  try { const [list,models,history]=await Promise.all([api('/vehicles'),api('/catalog'),api('/rentals')]); if(!Array.isArray(list)||!Array.isArray(models)||!Array.isArray(history))throw new Error('Datos inválidos.');vehicles.value=list;catalog.value=models;rentals.value=history }
  catch(e){inventoryError.value=e.message}
  finally {loading.value=false}
}
async function checkHealth(){
  if(checking.value)return
  checking.value=true
  try {
    health.value=await api('/health')
    if(!availableModels.value.includes(chosen.value)&&availableModels.value.length&&!busy.value)
      chosen.value=availableModels.value.includes(health.value.model)?health.value.model:availableModels.value[0]
  }catch{health.value={api:false,ollama:false,models:[],model:'carlos:latest'}}
  finally{checking.value=false}
}
function go(view){
  currentView.value=view;mobileMenu.value=false
  if(view!=='assistant')refreshInventory()
  else {checkHealth();scrollChat()}
  window.scrollTo({top:0,behavior:'auto'})
}
function showModal(type,vehicle=null){
  modalOpener=document.activeElement;selected.value=vehicle;error.value='';modal.value=type
  if(type==='new'){form.value=blank();const c=modelOptions.value.find(x=>x.units<5);if(c)selectModel(modelKey(c))}
  if(type==='rent')rentalForm.value={customer:'',days:1}
  if(type==='edit')form.value={...vehicle}
  nextTick(()=>modalEl.value?.querySelector('input,button')?.focus())
}
function closeModal(){if(saving.value)return;modal.value='';nextTick(()=>modalOpener?.focus())}
function keyboard(e){
  if(e.key==='Escape'){if(modal.value)closeModal();else {mobileMenu.value=false}}
  if(e.key==='Tab'&&modal.value&&modalEl.value){
    const nodes=[...modalEl.value.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled])')]
    if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1)?.focus()}
    else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0]?.focus()}
  }
}
async function save(){
  saving.value=true;error.value=''
  try{
    const isEdit=modal.value==='edit'
    await api('/vehicles'+(isEdit?'/'+encodeURIComponent(selected.value.id):''),{method:isEdit?'PUT':'POST',body:JSON.stringify({...form.value,priceBs:convertedPrice.value})})
    notify(isEdit?'Vehículo actualizado correctamente.':'Vehículo registrado correctamente.')
    saving.value=false;closeModal(); await refreshInventory()
  }catch(e){error.value=e.message}finally{saving.value=false}
}
async function remove(){
  saving.value=true;error.value=''
  try{await api('/vehicles/'+encodeURIComponent(selected.value.id),{method:'DELETE'});saving.value=false;closeModal();notify('Vehículo eliminado.');await refreshInventory()}
  catch(e){error.value=e.message}finally{saving.value=false}
}
async function startRental(){
  saving.value=true;error.value=''
  try{await api('/rentals',{method:'POST',body:JSON.stringify({vehicleId:selected.value.id,...rentalForm.value})});saving.value=false;closeModal();notify('Alquiler registrado.');go('rentals')}
  catch(e){error.value=e.message}finally{saving.value=false}
}
async function returnRental(){
  saving.value=true;error.value=''
  try{await api('/rentals/'+encodeURIComponent(selected.value.id)+'/return',{method:'PATCH'});saving.value=false;closeModal();notify('Devolución registrada; unidad disponible.');await refreshInventory()}
  catch(e){error.value=e.message}finally{saving.value=false}
}
function exportCsv(){
  const clean = v => {let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
  const rows=[['Marca','Modelo','Código / placa','Año','Categoría','Condición','Combustible','Transmisión','Color','Kilometraje','Tarifa diaria USD','Tarifa diaria Bs','Estado','Notas'],...filtered.value.map(v=>[v.brand,v.model,v.plate,v.year,v.category,v.condition,v.fuel,v.transmission,v.color,v.mileage,v.price,v.priceBs,v.status,v.notes])]
  const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(clean).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
  const link=document.createElement('a');link.href=url;link.download='rent-flota.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  notify('Inventario exportado.')
}
function resetFilters(){search.value='';filter.value='Todos';categoryFilter.value='Todas';conditionFilter.value='Todas';fuelFilter.value='Todos';order.value='recent';page.value=1}
function changePage(n){page.value=Math.max(1,Math.min(pageCount.value,n))}
function browseCondition(condition){go('inventory');resetFilters();conditionFilter.value=condition}
function sendBudget(){const amount=String(budgetAmount.value).trim();if(!/^\d+(?:[.,]\d+)*(?:\s*(?:mil|k))?$/i.test(amount)){chatError.value='Indica un importe válido, por ejemplo 600 o 60.';return}send('Tengo '+amount+' '+(budgetCurrency.value==='BOB'?'Bs':'USD')+' para '+budgetDays.value+' días, recomiéndame autos de alquiler'+(budgetCategory.value==='Todas'?'':' de categoría '+budgetCategory.value)+(budgetCondition.value==='Todas'?'':' '+budgetCondition.value)+'.')}
async function openRecommendation(id){try{const item=await api('/vehicles/'+encodeURIComponent(id));showModal('detail',item)}catch(e){chatError.value='El vehículo ya no está disponible en el registro actual.'}}
async function scrollChat(){await nextTick();if(chatLog.value)chatLog.value.scrollTop=chatLog.value.scrollHeight}
async function send(value=draft.value){
  const content=value.trim()
  if(!content||busy.value||!modelReady.value)return
  chatError.value='';draft.value='';busy.value=true
  const model=chosen.value
  messages.value.push({role:'user',content})
  scrollChat()
  try{
    const history=messages.value.slice(-19).map(({role,content})=>({role,content:content.slice(0,6000)}))
    const data=await api('/chat',{method:'POST',body:JSON.stringify({model,messages:history})})
    messages.value.push({role:'assistant',content:data.answer,model:data.model,source:data.source,exchangeRate:data.exchangeRate,recommendations:Array.isArray(data.recommendations)?data.recommendations:[]})
  }catch(e){messages.value.pop();draft.value=content;chatError.value=e.message}
  finally{busy.value=false;scrollChat();nextTick(()=>chatInput.value?.focus());checkHealth()}
}
function inputKey(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}}
function clearChat(){if(!busy.value){messages.value=[];draft.value='';chatError.value='';closeModal();notify('Conversación eliminada.')}}
onMounted(()=>{refreshInventory();checkHealth();healthTimer=setInterval(checkHealth,30000);window.addEventListener('keydown',keyboard)})
onUnmounted(()=>{clearInterval(healthTimer);clearTimeout(toastTimer);window.removeEventListener('keydown',keyboard)})
</script>

<template>
  <div class="app motors" :class="{dark:isDark}">
    <aside class="sidebar" :class="{expanded:mobileMenu}">
      <div class="sb-header"><button class="brand" @click="go('overview')" aria-label="AutoStock Rent, inicio"><span class="logo"><CarFront :size="25" :stroke-width="2.2"/></span><span>auto<strong>stock</strong><small>RENT · ALQUILER DE AUTOS</small></span></button><button class="mobile-toggle icon-btn" @click="mobileMenu=!mobileMenu" :aria-expanded="mobileMenu" aria-label="Abrir menú"><Menu :size="22"/></button></div>
      <nav aria-label="Navegación principal"><span class="nav-caption">ESPACIO DE TRABAJO</span><button v-for="item in navigation" :key="item.id" class="nav-link" :class="{active:currentView===item.id}" :aria-current="currentView===item.id?'page':undefined" @click="go(item.id)"><component :is="item.icon" :size="19"/><span>{{item.label}}</span><span v-if="currentView===item.id" class="active-indicator"></span></button></nav>
      <div class="sb-bottom"><div class="local-status"><span class="status-light" :class="{online:health.ollama}"></span><div><b>{{health.ollama?'Ollama conectado':'Ollama sin conexión'}}</b><small>Motor de IA local</small></div></div><div class="workspace"><span class="workspace-avatar">AS</span><span><b>AutoStock Rent</b><small>Santa Cruz, Bolivia</small></span></div></div>
    </aside>
    <main class="main">
      <header class="topbar"><div class="location"><span>AutoStock Rent</span><span class="crumb">/</span><b>{{pageTitle}}</b></div><div class="top-tools">
        <div class="exchange-rate" role="status"><span>Tipo de cambio</span><strong v-if="health.api">1 USD = Bs {{rateLabel(exchangeRate)}}</strong><strong v-else>Sin conexión</strong></div>
        <span class="connection" :class="{online:health.api}"><i></i>{{health.api?'Servidor conectado':'Servidor sin conexión'}}</span>
        <button class="outline-btn theme-toggle" @click="isDark=!isDark" :aria-pressed="isDark" :aria-label="isDark?'Activar modo claro':'Activar modo oscuro'"><Sun v-if="isDark" :size="18"/><Moon v-else :size="18"/><span>{{isDark?'Modo claro':'Modo oscuro'}}</span></button>
      </div></header>

      <div class="page-head"><div><h1>{{pageTitle}}</h1><p>{{currentView==='assistant'?'Encuentra opciones que se ajusten al presupuesto y a las preferencias del cliente.':currentView==='rentals'?'Administra los contratos activos y registra las devoluciones.':currentView==='inventory'?'Consulta, filtra y administra las unidades de alquiler.':'Controla las 25 unidades y cotiza alquileres por día.'}}</p></div><button v-if="['overview','inventory'].includes(currentView)" class="primary-btn" @click="showModal('new')" :disabled="!modelOptions.some(c=>c.units<5)" title="Máximo cinco unidades por modelo"><Plus :size="20"/> Nuevo vehículo</button><button v-else-if="currentView==='assistant'" class="outline-btn" :disabled="busy||!messages.length" @click="showModal('clear')"><Trash2 :size="17"/> Limpiar chat</button></div>

      <template v-if="currentView==='overview'">
        <section class="hero motors-hero"><div><div class="hero-kicker"><Sparkles :size="16"/> ALQUILER DE AUTOS</div><h2>Tu próximo viaje empieza aquí.</h2><p>Elige un modelo económico y calcula el alquiler según los días y tu presupuesto, en USD o bolivianos.</p><button class="hero-button" @click="go('assistant')"><Wallet :size="18"/> Buscar por presupuesto <ArrowRight :size="17"/></button></div><div class="hero-summary"><div class="hero-summary-head"><CarFront :size="22"/><span>Flota actual</span></div><button @click="go('inventory');resetFilters();filter='Disponible'"><span><CheckCircle2 :size="18"/> Disponibles</span><b>{{counts.Disponible}} <ArrowRight :size="16"/></b></button><button @click="go('rentals')"><span><KeyRound :size="18"/> Alquileres activos</span><b>{{counts.Alquilado}} <ArrowRight :size="16"/></b></button><div class="hero-summary-foot"><span class="status-light online"></span> Tarifas diarias · 1 USD = 10 Bs</div></div></section>
        <section class="stats" aria-label="Indicadores del inventario">
          <article v-for="s in stats" :key="s.label" class="stat"><div class="stat-top"><span class="stat-icon" :class="s.tone"><component :is="s.icon" :size="20"/></span><span class="stat-label">{{s.label}}</span></div><strong>{{loading?'…':inventoryError?'—':s.value}}</strong><small>{{s.detail}}</small></article>
        </section>
        <section class="panel model-panel">
          <div class="panel-heading"><div><h2>Nuestros 5 modelos</h2><p>Tarifas de demostración por día y unidades disponibles.</p></div></div>
          <div class="model-grid"><button class="model-card" v-for="c in modelOptions" :key="modelKey(c)" @click="browseModel(c)"><span class="vehicle-card-icon"><CarFront :size="25"/></span><strong>{{c.brand}} {{c.model}}</strong><b>{{money(c.price)}} <small>/ día</small></b><small>{{bs(c.priceBs)}} / día</small><span class="model-availability">{{c.available}} de {{c.units}} disponibles</span></button></div>
        </section>
      </template>

      <section v-if="['overview','inventory'].includes(currentView)" class="panel inventory">
        <div class="panel-heading"><div><h2>Unidades de alquiler</h2><p>Tarifa diaria según el modelo · máximo 5 unidades por modelo.</p></div><div class="panel-actions"><button class="icon-btn" @click="refreshInventory" :disabled="loading" title="Actualizar inventario" aria-label="Actualizar inventario"><RefreshCw :size="18" :class="{spin:loading}"/></button><button class="outline-btn" @click="exportCsv" :disabled="loading||!!inventoryError||!filtered.length"><ArrowDownToLine :size="17"/> Exportar CSV</button></div></div>
        <div class="filterbar motors-filters"><label class="search"><Search :size="19"/><input v-model="search" placeholder="Marca, modelo o código" aria-label="Buscar vehículos"><button v-if="search" class="bare-btn" @click="search=''" aria-label="Limpiar búsqueda"><X :size="16"/></button></label><select class="sort" v-model="conditionFilter" aria-label="Filtrar por condición"><option value="Todas">Todas las condiciones</option><option v-for="c in conditions" :key="c">{{c}}</option></select><select class="sort" v-model="categoryFilter" aria-label="Filtrar por categoría"><option value="Todas">Todas las categorías</option><option v-for="c in categories" :key="c">{{c}}</option></select><select class="sort" v-model="filter" aria-label="Filtrar por estado"><option value="Todos">Todos los estados</option><option v-for="s in statusList" :key="s">{{s}}</option></select><select class="sort" v-model="fuelFilter" aria-label="Filtrar por combustible"><option value="Todos">Todo combustible</option><option v-for="f in fuels" :key="f">{{f}}</option></select><select class="sort" v-model="order" aria-label="Ordenar vehículos"><option value="recent">Recientes</option><option value="name">Marca A–Z</option><option value="price-low">Menor tarifa diaria USD</option><option value="price-high">Mayor tarifa diaria USD</option></select><div class="view-toggle" aria-label="Visualización del catálogo"><button class="icon-btn" :class="{selected:layout==='grid'}" :aria-pressed="layout==='grid'" @click="layout='grid'" aria-label="Ver tarjetas"><Grid3X3 :size="18"/></button><button class="icon-btn" :class="{selected:layout==='list'}" :aria-pressed="layout==='list'" @click="layout='list'" aria-label="Ver tabla"><List :size="18"/></button></div></div>
        <div v-if="inventoryError" class="notice error" role="alert"><AlertCircle :size="19"/><span>{{inventoryError}}</span><button class="text-btn" @click="refreshInventory">Reintentar</button></div>
        <div v-else-if="loading" class="empty"><RefreshCw class="spin" :size="25"/> Cargando inventario…</div>
        <div v-else-if="!filtered.length" class="empty"><CarFront :size="35"/><h3>{{vehicles.length?'No encontramos coincidencias':'Aún no hay vehículos'}}</h3><p>{{vehicles.length?'Prueba con otros filtros.':'Registra la primera unidad de la flota.'}}</p><button v-if="vehicles.length" class="outline-btn" @click="resetFilters">Limpiar filtros</button><button v-else class="primary-btn" @click="showModal('new')"><Plus :size="18"/> Nuevo vehículo</button></div>
        <div v-else-if="layout==='grid'" class="vehicle-grid">
          <article v-for="v in displayed" :key="v.id" class="vehicle-card">
            <div class="vehicle-card-top"><span class="vehicle-card-icon"><CarFront :size="25"/></span><span class="condition-tag" :class="{new:v.condition==='0 km'}">{{v.condition}}</span></div>
            <h3>{{v.brand}} {{v.model}}</h3><p>{{v.plate}} · {{v.year}} · {{v.color||'Color sin especificar'}}</p>
            <div class="vehicle-specs"><span><Gauge :size="15"/> {{fmt(v.mileage)}} km</span><span><Fuel :size="15"/> {{v.fuel}}</span><span><Settings2 :size="15"/> {{v.transmission}}</span></div>
            <div class="vehicle-card-price"><div><strong>{{money(v.price)}} <small class="per-day">/ día</small></strong><small>{{bs(v.priceBs)}} / día</small></div><span :class="['vehicle-status',v.status.toLowerCase()]"><i></i>{{v.status}}</span></div>
            <div class="vehicle-card-actions"><button v-if="v.status==='Disponible'" class="primary-btn detail-action" @click="showModal('rent',v)"><KeyRound :size="15"/> Alquilar</button><button class="icon-btn" @click="showModal('detail',v)" title="Ver ficha" aria-label="Ver ficha"><Eye :size="17"/></button><button class="icon-btn" :disabled="v.status==='Alquilado'" @click="showModal('edit',v)" title="Editar vehículo" aria-label="Editar vehículo"><Pencil :size="17"/></button><button class="icon-btn delete" :disabled="v.status==='Alquilado'" @click="showModal('delete',v)" title="Eliminar vehículo" aria-label="Eliminar vehículo"><Trash2 :size="17"/></button></div>
          </article>
        </div>
        <div v-else class="table-scroll"><table><thead><tr><th>Vehículo</th><th>Condición</th><th>Código</th><th>Kilometraje</th><th>Tarifa / día</th><th>Estado</th><th class="action-col">Acciones</th></tr></thead><tbody><tr v-for="v in displayed" :key="v.id"><td data-label="Vehículo"><div class="vehicle"><span class="vehicle-icon"><CarFront :size="22"/></span><div><b>{{v.brand}} {{v.model}}</b><small>{{v.year}} · {{v.category}} · {{v.fuel}}</small></div></div></td><td data-label="Condición"><span class="condition-tag" :class="{new:v.condition==='0 km'}">{{v.condition}}</span></td><td data-label="Código" class="plate">{{v.plate}}</td><td data-label="Kilometraje">{{fmt(v.mileage)}} km</td><td data-label="Tarifa / día" class="price">{{money(v.price)}}<small class="secondary-price">{{bs(v.priceBs)}}</small></td><td data-label="Estado"><span :class="['vehicle-status',v.status.toLowerCase()]"><i></i>{{v.status}}</span></td><td data-label="Acciones" class="action-col"><div class="row-actions"><button v-if="v.status==='Disponible'" class="icon-btn" @click="showModal('rent',v)" title="Alquilar" aria-label="Alquilar"><KeyRound :size="17"/></button><button class="icon-btn" @click="showModal('detail',v)" title="Ver detalle" aria-label="Ver detalle"><Eye :size="17"/></button><button class="icon-btn" :disabled="v.status==='Alquilado'" @click="showModal('edit',v)" title="Editar vehículo" aria-label="Editar vehículo"><Pencil :size="17"/></button><button class="icon-btn delete" :disabled="v.status==='Alquilado'" @click="showModal('delete',v)" title="Eliminar vehículo" aria-label="Eliminar vehículo"><Trash2 :size="17"/></button></div></td></tr></tbody></table></div>
        <div class="table-footer pagination"><span>{{filtered.length?((page-1)*pageSize+1):0}}–{{Math.min(page*pageSize,filtered.length)}} de {{filtered.length}} resultados · {{vehicles.length}} registrados</span><div class="page-buttons"><button class="icon-btn" aria-label="Página anterior" :disabled="page<=1" @click="changePage(page-1)"><ChevronLeft :size="18"/></button><b>{{page}} / {{pageCount}}</b><button class="icon-btn" aria-label="Página siguiente" :disabled="page>=pageCount" @click="changePage(page+1)"><ChevronRight :size="18"/></button></div></div>
      </section>

      <section v-else-if="currentView==='rentals'" class="panel rental-panel">
        <div class="panel-heading"><div><h2>Registro de alquileres</h2><p>{{rentals.filter(r=>r.status==='Activo').length}} activos · {{rentals.filter(r=>r.status==='Devuelto').length}} devueltos</p></div><button class="outline-btn" @click="go('inventory');resetFilters();filter='Disponible'"><Plus :size="17"/> Nuevo alquiler</button></div>
        <div class="filterbar"><select class="sort" v-model="rentalFilter" aria-label="Filtrar alquileres"><option>Todos</option><option>Activo</option><option>Devuelto</option></select><button class="icon-btn" @click="refreshInventory" :disabled="loading" aria-label="Actualizar alquileres"><RefreshCw :size="18" :class="{spin:loading}"/></button></div>
        <div v-if="inventoryError" class="notice error">{{inventoryError}}</div>
        <div v-else-if="loading" class="empty">Cargando alquileres…</div>
        <div v-else-if="!shownRentals.length" class="empty"><KeyRound :size="32"/><h3>No hay alquileres en esta vista</h3><p>Selecciona una unidad disponible para registrar un alquiler.</p></div>
        <div v-else class="table-scroll"><table><thead><tr><th>Cliente / vehículo</th><th>Inicio</th><th>Devolución prevista</th><th>Días</th><th>Total acordado</th><th>Estado</th><th>Acción</th></tr></thead><tbody><tr v-for="r in shownRentals" :key="r.id"><td data-label="Cliente / vehículo"><div class="vehicle"><span class="vehicle-icon"><KeyRound :size="20"/></span><div><b>{{r.customer}}</b><small>{{r.brand}} {{r.model}} · {{r.plate}}</small></div></div></td><td data-label="Inicio">{{r.start}}</td><td data-label="Devolución prevista">{{r.end}}</td><td data-label="Días">{{r.days}}</td><td data-label="Total acordado" class="price">{{money(r.totalUSD)}}<small class="secondary-price">{{bs(r.totalBs)}}</small></td><td data-label="Estado"><span class="vehicle-status" :class="r.status==='Activo'?'alquilado':'disponible'"><i></i>{{r.status}}</span><small v-if="r.returnedAt" class="secondary-price">{{r.returnedAt}}</small></td><td data-label="Acción"><button v-if="r.status==='Activo'" class="outline-btn" @click="showModal('return',r)"><RotateCcw :size="15"/> Registrar devolución</button><small v-else>Finalizado</small></td></tr></tbody></table></div>
      </section>

      <section v-else class="panel chat">
        <div class="chat-header"><div class="chat-person"><span class="assistant-icon"><Bot :size="26"/></span><div><h2>Asesor AutoStock Rent</h2><p><span class="status-light" :class="{online:modelReady}"></span>{{modelReady?'IA local · disponible':'IA local · no disponible'}}</p></div></div><div class="model-control"><label for="model">Modelo de Ollama</label><div class="model-row"><select id="model" v-model="chosen" :disabled="busy||!availableModels.length"><option v-if="!availableModels.length" :value="chosen">{{chosen}} (sin conexión)</option><option v-for="m in availableModels" :key="m" :value="m">{{m}}</option></select><button class="icon-btn" @click="checkHealth" :disabled="checking" title="Actualizar modelos" aria-label="Actualizar modelos"><RefreshCw :size="18" :class="{spin:checking}"/></button></div></div></div>
        <div v-if="!modelReady" class="notice error"><AlertCircle :size="19"/><span>{{health.ollama?'No hay un modelo seleccionado disponible. Comprueba ollama list.':'No se pudo conectar con Ollama. Inicia el servicio y actualiza la lista de modelos.'}}</span></div>
        <form class="budget-panel" @submit.prevent="sendBudget"><div class="budget-title"><Wallet :size="20"/><div><h3>Buscar alquiler por presupuesto</h3><p>Importe total para todos los días. Solo unidades disponibles.</p></div></div><div class="budget-fields"><label>Importe<input v-model="budgetAmount" inputmode="decimal" maxlength="24" placeholder="Ej. 600" required></label><label>Moneda<select v-model="budgetCurrency"><option value="USD">USD · Dólares</option><option value="BOB">Bs · Bolivianos</option></select></label><label>Días<input type="number" v-model.number="budgetDays" min="1" max="90" step="1" required></label><label>Condición<select v-model="budgetCondition"><option>Todas</option><option v-for="c in conditions" :key="c">{{c}}</option></select></label><label>Categoría<select v-model="budgetCategory"><option>Todas</option><option v-for="c in categories" :key="c">{{c}}</option></select></label><button type="submit" class="primary-btn" :disabled="busy||!modelReady||!String(budgetAmount).trim()"><Search :size="17"/> Ver opciones</button></div></form>
        <div ref="chatLog" class="chat-log" role="log" aria-live="polite">
          <div v-if="!messages.length" class="chat-welcome"><div class="large-bot"><Sparkles :size="36"/></div><h2>¿Qué vehículo estás buscando?</h2><p>Indica tu presupuesto y los días de alquiler. El asesor compara tarifas de los modelos disponibles sin inventar precios.</p><div class="suggestions"><button v-for="s in suggestions" :key="s" :disabled="!modelReady||busy" @click="send(s)">{{s}} <ArrowUpRight :size="16"/></button></div></div>
          <article v-for="(m,i) in messages" :key="i" class="message" :class="m.role"><span v-if="m.role==='assistant'" class="message-avatar"><Bot :size="19"/></span><div><span class="message-name">{{m.role==='user'?'Tú':m.source==='scope'?'Control de alcance':'AutoStock Rent · '+(m.model||chosen)}}</span><div class="bubble">{{m.recommendations?.length?m.content.split('\n')[0]:m.content}}</div><div v-if="m.recommendations?.length" class="recommend-grid"><article v-for="r in m.recommendations" :key="r.id" class="recommend-card"><div class="recommend-head"><span class="condition-tag" :class="{new:r.condition==='0 km'}">{{r.condition}}</span><b>{{cash(r.quotedPrice,r.currency)}} / {{r.days}} día(s)</b></div><strong>{{r.brand}} {{r.model}} {{r.year}}</strong><small>{{r.category}} · {{r.fuel}} · {{r.transmission}}</small><p>{{r.available}} unidad(es) disponibles · {{money(r.price)}} / día.</p><p>Saldo {{r.perDay?'diario':'del presupuesto'}}: {{cash(r.remaining,r.currency)}}</p><button class="text-btn" @click="openRecommendation(r.id)">Consultar ficha <ArrowRight :size="15"/></button></article><small class="recommend-note">{{m.exchangeRate?'Tipo de cambio aplicado: 1 USD = Bs '+rateLabel(m.exchangeRate):'Valores históricos de una consulta anterior.'}}</small></div></div></article>
          <article v-if="busy" class="message assistant"><span class="message-avatar"><Bot :size="19"/></span><div><span class="message-name">AutoStock</span><div class="bubble typing"><span></span><span></span><span></span> Generando respuesta…</div></div></article>
        </div>
        <div v-if="chatError" class="notice error" role="alert"><AlertCircle :size="19"/><span>{{chatError}} Tu mensaje se recuperó para que puedas reintentar.</span></div>
        <form class="composer" @submit.prevent="send()"><textarea ref="chatInput" v-model="draft" aria-label="Mensaje para el asistente" placeholder="Ej. Tengo 600 Bs para alquilar un auto por 3 días…" maxlength="4000" rows="2" @keydown="inputKey"></textarea><button type="submit" class="primary-btn send-btn" :disabled="busy||!draft.trim()||!modelReady" aria-label="Enviar mensaje"><Send :size="20"/></button></form>
        <div class="composer-help"><span>Enter para enviar · Shift + Enter para salto de línea</span><span>Solo consultas relacionadas con AutoStock.</span></div>
      </section>

      <footer><span>AutoStock Rent · Flota de demostración</span><span>Vue + Ollama local</span></footer>
    </main>

    <Transition><div v-if="toast" class="toast" role="status"><CheckCircle2 :size="20"/>{{toast}}<button class="bare-btn" @click="toast=''" aria-label="Cerrar notificación"><X :size="17"/></button></div></Transition>

    <div v-if="modal" class="modal-backdrop" @click.self="closeModal()"><section ref="modalEl" class="modal" :class="{'small-modal':['delete','clear','return'].includes(modal)}" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <div class="modal-head"><div><h2 id="dialog-title">{{ ({new:'Registrar vehículo',edit:'Editar vehículo',detail:'Detalle del vehículo',delete:'Eliminar vehículo',clear:'Limpiar conversación',rent:'Registrar alquiler',return:'Registrar devolución'})[modal] }}</h2><p v-if="['new','edit'].includes(modal)">Completa los datos del registro.</p></div><button class="icon-btn" @click="closeModal" :disabled="saving" aria-label="Cerrar"><X :size="21"/></button></div>
      <form v-if="['new','edit'].includes(modal)" @submit.prevent="save">
        <div class="form-grid">
          <label class="full">Marca y modelo *<select :value="modelKey(form)" @change="selectModel($event.target.value)" required><option value="|" disabled>Selecciona un modelo</option><option v-for="c in modelOptions" :key="modelKey(c)" :value="modelKey(c)" :disabled="c.units>=5 && (modal!=='edit'||modelKey(selected)!==modelKey(c))">{{c.brand}} {{c.model}} · {{c.units}}/5 unidades · {{money(c.price)}}/día</option></select></label>
          <label>Código / placa *<input v-model="form.plate" required maxlength="20" placeholder="Ej. RENT-026"></label>
          <label>Año *<input v-model.number="form.year" type="number" :max="maxYear" min="1950" required></label>
          <label>Categoría<input :value="form.category" readonly></label>
          <label>Condición<select v-model="form.condition"><option v-for="c in conditions" :key="c">{{c}}</option></select></label>
          <label>Combustible<input :value="form.fuel" readonly></label>
          <label>Transmisión<input :value="form.transmission" readonly></label>
          <label>Color<input v-model="form.color" maxlength="40" placeholder="Ej. Blanco"></label>
          <label>Kilometraje (km) *<input v-model.number="form.mileage" type="number" min="0" max="10000000" step="1" :readonly="form.condition==='0 km'" required></label>
          <label>Tarifa diaria (USD)<input :value="form.price" readonly></label>
          <label>Tarifa diaria (Bs) · automática<input :value="convertedPrice.toFixed(2)" type="text" readonly aria-label="Tarifa en bolivianos calculada"><small class="conversion-note">Tarifa USD × {{rateLabel(exchangeRate)}}. Referencia interna.</small></label>
          <label>Estado<select v-model="form.status"><option>Disponible</option><option>Mantenimiento</option></select></label>
          <label class="full">Notas<textarea v-model="form.notes" rows="3" maxlength="500" placeholder="Observaciones del vehículo"></textarea></label>
        </div>
        <div v-if="error" class="notice error" role="alert">{{error}}</div>
        <div class="modal-actions"><button type="button" class="outline-btn" :disabled="saving" @click="closeModal">Cancelar</button><button type="submit" class="primary-btn" :disabled="saving"><RefreshCw v-if="saving" :size="17" class="spin"/>{{saving?'Guardando…':modal==='edit'?'Guardar cambios':'Registrar vehículo'}}</button></div>
      </form>
      <template v-else-if="modal==='detail'"><div class="detail-name"><span class="vehicle-icon"><CarFront :size="30"/></span><div><h3>{{selected.brand}} {{selected.model}}</h3><span class="vehicle-status" :class="selected.status.toLowerCase()"><i></i>{{selected.status}}</span></div></div><dl class="details"><div><dt>Código / placa</dt><dd>{{selected.plate}}</dd></div><div><dt>Año</dt><dd>{{selected.year}}</dd></div><div><dt>Categoría</dt><dd>{{selected.category}}</dd></div><div><dt>Color</dt><dd>{{selected.color||'Sin especificar'}}</dd></div><div><dt>Kilometraje</dt><dd>{{fmt(selected.mileage)}} km</dd></div><div><dt>Condición</dt><dd>{{selected.condition}}</dd></div><div><dt>Combustible</dt><dd>{{selected.fuel}}</dd></div><div><dt>Transmisión</dt><dd>{{selected.transmission}}</dd></div><div><dt>Tarifa diaria USD</dt><dd>{{money(selected.price)}}</dd></div><div><dt>Tarifa diaria Bs</dt><dd>{{bs(selected.priceBs)}}</dd></div><div class="full"><dt>Notas</dt><dd>{{selected.notes||'Sin observaciones'}}</dd></div></dl><div class="modal-actions"><button class="outline-btn" @click="closeModal">Cerrar</button><button v-if="selected.status==='Disponible'" class="primary-btn" @click="rentalForm={customer:'',days:1};modal='rent'"><KeyRound :size="17"/> Alquilar</button><button v-if="selected.status!=='Alquilado'" class="outline-btn" @click="form={...selected};modal='edit'"><Pencil :size="17"/> Editar</button></div></template>
      <form v-else-if="modal==='rent'" @submit.prevent="startRental">
        <div class="detail-name"><span class="vehicle-icon"><KeyRound :size="25"/></span><div><h3>{{selected.brand}} {{selected.model}}</h3><p>{{selected.plate}} · {{money(selected.price)}} / día · {{bs(selected.priceBs)}} / día</p></div></div>
        <div class="form-grid"><label class="full">Nombre del cliente *<input v-model.trim="rentalForm.customer" required maxlength="100" placeholder="Nombre completo"></label><label>Días de alquiler *<input type="number" v-model.number="rentalForm.days" min="1" max="90" step="1" required></label><label>Devolución prevista<input :value="rentalEnd" readonly></label></div>
        <div class="rental-total"><span>Total acordado (sin cargos adicionales)</span><strong>{{money(rentalTotal)}} · {{bs(rentalTotal*exchangeRate)}}</strong><small>El alquiler comienza hoy. El precio queda registrado al confirmar.</small></div>
        <div v-if="error" class="notice error" role="alert">{{error}}</div><div class="modal-actions"><button type="button" class="outline-btn" @click="closeModal" :disabled="saving">Cancelar</button><button class="primary-btn" type="submit" :disabled="saving"><KeyRound :size="17"/> {{saving?'Registrando…':'Confirmar alquiler'}}</button></div>
      </form>
      <template v-else-if="modal==='return'"><p class="confirmation">¿Registrar la devolución de {{selected.brand}} {{selected.model}} ({{selected.plate}}) de {{selected.customer}}? La unidad quedará disponible y el total acordado se conservará en el historial.</p><div v-if="error" class="notice error" role="alert">{{error}}</div><div class="modal-actions"><button class="outline-btn" @click="closeModal" :disabled="saving">Cancelar</button><button class="primary-btn" @click="returnRental" :disabled="saving">{{saving?'Guardando…':'Confirmar devolución'}}</button></div></template>
      <template v-else><p class="confirmation">{{modal==='delete'?'¿Eliminar '+selected.brand+' '+selected.model+' ('+selected.plate+') del inventario? Esta acción no se puede deshacer.':'Se borrará el historial de este navegador. ¿Deseas continuar?'}}</p><div v-if="error" class="notice error" role="alert">{{error}}</div><div class="modal-actions"><button class="outline-btn" :disabled="saving" @click="closeModal">Cancelar</button><button class="danger-btn" :disabled="saving" @click="modal==='delete'?remove():clearChat()">{{saving?'Eliminando…':modal==='delete'?'Eliminar vehículo':'Limpiar chat'}}</button></div></template>
    </section></div>
  </div>
</template>
