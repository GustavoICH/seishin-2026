(()=>{
const base='Alexandre|Bruno|Camila|Carol|Danilo|Fernando|Geovana|Gustavo Ichiba|Julia|Leonardo|Lincon|Lorena|Malu|Natália|Nathália|Paola|Pedro|Rodrigo Sakurada|Samuel|Sayuri|Thalinni'.split('|')
const key='seishin-lista-2026-v1',form=el('formNome'),nome=el('nome'),notice=el('aviso')
let people=base.slice(),edit=-1
try{const a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a)&&a.every(x=>typeof x==='string'))people=a}catch{}
function cancel(){edit=-1;nome.value='';el('salvar').textContent='Adicionar';el('cancelar').hidden=true}
function draw(){
 people.sort((a,b)=>a.localeCompare(b,'pt-BR'))
 const extra=people.filter(x=>!base.includes(x)),missing=base.filter(x=>!people.includes(x)),dirty=extra.length+missing.length
 el('total').textContent=people.length+' nomes em ordem alfabética'+(dirty?' · Versão neste aparelho':'')
 el('lista').replaceChildren(...people.map((name,i)=>{
 const row=document.createElement('li'),label=document.createElement('span')
 label.textContent=name;row.append(label)
 for(const [text,action] of [['Editar',()=>{edit=i;nome.value=name;el('salvar').textContent='Salvar';el('cancelar').hidden=false;nome.focus()}],['Remover',()=>{if(confirm('Remover '+name+' da lista local?')){people.splice(i,1);save()}}]]){
 const b=document.createElement('button');b.textContent=text;b.ariaLabel=text+' '+name;b.onclick=action;row.append(b)}
 return row}))
 el('pedido').hidden=!dirty
 el('pedido').href='https://github.com/GustavoICH/seishin-2026/issues/new?title=Lista+Seishin+2026&body='+encodeURIComponent('Incluir ou corrigir para '+(extra.join(', ')||'—')+'\nRemover ou substituir '+(missing.join(', ')||'—'))
}
function save(){cancel();draw();try{localStorage.setItem(key,JSON.stringify(people));notice.textContent='Lista salva neste navegador.'}catch{notice.textContent='Mudança válida apenas nesta sessão.'}}
form.onsubmit=e=>{e.preventDefault();const s=nome.value.trim().replace(/\s+/g,' ')
 if(!/^[\p{L}\p{M} .’'-]+$/u.test(s)||!/[\p{L}]/u.test(s)){notice.textContent='Digite um nome válido.';return}
 if(people.some((a,i)=>i!==edit&&a.localeCompare(s,'pt-BR',{sensitivity:'base'})===0)){notice.textContent='Esse nome já está na lista.';return}
 if(edit<0)people.push(s);else people[edit]=s;save()}
el('cancelar').onclick=cancel
el('restaurar').onclick=()=>{if(confirm('Descartar as alterações locais?')){people=base.slice();save()}}
draw()
})()
