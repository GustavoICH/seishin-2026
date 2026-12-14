const album=(()=>{
const meses='janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ')
let ano,lista=[],pos=0,x
const mes=el('mes'),visor=el('visor'),img=el('grande')
const data=d=>Number(d.slice(6))+' de '+meses[+d.slice(4,6)-1]
function foto(i){
 pos=(i+lista.length)%lista.length
 const d=lista[pos]
 img.src='dia'+d+'.webp';img.alt='Seishin · '+data(d)+' de '+ano
 el('legenda').textContent=data(d)+' de '+ano+'　·　'+(pos+1)+' / '+lista.length
}
function render(){
 lista=Object.keys(registros).filter(d=>d.startsWith(ano+mes.value)).sort()
 el('contagem').textContent=lista.length?lista.length+(lista.length===1?' registro':' registros')+' · Uma foto por dia':'As primeiras fotos de '+ano+' vão aparecer aqui.'
 el('grade').replaceChildren(...lista.map((d,i)=>{
 const b=document.createElement('button'),pic=new Image(),label=document.createElement('span')
 pic.loading='lazy';pic.alt='';[pic.width,pic.height]=registros[d];pic.src='dia'+d+'.webp'
 label.textContent=data(d);b.append(pic,label);b.ariaLabel='Ampliar foto de '+data(d)
 b.onclick=()=>{foto(i);visor.showModal()};return b
 }))
}
el('antes').onclick=()=>foto(pos-1);el('depois').onclick=()=>foto(pos+1)
el('sair').onclick=()=>visor.close()
visor.onkeydown=e=>{if(e.key==='ArrowLeft')foto(pos-1);if(e.key==='ArrowRight')foto(pos+1)}
img.ontouchstart=e=>x=e.touches.length===1?e.touches[0].clientX:null
img.ontouchend=e=>{let dx=e.changedTouches[0].clientX-x;if(x!==null&&Math.abs(dx)>55)foto(pos+(dx<0?1:-1));x=null}
mes.onchange=render
return id=>{
 if(visor.open)visor.close()
 ano=['2025','2026','2027'].includes(id)?id:'2026'
 document.querySelectorAll('.anos a').forEach(a=>a.textContent===ano?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 mes.replaceChildren(new Option('Todos',''))
 meses.forEach((m,i)=>{const n=String(i+1).padStart(2,'0');if(Object.keys(registros).some(d=>d.startsWith(ano+n)))mes.add(new Option(m,n))})
 el('filtro').hidden=mes.length===1;render()
}
})()
