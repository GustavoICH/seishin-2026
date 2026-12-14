/* Detector de imagem plana. Coordenadas da referência no intervalo [0,1].
   FAST-9, descritores binários multiescala e homografia por RANSAC. */
(function(G){
let seed=2047
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const pattern=Array.from({length:512},()=> (rand()+rand()-1)*13)
function offsets(w,a){
 let c=Math.cos(a),s=Math.sin(a),p=[]
 for(let i=0;i<pattern.length;i+=2){
  let x=pattern[i],y=pattern[i+1]; p.push(Math.round(x*c-y*s)+w*Math.round(x*s+y*c))
 }return p
}
function gray(rgba,w,h){
 let g=new Uint8Array(w*h),b=g.slice()
 for(let i=0;i<g.length;i++)g[i]=(rgba[4*i]*77+rgba[4*i+1]*150+rgba[4*i+2]*29)>>8
 for(let i=2;i<g.length-2;i++)b[i]=(g[i-2]+4*g[i-1]+6*g[i]+4*g[i+1]+g[i+2])>>4
 for(let i=2*w;i<g.length-2*w;i++)g[i]=(b[i-2*w]+4*b[i-w]+6*b[i]+4*b[i+w]+b[i+2*w])>>4
 return g
}
function points(g,w,h,limit){
 let ring=[-3*w,1-3*w,2-2*w,3-w,3,3+w,2+2*w,1+3*w,3*w,3*w-1,2*w-2,w-3,-3,-3-w,-2-2*w,-1-3*w]
 let q=[],d=12
 for(let y=17;y<h-17;y++)for(let x=17;x<w-17;x++){
  let i=y*w+x,v=g[i]
  if((Math.abs(v-g[i-3])<d&&Math.abs(v-g[i+3])<d)||(Math.abs(v-g[i-w*3])<d&&Math.abs(v-g[i+w*3])<d))continue
  let run=0,best=0,score=0
  for(let k=0;k<24;k++){
   let a=g[i+ring[k&15]]-v
   run=a>d?(run>0?run+1:1):a<-d?(run<0?run-1:-1):0
   best=Math.max(best,Math.abs(run));if(k<16)score+=Math.abs(a)
  }
  if(best>=9)q.push({x,y,i,score})
 }
 q.sort((a,b)=>b.score-a.score)
 let keep=[],mask=new Uint8Array(w*h),r=Math.max(4,Math.round(Math.min(w,h)/52))
 for(let p of q)if(!mask[p.i]){
  keep.push(p);if(keep.length>=limit)break
  for(let i=-r;i<=r;i++)mask.fill(1,p.i+i*w-r,p.i+i*w+r+1)
 }return keep
}
function describe(g,idx,o){
 let f=new Int32Array(4)
 for(let k=0;k<128;k++)if(g[idx+o[k*2]]<g[idx+o[k*2+1]])f[k>>5]|=1<<(k&31)
 return f
}
function bits(a){a-=a>>>1&0x55555555;a=(a&0x33333333)+(a>>>2&0x33333333);return ((a+(a>>>4)&0x0f0f0f0f)*0x01010101)>>>24}
function reference(levels){
 return levels.map(({data,w})=>{
 let g=gray(data,w,w),p=points(g,w,w,165),o=offsets(w,0),f=new Int32Array(4*p.length)
 p.forEach((a,i)=>{f.set(describe(g,a.i,o),4*i);a.x/=w;a.y/=w})
 return {p,f,w,gray:g}
 })
}
function solve(pts){
 let m=Array.from({length:8},()=>new Float64Array(9))
 for(let {x,y,u,v} of pts){
  for(let a of [[x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]])for(let i=0;i<8;i++)for(let j=0;j<9;j++)m[i][j]+=a[i]*a[j]
 }
 for(let i=0;i<8;i++){
  let k=i;for(let j=i+1;j<8;j++)if(Math.abs(m[j][i])>Math.abs(m[k][i]))k=j
  let t=m[i];m[i]=m[k];m[k]=t
  let z=m[i][i];if(Math.abs(z)<1e-10)return null
  for(let j=i;j<9;j++)m[i][j]/=z
  for(let j=0;j<8;j++)if(j!==i){let a=m[j][i];for(let l=i;l<9;l++)m[j][l]-=a*m[i][l]}
 }return m.map(r=>r[8])
}
function project(h,x,y){
 let z=h[6]*x+h[7]*y+1
 return [(h[0]*x+h[1]*y+h[2])/z,(h[3]*x+h[4]*y+h[5])/z]
}
function corners(h){return [[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>project(h,x,y))}
function valid(h,w,height){
 let p=corners(h),len=[]
 for(let i=0;i<4;i++){
  let [x,y]=p[i],[u,v]=p[(i+1)%4],[a,b]=p[(i+2)%4],r=Math.hypot(u-x,v-y)
  if(!Number.isFinite(r)||r<65||r>Math.max(w,height)*1.65||(u-x)*(b-v)-(v-y)*(a-u)<r*r*.35)return false
  len.push(r)
 }return Math.max(...len)<1.85*Math.min(...len)
}
function fit(p,w,height){
 if(p.length<9)return null
 p.sort((a,b)=>a.d-b.d)
 let best=[]
 function near(h,t){return p.filter(({x,y,u,v})=>{let [a,b]=project(h,x,y);return (a-u)**2+(b-v)**2<t})}
 for(let k=0;k<100;k++){
  let q=[],n=Math.min(p.length,9+(k>>2))
  while(q.length<4){let a=p[Math.floor(rand()*n)];if(!q.includes(a))q.push(a)}
  let h=solve(q);if(!h||!valid(h,w,height))continue
  let inliers=near(h,15)
  if(inliers.length>best.length)best=inliers
  if(best.length>32&&k>10)break
 }
 if(best.length<8)return null
 let h=solve(best);if(!h)return null
 for(let i=0;i<2;i++){best=near(h,12);h=solve(best);if(!h)return null}
 let xs=best.map(a=>a.x),ys=best.map(a=>a.y)
 if(best.length<8||Math.max(...xs)-Math.min(...xs)<.28||Math.max(...ys)-Math.min(...ys)<.28||!valid(h,w,height))return null
 return {p:corners(h),n:best.length}
}
function scan(ref,data,w,height,angle=0){
 let g=gray(data,w,height),pts=points(g,w,height,340),best=null
 for(let rot of [angle,angle+.28,angle-.28]){
  let o=offsets(w,rot),desc=pts.map(a=>describe(g,a.i,o)),matches=new Map()
  for(let {p,f} of ref)for(let i=0;i<pts.length;i++){
   let [a,b,c,d]=desc[i],lo=129,hi=129,at=-1
   for(let j=0;j<f.length;j+=4){
    let score=bits(a^f[j])+bits(b^f[j+1])+bits(c^f[j+2])+bits(d^f[j+3])
    if(score<lo){hi=lo;lo=score;at=j>>2}else if(score<hi)hi=score
   }
   if(lo<36&&lo<hi*.83&&(!matches.has(i)||lo<matches.get(i).d))matches.set(i,{x:p[at].x,y:p[at].y,u:pts[i].x,v:pts[i].y,d:lo})
  }
  let h=fit([...matches.values()],w,height)
  if(h&&(!best||h.n>best.n))best=h
  if(best&&best.n>=18)break
 }return best
}
// Refine the plane against patches sampled directly from the original image.
function refine(ref,g,w,p){
 let h=solve(p.map(([u,v],i)=>({x:+(i===1||i===2),y:+(i>1),u,v})))
 if(!h||!valid(h,w,w))return null
 const size=p.reduce((s,[x,y],i)=>s+Math.hypot(x-p[(i+1)%4][0],y-p[(i+1)%4][1]),0)/4
 let level=ref.reduce((a,b)=>Math.abs(a.w-size)<Math.abs(b.w-size)?a:b),L=level.w
 let matches=[],counts=[0,0,0,0]
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  let X=Math.round((i+.5)*L/8),Y=Math.round((j+.5)*L/8),x=X/L,y=Y/L,[u,v]=project(h,x,y)
  if(u<16||v<16||u>w-17||v>w-17)continue
  let a=[],off=[],sum=0,sq=0
  for(let dy=-4;dy<=4;dy+=2)for(let dx=-4;dx<=4;dx+=2){
   let val=level.gray[(Y+dy)*L+X+dx], [xx,yy]=project(h,x+dx/L,y+dy/L)
   a.push(val);sum+=val;sq+=val*val;off.push(Math.round(xx)+w*Math.round(yy))
  }
  let variance=sq-sum*sum/25
  if(variance<1500)continue
  for(let k=0;k<25;k++)a[k]-=sum/25
  function score(dx,dy){
   let b=0,c=0,d=0,z=dx+w*dy
   for(let k=0;k<25;k++){let r=g[off[k]+z];b+=r;c+=r*r;d+=a[k]*r}
   return d/Math.sqrt(variance*Math.max(1,c-b*b/25))
  }
  let best=.8,bx,by
  for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){
   let r=score(dx,dy)-.00035*(dx*dx+dy*dy)
   if(r>best){best=r;bx=dx;by=dy}
  }
  if(bx===undefined)continue
  let peak=score(bx,by),sub=(a,b)=>Math.max(-.5,Math.min(.5,.5*(b-a)/Math.max(.001,2*peak-a-b)))
  matches.push({x,y,u:u+bx+sub(score(bx-1,by),score(bx+1,by)),v:v+by+sub(score(bx,by-1),score(bx,by+1)),d:1-best})
 }
 if(matches.length<14)return null
 let r=fit(matches,w,w)
 if(!r)return null
 h=solve(r.p.map(([u,v],i)=>({x:+(i===1||i===2),y:+(i>1),u,v})))
 for(let tol of [2.4,1.55]){
  if(!h)return null
  let good=matches.filter(({x,y,u,v})=>{let [a,b]=project(h,x,y);return Math.hypot(a-u,b-v)<tol})
  counts.fill(0);good.forEach(({x,y})=>counts[+(x>.5)+2*(y>.5)]++)
  if(good.length<12||Math.min(...counts)<1)return null
  h=solve(good)
 }
 return h&&valid(h,w,w)?{p:corners(h),n:r.n}:null
}
function track(ref,data,w,angle,prev){
 const g=gray(data,w,w)
 if(prev){let a=refine(ref,g,w,prev);if(a)return a}
 const b=scan(ref,data,w,w,angle)
 if(!b)return null
 return refine(ref,g,w,b.p)||(b.n>=16?b:null)
}
G.Seishin={reference,scan,solve,project,track}
})(globalThis)
