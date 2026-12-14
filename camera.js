const el=id=>document.getElementById(id)
const movie=el('movie'),cam=el('cam'),stage=el('stage'),home=el('welcome'),btn=el('start'),statusText=el('status')
let live=null,gen=0,timer=0,ref,locked=false,prev,seen=0,angle=0,hits=0,paused=false,found=false,opening=false
const cv=document.createElement('canvas'),W=404
cv.width=cv.height=W
const ctx=cv.getContext('2d',{willReadFrequently:true})
async function prepare(){
 const img=el('print');await img.decode()
 ref=Seishin.reference([400,340,286,240,202,170,143,120,101].map(w=>{
  const c=document.createElement('canvas');c.width=c.height=w
  const x=c.getContext('2d');x.drawImage(img,0,0,w,w)
  return {w,data:x.getImageData(0,0,w,w).data}
 }))
}
function stop(){
 ++gen;clearTimeout(timer)
 live?.getTracks().forEach(t=>t.stop());cam.srcObject=null;live=null;locked=false;prev=null;angle=0;hits=0;seen=0
 btn.disabled=false;btn.textContent='Abrir câmera';opening=false
}
function reset(){
 stop();movie.pause();movie.controls=false;movie.hidden=true;movie.style.transform=''
 stage.hidden=true;stage.className='';home.hidden=false;paused=false;found=false
 el('play').hidden=el('sound').hidden=true;el('guide').hidden=false
 statusText.textContent='Enquadre a foto inteira'
}
function sync(){
 el('play').textContent=movie.ended?'Rever':movie.paused?'Reproduzir':'Pausar'
 el('sound').textContent=movie.muted?'Ativar som':'Silenciar'
}
async function play(){
 try{await movie.play()}catch(e){
  if(e.name==='NotAllowedError'){movie.muted=true;await movie.play().catch(()=>{})}
 }sync()
}
function fixed(){
 stop();home.hidden=true;stage.hidden=false;stage.className='fixed'
 movie.controls=true;movie.hidden=false;movie.muted=false;play()
}
function onTarget(){
 locked=true;el('guide').hidden=true;movie.hidden=false
 statusText.textContent='Foto reconhecida';el('play').hidden=el('sound').hidden=false
 if(!paused&&!movie.ended)play()
 sync()
}
function position(q){
 const w=stage.clientWidth,h=stage.clientHeight
 const scale=Math.max(w/cam.videoWidth,h/cam.videoHeight)*Math.min(cam.videoWidth,cam.videoHeight)/W
 const m=Seishin.solve(q.map(([u,v],i)=>({x:i===1||i===2?1:0,y:i>1?1:0,u:w/2+(u-W/2)*scale,v:h/2+(v-W/2)*scale})))
 if(!m)return
 movie.style.transform='matrix3d('+[m[0]/400,m[3]/400,0,m[6]/400,m[1]/400,m[4]/400,0,m[7]/400,0,0,1,0,m[2],m[5],0,1].join(',')+')'
}
function loop(g){
 if(g!==gen||!live)return
 if(cam.readyState>=2&&cam.videoWidth){
  const side=Math.min(cam.videoWidth,cam.videoHeight)
  ctx.drawImage(cam,(cam.videoWidth-side)/2,(cam.videoHeight-side)/2,side,side,0,0,W,W)
  const r=Seishin.track(ref,ctx.getImageData(0,0,W,W).data,W,angle,prev)
  const now=performance.now()
  if(r){
   if(prev&&r.n<22&&Math.max(...r.p.map(([x,y],i)=>Math.hypot(prev[i][0]-x,prev[i][1]-y)))>42){prev=null;hits=0;movie.hidden=true;locked=false;movie.pause();timer=setTimeout(()=>loop(g),15);return}
   seen=now;hits++
   angle=Math.atan2(r.p[1][1]-r.p[0][1],r.p[1][0]-r.p[0][0])
   if(prev){
    const change=Math.max(...r.p.map(([x,y],i)=>Math.hypot(prev[i][0]-x,prev[i][1]-y)))
    const f=change>4?.94:change>1.2?.64:.26
    r.p=r.p.map((p,i)=>p.map((n,k)=>n*f+prev[i][k]*(1-f)))
   }
   prev=r.p;position(r.p)
   if(!locked&&hits>=2){found=true;onTarget()}
  }else if(now-seen>170){
   hits=0;prev=null;angle=0
   if(locked){
    locked=false;movie.pause();movie.hidden=true;el('guide').hidden=false
    statusText.textContent='Enquadre a foto de novo';el('play').hidden=el('sound').hidden=true
   }
  }
 }
 timer=setTimeout(()=>loop(g),locked?12:65)
}
btn.onclick=async()=>{
 if(opening)return
 el('error').textContent=''
 if(!isSecureContext||!navigator.mediaDevices?.getUserMedia||location.protocol==='file:'){
  el('error').textContent='Abra a página por HTTPS para usar a câmera. Você também pode assistir sem câmera.';return
 }
 opening=true;btn.disabled=true;btn.textContent='Preparando câmera…'
 const g=++gen
 try{
  const request=navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false})
  // A interação inicial permite iniciar o áudio nos navegadores que exigem um toque.
  movie.muted=false;movie.play().catch(()=>{});movie.pause()
  const stream=await request
  if(gen!==g){stream.getTracks().forEach(t=>t.stop());return}
  live=stream;cam.srcObject=stream;cam.muted=true
  await Promise.all([cam.play(),ref?Promise.resolve():prepare()])
  if(gen!==g)return
  home.hidden=true;stage.hidden=false;loop(g)
 }catch(e){
  if(gen!==g)return
  reset()
  el('error').textContent=e.name==='NotAllowedError'?'Permita o acesso à câmera nas configurações do navegador ou assista sem câmera.':'Não foi possível iniciar a câmera. Tente abrir no Safari ou Chrome, ou assista sem câmera.'
 }
}
el('direct').onclick=el('pin').onclick=fixed
el('back').onclick=reset
el('play').onclick=()=>{paused=!movie.paused;if(paused)movie.pause();else play();sync()}
el('sound').onclick=()=>{movie.muted=!movie.muted;if(movie.paused&&!paused)play();sync()}
movie.onplay=movie.onpause=movie.onended=sync
movie.onerror=()=>{el('error').textContent='O vídeo não carregou. Confira a conexão e tente novamente.';statusText.textContent='Vídeo indisponível'}
window.addEventListener('pagehide',reset)
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(live||opening)reset();else movie.pause()}})

let selected,loading,serial=0
const directButton=el('direct'),launchCamera=btn.onclick
function selectAlbum(item){
 ++serial;loading?.abort();selected=item;ref=null
 if(movie.src.startsWith('blob:'))URL.revokeObjectURL(movie.src)
 movie.removeAttribute('src');movie.load()
 el('title').textContent=item.titulo;el('credit').textContent=item.credito
 el('print').src=el('download').href=el('guide').querySelector('img').src=item.foto
 el('error').textContent='';btn.disabled=directButton.disabled=false;btn.textContent='Abrir câmera'
 if(item.video)movie.src=item.video
}
async function openAlbum(camera){
 const item=selected,id=serial
 if(!movie.getAttribute('src')){
  loading=new AbortController()
  btn.disabled=directButton.disabled=true;el('error').textContent=''
  let bytes=0
  btn.textContent='Carregando vídeo…'
  try{
   const parts=await Promise.all(item.partes.map(async file=>{
    const resp=await fetch(file,{signal:loading.signal})
    if(!resp.ok)throw Error()
    if(!resp.body)return resp.blob()
    const reader=resp.body.getReader(),chunks=[]
    while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);bytes+=value.length;if(id===serial)btn.textContent='Carregando '+Math.floor(bytes/item.bytes*100)+'%'}
    return new Blob(chunks)
   }))
   if(id!==serial)return
   const blob=new Blob(parts,{type:'video/mp4'})
   if(blob.size!==item.bytes)throw Error()
   movie.src=URL.createObjectURL(blob)
  }catch(e){if(id===serial){loading.abort();el('error').textContent='Confira a conexão e tente novamente.'}return}
  finally{if(id===serial){btn.disabled=directButton.disabled=false;btn.textContent='Abrir câmera'}}
 }
 if(id===serial&&!el('sec-lembrancas').hidden)camera?launchCamera():fixed()
}
btn.onclick=()=>openAlbum(true);directButton.onclick=()=>openAlbum(false)
