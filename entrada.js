let current=0,cycle,active=!matchMedia('(prefers-reduced-motion:reduce)').matches
function show(n){
 current=(n+fotos.length)%fotos.length
 const [file,date,caption,y]=fotos[current],img=el('slide')
 img.src=file;img.alt=caption;img.style.objectPosition='50% '+y+'%'
 el('date').textContent=String(current+1).padStart(2,'0')+' / '+String(fotos.length).padStart(2,'0')+'　·　'+date
 el('caption').textContent=caption
}
function run(){
 clearInterval(cycle)
 el('auto').textContent=active?'Ⅱ':'▶'
 el('auto').ariaLabel=active?'Pausar slides':'Reproduzir slides'
 if(capaSeishin.hidden&&active&&!el('sec-inicio').hidden&&!document.hidden)cycle=setInterval(()=>show(current+1),6000)
}
el('auto').onclick=()=>{active=!active;run()}
for(const [id,step] of [['ant',-1],['prox',1]])el(id).onclick=()=>{show(current+step);run()}
const capaSeishin=el('intro')
const fundoSeishin=document.querySelectorAll('#welcome>header,#welcome>main,#welcome>footer')
const hideIntro=()=>{
 capaSeishin.hidden=true
 fundoSeishin.forEach(a=>a.inert=false)
 run()
}
if(!location.hash||location.hash==='#inicio')fundoSeishin.forEach(a=>a.inert=true)
capaSeishin.onclick=()=>{
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return hideIntro()
 capaSeishin.classList.add('saindo')
 setTimeout(hideIntro,630)
}
document.addEventListener('visibilitychange',run)
function route(){
 if(location.hash&&location.hash!=='#inicio')hideIntro()
 const [page,id]=location.hash.slice(1).split('/')
 const section=['memorando','lembrancas','pessoas','obrigado','galeria'].includes(page)?page:'inicio'
 if(!stage.hidden||opening)reset()
 for(const key of ['inicio','memorando','lembrancas','pessoas','obrigado','galeria'])el('sec-'+key).hidden=key!==section
 document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+section?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 const item=lembrancas.find(l=>l.id===id)||lembrancas[0]
 el('years').replaceChildren(...lembrancas.map(l=>{const b=document.createElement('button');b.textContent=l.id;b.setAttribute('aria-pressed',l===item);b.onclick=()=>location.hash='lembrancas/'+l.id;b.disabled=lembrancas.length===1;return b}))
 if(item!==selected)selectAlbum(item)
 if(section==='galeria')album(id);else if(el('visor').open)el('visor').close()
 run();scrollTo(0,0)
}
window.onhashchange=route;show(0);route()
