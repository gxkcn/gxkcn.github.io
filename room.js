(()=>{
const T=THREE,host=document.querySelector('#room'),scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.1,1200)
const links=$('#links')
// 程序星云、恒星和带大气层的行星，共用一张本地画布
let seed=4728
function rand(){return (seed=seed*16807%2147483647)/2147483647}
function cosmos(){
 const cv=document.createElement('canvas'),c=cv.getContext('2d'),w=cv.width=1800,h=cv.height=1080
 const noise=Float32Array.from({length:65536},rand)
 function field(x,y){
  const a=Math.floor(x),b=Math.floor(y),i=(a+b*256)&65535
  let u=x-a,v=y-b;u*=u*(3-2*u);v*=v*(3-2*v)
  return (noise[i]*(1-u)+noise[(i+1)&65535]*u)*(1-v)+(noise[(i+256)&65535]*(1-u)+noise[(i+257)&65535]*u)*v
 }
 function clouds(x,y){
  let v=0
  for(let i=0,a=.51;i<7;i++,a*=.51){v+=a*field(x,y);x=x*2.07+10;y=y*2.07+6}
  return v
 }
 const img=c.createImageData(w,h),d=img.data
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
  const n=clouds(x/320,y/260),m=clouds(x/160+3*n,y/160+n)
  const dust=Math.max(0,m-.23)**2*Math.exp(-(((y+x*.36-750+n*210)/260)**2))
  const gl=Math.exp(-(((x-1200)/710)**2+((y-320)/400)**2))
  const violet=Math.max(0,1-x/970)
  d[i]=3+7*gl+dust*(80+420*violet)
  d[i+1]=7+19*gl+dust*175
  d[i+2]=19+39*gl+dust*410
  d[i+3]=255
 }
 c.putImageData(img,0,0)
 function halo(x,y,r,a,b){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 for(let j=0;j<4700;j++){
  let x=rand()*w,y=rand()*h,r=rand()**8
  c.fillStyle='rgba(212,236,255,'+(.19+rand()*.8)+')';c.fillRect(x,y,.6+r*1.3,.6+r*1.3)
  if(r>.94)halo(x,y,8,'#81dfff99','#407eff00')
  if(r>.994){c.fillStyle='#dafaff99';c.fillRect(x-6,y,13,1);c.fillRect(x,y-6,1,13)}
 }
 cv.className='cosmos';document.querySelector('.sky').append(cv)
}
cosmos()
let renderer
try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"})}catch(e){host.classList.add('offline');document.querySelector('.tools').hidden=true;document.querySelector('.help').hidden=true
 for(let [id,x,y] of [['dev',24,34],['games',17,65],['art',76,34],['life',83,65],['me',50,67],['footprints',50,37]]){
 const link=document.createElement('a');link.className='tag '+id;link.href='#'+id;link.style.cssText='left:'+x+'%;top:'+y+'%';link.innerHTML=icon(id)+label[id];document.querySelector('#links').append(link)}
 return}
host.append(renderer.domElement)
renderer.shadowMap.enabled=false;renderer.shadowMap.type=T.PCFSoftShadowMap
const V=T.Vector3, PI=Math.PI,root=new T.Group();scene.add(root)
const mats={},geo={}
function mat(k){
 if(typeof k!='string')return k
 return mats[k] ||= new T.MeshStandardMaterial({color:k,roughness:.46,metalness:.23})
}
function group(p,x,y,z,a=0){let m=new T.Group();p.add(m);m.position.set(x,y,z);m.rotation.y=a;return m}
function put(p,g,k,x,y,z){let o=new T.Mesh(g,mat(k));p.add(o);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o}
function box(p,x,y,z,w,h,d,k,r=.04){
 r=Math.min(r,w*.49,h*.49,d*.49)
 const key=[w,h,d,r].join()
 if(!geo[key]){
 let n=r>.012?6:1,b=new T.BoxGeometry(w,h,d,n,n,n),pos=b.attributes.position,nor=b.attributes.normal
 if(n>1)for(let i=0;i<pos.count;i++){
 let v=new V().fromBufferAttribute(pos,i),inner=new V(w/2-r,h/2-r,d/2-r)
 for(let a of ['x','y','z'])if(Math.abs(v[a])>.00001){let f=Math.abs(v[a])/(inner[a]+r);v[a]=Math.sign(v[a])*(inner[a]+(f*3-2)*r)}
 let q=v.clone().clamp(inner.clone().negate(),inner),u=v.sub(q).normalize()
 pos.setXYZ(i,...q.addScaledVector(u,r).toArray());nor.setXYZ(i,...u.toArray())
 }
 geo[key]=b}
 return put(p,geo[key],k,x,y,z)
}
function ball(p,x,y,z,a,b,c,k){let m=put(p,geo.ball ||= new T.SphereGeometry(1,22,15),k,x,y,z);m.scale.set(a,b,c);return m}
function cyl(p,x,y,z,r,h,k,b=r){return put(p,geo['c'+[r,h,b]] ||= new T.CylinderGeometry(r,b,h,32),k,x,y,z)}
function rod(p,x,y,z,X,Y,Z,r,k){let a=new V(x,y,z),b=new V(X,Y,Z),m=cyl(p,(x+X)/2,(y+Y)/2,(z+Z)/2,r,a.distanceTo(b),k);m.quaternion.setFromUnitVectors(new V(0,1,0),b.sub(a).normalize());return m}
function ring(p,x,y,z,r,t,k){return put(p,new T.TorusGeometry(r,t,10,40),k,x,y,z)}
function tex(p,x,y,z,w,h,type){let t=new T.CanvasTexture(art(type));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;let m=put(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}),x,y,z);m.castShadow=false;return m}
function glow(k){return new T.MeshBasicMaterial({color:k})}
function paint(fn,w=512,h=256){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
}
function plane(p,x,y,z,w,h,k){return put(p,new T.PlaneGeometry(w,h),k,x,y,z)}
const aura=paint((c,w,h)=>{let g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'#fff');g.addColorStop(.22,'#39ddff85');g.addColorStop(1,'#1866ff00');c.fillStyle=g;c.fillRect(0,0,w,h)},256,256)
aura.blending=T.AdditiveBlending
function flare(p,x,y,z,w,h=w){return plane(p,x,y,z,w,h,aura)}
// 远景缓慢掠过，近景星尘随深度加速。左右镜像平铺让星云循环时没有跳变。
const skyCanvas=document.querySelector('.cosmos'),skyCtx=skyCanvas.getContext('2d')
const space=document.createElement('canvas')
space.width=skyCanvas.width;space.height=skyCanvas.height
space.getContext('2d').drawImage(skyCanvas,0,0)
const dust=Array.from({length:410},()=>{
 const depth=rand()**3
 return {x:rand(),y:rand(),v:26+depth*360,len:1.25+depth**3*34,alpha:.23+.56*rand(),size:.64+depth*.82}
})
let travel=0
function moveSky(dt,k){
 const w=skyCanvas.width,h=skyCanvas.height
 travel+=dt*(.54+.46*k)
 const offset=travel*12%(2*w)
 const x=offset<w?offset:offset-2*w
 skyCtx.drawImage(space,x,0)
 skyCtx.save()
 skyCtx.translate(x+(x<0?2*w:0),0)
 skyCtx.scale(-1,1)
 skyCtx.drawImage(space,0,0)
 skyCtx.restore()
 for(const star of dust){
  const px=(star.x*(w+80)+travel*star.v)%(w+80)-40,py=star.y*h
  if(star.len>4){
   const g=skyCtx.createLinearGradient(px-star.len,0,px,0)
   g.addColorStop(0,'#509eff00');g.addColorStop(1,'#8bdcffb0')
   skyCtx.fillStyle=g
  }else skyCtx.fillStyle='#c7edff'
  skyCtx.globalAlpha=star.alpha
  skyCtx.fillRect(px-star.len,py,star.len,star.size)
  skyCtx.fillStyle='#efffff';skyCtx.fillRect(px,py,star.size,star.size)
 }
 skyCtx.globalAlpha=1
}
const thrusters=[]

const sun=new T.DirectionalLight(0xccefff,2.5);sun.position.set(-5,9,3);scene.add(sun)
const fill=new T.HemisphereLight(0x9acfff,0x344381,1.25);scene.add(fill)
const back=new T.DirectionalLight(0x657dff,3);back.position.set(3,3,-6);scene.add(back)
const hull=group(root,0,0,0),cab=group(root,0,0,0)
const steel='#30445c',white='#d2e2f2',trim='#111c32',dark='#050916',orange='#ff6326',cyan=glow('#73f8ff'),amber=glow('#ffad51'),blue=glow('#2583ff'),ice=glow('#e5ffff')
function light(p,x,y,z,col,intensity,r){let l=new T.PointLight(col,intensity,r);p.add(l);l.position.set(x,y,z);return l}
light(cab,-3,2,0,0x17caff,30,7);light(cab,3,1,1,0xff8234,18,7)
const anchors=[],picks=[]
function hot(k,m,x,y,z){
 m.traverse(o=>{if(o.isMesh){picks.push(o);o.userData.link=k}})
 let a=document.createElement('a');a.className='tag '+k;a.href='#'+k;a.innerHTML=icon(k)+label[k];links.append(a)
 anchors.push({a,pt:new V(x,y,z)})
}
function monitor(p,x,y,z,w,h,k){
 let o=group(p,x,y,z)
 box(o,0,0,0,w+.16,h+.16,.16,dark,.075)
 plane(o,0,0,.085,w,h,k)
 box(o,0,-h/2-.048,.084,w*.28,.018,.01,cyan)
 return o
}
function screen(title,color='#47ddff'){
 return paint((c,w,h)=>{
 c.fillStyle='#071629';c.fillRect(0,0,w,h)
 c.fillStyle=color;c.font='bold 23px monospace';c.fillText('▰ '+title,20,35)
 c.font='16px monospace';c.fillText('01 / SYS',397,33)
 for(let i=0;i<39;i++){
 c.fillStyle=color+'26';c.fillRect(22+i*12,55,1,176)
 c.fillStyle=color;c.fillRect(22+i*12,218-rand()*50,7,52*rand())
 }
 for(let i=0;i<7;i++){c.fillStyle=i%2?'#fff':color;c.fillRect(20+24*(i%3),58+i*13,40+rand()*140,5)}
 c.strokeStyle=color;c.lineWidth=3
 for(let r of [18,43,62]){c.beginPath();c.arc(386,125,r,.1,6.1);c.stroke()}
 },512,256)
}

// 弧形观察窗下方的行星晨昏线
const horizon=paint((c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h)
 for(const [a,k] of [[0,'#0055ff00'],[.25,'#1b74ff30'],[.39,'#62ccffbf'],[.427,'#ecffff'],[.445,'#53c6ff'],[.5,'#1272d4'],[.69,'#0c3069'],[1,'#02081a']])g.addColorStop(a,k)
 for(let i=0;i<w;i++){
  const y=Math.pow((i-w/2)/w,2)*h*1.4
  c.save();c.translate(0,y);c.fillStyle=g;c.fillRect(i,0,1,h);c.restore()
 }
 for(let i=0;i<7800;i++){
  const x=rand()*w,y=h*(.45+rand()*.35+Math.pow((x-w/2)/w,2)*1.4)
  c.fillStyle='rgba(185,226,255,'+rand()*.12+')';c.fillRect(x,y,rand()*23,rand()*3)
 }
},2048,512)
plane(cab,0,-3.1,-16,43,10,horizon).rotation.z=.105
flare(cab,-4.8,-2.59,-15.8,7,6)
flare(cab,-4.8,-2.59,-15.7,13,.29)
function display(kind){
 return paint((c,w,h)=>{
 const game=kind==='ARCADE',artwork=kind==='GALLERY',log=kind==='JOURNAL'
 const color=log?'#ffb469':game?'#bc9bff':'#4deaff'
 const g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,artwork?'#391d74':game?'#190f43':'#031024')
 g.addColorStop(1,artwork?'#ffae73':game?'#522076':'#0d3153')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 function line(x,y,X,Y,k,l=1){c.strokeStyle=k;c.lineWidth=l;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 function txt(s,x,y,n,k){c.font='bold '+n+'px monospace';c.fillStyle=k;c.fillText(s,x,y)}
 function arc(x,y,r,k,a=0,b=6.29,l=1){c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=k;c.lineWidth=l;c.stroke()}
 if(artwork){
  for(let i=0;i<120;i++){c.fillStyle='white';c.fillRect(rand()*w,rand()*165,1+rand(),2)}
  c.fillStyle='#ffe193';c.beginPath();c.arc(411,139,73,0,7);c.fill()
  for(let j=0;j<5;j++){
   c.fillStyle=['#d46299','#983f86','#482663','#231947','#0a1031'][j]
   c.beginPath();c.moveTo(0,h)
   for(let x=0;x<=w+10;x+=10)c.lineTo(x,165+j*33+Math.sin(x/53+j*4)*20+Math.sin(x/28)*12+rand()*14)
   c.lineTo(w,h);c.fill()
  }
  for(let x=0;x<w;x+=5){
   const y=277+Math.sin(x*.013)*27+rand()*33
   c.beginPath();c.moveTo(x,y);c.lineTo(x+9,h);c.lineTo(x-9,h);c.fill()
  }
 }else if(game){
  for(let i=-20;i<=20;i++)line(320+i*6,180,320+i*68,360,color,2)
  for(let i=0;i<14;i++)line(0,180+i*i,640,180+i*i,color)
  txt('S T A R',169,114,66,'#f797f5');txt('R A C E',168,177,66,'#fff')
  txt('▶   START',239,253,32,'#56ffff')
 }else if(log){
  txt('LOG / 01',42,137,53,'#ffbd72')
  for(let j=0;j<5;j++)line(46,184+j*24,160+rand()*147,184+j*24,'#e6f0ff',6)
  for(let i=0;i<48;i++){const y=Math.sin(i*.29)*Math.sin(i*.09)*104;line(350+i*5,180-y,350+i*5,180+y,color,3)}
 }else{
  for(let j=0;j<12;j++){
   txt(String(j+1).padStart(2,'0'),25,92+j*19,14,'#639ac9')
   let x=60+(j%4)*18
   for(let i=0;i<4;i++){const n=20+rand()*47;line(x,86+j*19,x+n,86+j*19,[color,'#cc89fa','#e8f7ff','#ffaf64'][(i+j)%4],6);x+=n+8}
  }
  for(let i=0;i<60;i++)arc(481,172,93,color,i*.105,i*.105+.037,i%5?6:14)
  arc(481,172,74,'#1674b1',0,6.29,3);arc(481,172,74,color,.6,4.79,6)
  txt('〈/〉',424,188,42,'white')
  for(let i=0;i<68;i++)line(374+i*3.3,320,374+i*3.3,319-rand()*38,color,2)
 }
 txt('◆  '+kind,24,39,21,'#ffffff');txt('NOVA  /  01',481,38,18,color)
 line(21,53,619,53,'#97eaff70')
 },640,360)
}
for(let s of [-1,1]){
 // 头顶弧形加强梁
 const rail=group(cab,0,0,-2.28)
 for(let i=0;i<8;i++){
  const a=.2+i*.136,x=5.31*Math.cos(a)*s,y=3.61*Math.sin(a)-.09
  let m=group(rail,x,y,0);m.rotation.z=Math.atan2(3.61*Math.cos(a),-s*5.31*Math.sin(a))
  box(m,0,0,0,.95,.49,.68,dark)
  box(m,0,0,.36,.72,.38,.09,steel)
  box(m,0,-s*.1,.42,.61,.045,.03,i===2?amber:cyan)
 }
 const arm=group(cab,s*2.73,2.52,-1.8);arm.rotation.z=-s*.17
 box(arm,0,0,0,2.22,.48,.54,trim)
 box(arm,0,0,.28,2.1,.37,.04,dark)
 for(let j=0;j<11;j++)box(arm,-.9+j*.18,0,.31,.124,.21,.05,j<2?amber:j%3?steel:cyan)
 for(let j=0;j<3;j++){
  const x=s*(5.36-j*.14)
  rod(cab,x,2.85,-1.65,x,-1.72,1.6,.057,j===1?blue:trim)
 }
}
const canopy=group(cab,0,2.74,-2.35)
box(canopy,0,0,0,3.62,.58,.47,trim,.16)
box(canopy,0,-.02,.24,3.38,.43,.07,dark)
plane(canopy,0,-.02,.286,3.26,.36,paint((c,w,h)=>{
 c.fillStyle='#7befff';c.font='bold 30px monospace';c.fillText('M O S S     /     0 1',147,55)
 for(let i=0;i<6;i++)for(let x of [12,526])c.fillRect(x+i*14,31,8,25)
},620,82))

// 驾驶舱，主观察窗和舷侧承力框
// 连续承压壳从观察窗延伸至后隔舱，镜头沿中央通道移动
const aft=16, span=aft+3.75, midZ=aft-span/2
box(cab,0,-3.1,midZ,12,.42,span,trim,0)
box(cab,0,3.76,midZ,12,.34,span,trim,0)
box(cab,0,.32,aft,12,7,.32,dark)
for(let i=-4;i<=4;i++){
 box(cab,i*1.4,-2.86,midZ,1.37,.09,span,steel)
 if(Math.abs(i)===1)box(cab,i*1.4,-2.804,midZ,.044,.02,span,cyan)
}
// 后段横梁、灯槽和防滑踏板
for(let z of [3.6,6.6,9.6,12.6,15.6]){
 box(cab,0,3.47,z,11.5,.24,.32,dark)
 box(cab,0,3.34,z,2.6,.04,.13,steel)
 box(cab,0,3.31,z,1.9,.018,.065,ice)
 box(cab,0,-2.81,z,11.5,.012,.046,trim,0)
 for(let side of [-1,1]){
  box(cab,side*5.38,.3,z,.48,6.5,.32,trim)
  for(let y of [-2.21,2.98]){
   const brace=box(cab,side*4.88,y,z,.38,2.18,.34,trim)
   brace.rotation.z=side*Math.sign(y)*.8
   const strip=box(cab,side*4.71,y-Math.sign(y)*.17,z,.05,1.14,.14,blue)
   strip.rotation.z=brace.rotation.z
  }
  box(cab,side*5.32,-1.87,z-1.5,.45,.77,2.9,trim)
  box(cab,side*5.08,-1.72,z-1.5,.03,.048,2.36,blue)
  for(let j=0;j<3;j++)box(cab,side*1.72,-2.8,z-.15-j*.13,.31,.02,.05,j===0?amber:trim,0)
 }
}
box(cab,0,-1.89,-3.3,12,2.6,.53,trim)
box(cab,0,3.78,-3.3,13,1,.7,trim)
for(let s of [-1,1]){
 const side=group(cab,s*5.8,0,0)
 box(side,0,0,midZ,.32,7.5,span,dark,0)
 for(let i=0;i<13;i++){
 box(side,-s*.2,0,i*1.5-3,.25,6.2,1.42,steel)
 box(side,-s*.36,.6,i*1.5-3,.16,3.2,1.17,trim)
 box(side,-s*.46,.6,i*1.5-3,.06,2.8,.1,i===2?amber:cyan)
 }
 for(let [x,y,r,w] of [[4.8,1.38,.55,.36],[5.5,0,.06,.52],[2.92,1.4,.26,.13]]){
 const post=group(cab,x*s,y,-3);post.rotation.z=s*r
 box(post,0,0,0,w,4.7,.5,trim)
 box(post,0,0,.26,w*.53,4.5,.07,steel)
 if(w>.2)box(post,0,0,.31,.045,3.4,.04,cyan)
 }
 box(cab,s*3,3.19,-2.7,6,.32,.64,steel)
 box(cab,s*2.9,3,-2.58,4.5,.063,.14,ice)
 flare(cab,s*2.9,2.95,-2.43,5,.55)
 for(let z of [-2.9,s<0?-1.05:.2,3.45]){
 const arch=group(cab,s*4.85,2.65,z);arch.rotation.z=s*.77
 box(arch,0,0,0,.47,3.2,.36,trim)
 box(arch,0,0,.2,.16,2.3,.03,white)
 }
}

for(let x of [-3.2,-1.6,1.6,3.2]){
 box(cab,x,3.53,midZ,.64,.13,span,steel)
 box(cab,x,3.44,midZ,.23,.05,span,cyan)
}
// 操作台
for(let s of [-1,0,1]){
 const desk=group(cab,s*3.46,-1.1,s?-.78:-1.62,-s*.48)
 box(desk,0,-.96,0,3.42,1.7,1.62,trim,.15)
 box(desk,0,0,0,3.63,.26,1.94,white,.1)
 box(desk,0,-.17,.9,3.5,.1,.06,blue)
 box(desk,0,-.15,.95,3.1,.033,.03,ice)
 for(let x of [-1.24,1.24]){
 box(desk,x,-.95,.83,.41,1.4,.14,steel)
 for(let j=0;j<5;j++)box(desk,x,-.5-j*.14,.91,.32,.076,.03,j===0?amber:dark)
 }
 const keys=group(desk,0,.21,.42);keys.rotation.x=-1.31
 box(keys,0,0,0,3.28,.92,.12,dark)
 for(let i=0;i<18;i++)for(let j=0;j<3;j++)box(keys,-1.48+i*.174,-.25+j*.25,.08,.135,.145,.05,[steel,cyan,trim,steel,blue,amber,steel][Math.floor(rand()*7)],0)
 plane(keys,0,0,.12,1.28,.83,screen('NAV'))
 if(s){
 box(desk,0,.88,-.55,.35,1.5,.25,trim)
 let m=monitor(desk,0,1.17,-.43,2.85,1.62,display(s<0?'DEV CONSOLE':'GALLERY'))
 hot(s<0?'dev':'art',m,3.48*s,1.4,-1.1)
 const pod=group(cab,s*3.64,-1.79,1.12,-s*.45)
 box(pod,0,0,0,2.7,1.8,1.48,trim,.18)
 box(pod,0,.91,0,2.68,.1,1.44,steel)
 for(let i=-1;i<=1;i++){
 box(pod,i*.77,-.06,.75,.7,1.22,.08,dark)
 box(pod,i*.77,.33,.81,.42,.052,.025,i===0?amber:cyan)
 }
 let pad=monitor(pod,0,1.28,0,1.84,1,display(s<0?'ARCADE':'JOURNAL'))
 pad.rotation.x=-.65
 hot(s<0?'games':'life',pad,s*3.52,-1.26,2.04)
 }
}
// 全息导航球
const orb=group(cab,0,.56,-1.8)
for(let i=0;i<4;i++)cyl(orb,0,-1.38+i*.074,0,.88-i*.07,.08,[dark,cyan,steel,trim][i])
const globeNav=put(orb,new T.IcosahedronGeometry(.69,2),new T.MeshBasicMaterial({color:0x52eeff,wireframe:true,transparent:true,opacity:.48}),0,-.32,0)
for(let i=0;i<2;i++){let r=ring(orb,0,-.32,0,.86+i*.15,.012,i?blue:cyan);r.rotation.x=1.24;r.rotation.y=i?.42:-.32}
flare(orb,0,-.32,0,2.7);hot('footprints',orb,0,1.46,-1.8)
// 侧面控制台
for(let s of [-1,1]){
 const p=group(cab,s*3.64,-1.79,1.12,-s*.45)
 box(p,0,-.5,.834,1.15,.029,.042,blue)
 for(let j=-1;j<2;j++){
  for(let i=0;i<5;i++)box(p,j*.77,-.31+i*.102,.817,.53,.04,.04,steel,0)
  box(p,j*.77,.27,.84,.44,.078,.045,j===0?amber:cyan)
 }
 for(let i=0;i<4;i++){
  const x=(i-1.5)*.42
  const dial=group(p,x,.87,.77);dial.rotation.x=-.25
  ring(dial,0,0,0,.115,.023,i===0?amber:cyan)
  ball(dial,0,0,.022,.1,.1,.08,trim)
 }
 flare(p,0,-.5,.89,1.6,.18)
}
// 伊娃的悬浮底座
const dock=group(cab,0,-2.79,1.04)
cyl(dock,0,.077,0,.82,.15,trim,.91)
cyl(dock,0,.166,0,.76,.043,cyan)
cyl(dock,0,.206,0,.71,.052,dark)
for(const r of [.41,.56])ring(dock,0,.236,0,r,.012,blue).rotation.x=Math.PI/2
flare(dock,0,.238,0,1.49,.47)
const eve=group(cab,0,-1.213,1.04)
const ceramic=new T.MeshStandardMaterial({color:0xf8fbff,roughness:.235,metalness:.06,emissive:0x45516a,emissiveIntensity:.64})
function shell(p,profile,depth,material){
 const path=new T.SplineCurve(profile.map(([r,y])=>new T.Vector2(r,y)))
 const mesh=put(p,new T.LatheGeometry(path.getPoints(48),64),material,0,0,0)
 mesh.scale.z=depth
 return mesh
}
shell(eve,[[0,-1.16],[.118,-1.12],[.252,-.94],[.39,-.61],[.48,-.228],[.493,-.038],[.472,0],[.34,.013],[0,.013]],.85,ceramic)
const head=group(eve,0,.491,0)
// 面罩和眼睛沿头部曲面铺开
const headProfile=new T.SplineCurve([[0,-.419],[.24,-.382],[.462,-.266],[.558,-.115],[.552,.055],[.47,.24],[.308,.386],[.15,.444],[0,.46]].map(a=>new T.Vector2(...a)))
const cap=put(head,new T.LatheGeometry(headProfile.getPoints(80),80),ceramic,0,0,0)
cap.scale.z=.927
const face=paint((c,w,h)=>{
 const glass=c.createRadialGradient(224,52,10,264,173,270)
 glass.addColorStop(0,'#24334c');glass.addColorStop(.54,'#071124');glass.addColorStop(1,'#01030a')
 c.fillStyle=glass;c.fillRect(0,0,w,h)
 for(let s of [-1,1]){
  c.save();c.translate(w/2+s*108,132);c.rotate(s*.1)
  c.shadowColor='#008dff';c.shadowBlur=31;c.fillStyle='#50caff'
  c.beginPath();c.moveTo(-64,24);c.bezierCurveTo(-60,-63,52,-70,64,24);c.quadraticCurveTo(0,-26,-64,24);c.fill();c.fill()
  c.clip();c.shadowBlur=0;c.fillStyle='#bdf9ff'
  for(let y=-55;y<35;y+=4)c.fillRect(-68,y,136,2)
  c.restore()
 }
 c.fillStyle='#b2dcff21';c.beginPath();c.ellipse(141,53,59,10,-.27,0,Math.PI*2);c.fill()
},512,256)
face.transparent=false;face.depthWrite=true
const vertices=[],uvs=[],tri=[]
for(let j=0;j<=48;j++){
 const v=j/48,q=headProfile.getPoint(.242+v*.38)
 const half=1.016*Math.pow(Math.max(0,1-Math.pow(Math.abs(2*v-1),2.42)),.47)
 for(let i=0;i<=64;i++){
  const u=i/64,a=(2*u-1)*half,r=q.x+.006
  vertices.push(Math.sin(a)*r,q.y,Math.cos(a)*r*.927);uvs.push(u,.5+(v-.5));uvs[uvs.length-2]=.5+(u-.5)*half
  const n=j*65+i
  if(i&&j)tri.push(n-66,n-65,n,n-66,n,n-1)
 }
}
const visor=new T.BufferGeometry()
visor.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
visor.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
visor.setIndex(tri)
put(head,visor,face,0,0,0)
const fins=[]
for(const s of [-1,1]){
 const joint=group(eve,.497*s,-.136,0)
 shell(joint,[[0,-.696],[.072,-.613],[.128,-.36],[.132,-.146],[.09,.006],[0,.046]],1.12,ceramic)
 joint.rotation.x=-.23
 fins.push(joint)
}
function floatEve(t){
 eve.position.y=-1.213+.054*Math.sin(.0021*t)
 eve.rotation.y=.115*Math.sin(.001*t)
 head.rotation.y=.209*Math.sin(.001*t+.46)
 head.rotation.x=-.25+.041*Math.cos(.00135*t)
 head.rotation.z=.075*Math.sin(.0016*t+.4)
 fins[0].rotation.z=-.39+.084*Math.sin(.0021*t)
 fins[1].rotation.z=.39-.084*Math.sin(.0021*t)
}
hot('me',eve,0,-2.52,1.04)

// 横向截面放样。各站依次为纵向位置、腹线、背线、半宽。
const pearl='#cbdceb',silver='#889fba',ink='#101c30',carbon='#26374e',fire='#ff5421'
function loft(parent,rows,k){
 const pts=[],faces=[],profile=[[0,1],[.59,.95],[.96,.54],[1,.07],[.94,-.48],[.58,-.9],[0,-1],[-.58,-.9],[-.94,-.48],[-1,.07],[-.96,.54],[-.59,.95]]
 const n=profile.length
 rows.forEach(([x,b,t,r],i)=>{
  profile.forEach(([z,v],j)=>{
   pts.push(x,(b+t+(t-b)*v)*.5,r*z)
   const a=i*n+j,d=i*n+(j+1)%n
   if(i)faces.push(a-n,d-n,a,d-n,d,a)
  })
 })
 const end=(rows.length-1)*n
 for(let i=1;i<n-1;i++)faces.push(0,i+1,i,end,end+i,end+i+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(faces);g.computeVertexNormals()
 const m=mat(k).clone();m.side=T.DoubleSide;m.flatShading=true
 return put(parent,g,m,0,0,0)
}
function armor(p,z,h,points,k,r=.08){
 const outline=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 const g=new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:true,bevelSegments:2,bevelThickness:r,bevelSize:r,steps:1})
 return put(p,g,k,0,0,z)
}
function drawMark(c,lettering,stripe){
 c.fillStyle=lettering;c.font='900 italic 99px Arial';c.save();c.letterSpacing='28px';c.fillText('MOSS',13,125,410);c.restore()
 c.font='bold 33px monospace';c.fillText('NJ 071702051108',18,184,402)
 c.fillStyle=stripe;c.fillRect(18,207,402,11)
}
const mark=paint(()=>{})
const exhaustRing=glow('#2583ff'),exhaustLight=glow('#73f8ff')
const plumeEdge={value:new T.Color()},plumeCenter={value:new T.Color()}
const exhaustGlow=paint(c=>{
 const g=c.createRadialGradient(128,128,0,128,128,128)
 g.addColorStop(0,'#fff');g.addColorStop(.22,'#ffffff85');g.addColorStop(1,'#ffffff00')
 c.fillStyle=g;c.fillRect(0,0,256,256)
},256,256)
exhaustGlow.blending=T.AdditiveBlending
loft(hull,[[-30,-.9,-.64,.25],[-27,-1.73,.1,2],[-18,-2.94,1.68,4.05],[-6,-3.9,3.66,5.3],[6,-4,3.99,5.65],[16,-3.1,3.3,4.3],[22,-2,2,3]],carbon)
loft(hull,[[-29,-.85,-.38,.56],[-24,-1.2,1,2.86],[-15,-1.2,2.12,4.28],[-8,-.3,2.37,4.85]],pearl)
loft(hull,[[-21,1.07,1.63,2.15],[-14,.64,3.76,3.89],[-9,.75,4.34,4.14],[-5,1,4.37,4.26]],ink)
loft(hull,[[-14,3.55,3.84,2.78],[-8,3.42,4.91,3.52],[3,2.85,5.3,4.3],[14,1.6,3.9,3.91],[20,1,2.89,3]],pearl)
loft(hull,[[-21,-2.52,-1.4,2.62],[-11,-4.1,-2.16,4.3],[6,-4.7,-2.28,4.97],[18,-3.1,-1.88,3.3]],silver)
function nozzle(p,x,r,len){
 const engine=group(p,x,0,0)
 function drum(dx,a,b,k){let m=cyl(engine,dx,0,0,r*a,b,k);m.rotation.z=-Math.PI/2}
 drum(0,1,2,ink)
 for(let j=0;j<6;j++)drum(.63*j,.96-j*.04,.56,[carbon,silver,ink,exhaustRing,carbon,trim][j])
 drum(3.5,.71,.48,exhaustLight);drum(3.82,.57,.24,ice)
const plume=new T.ShaderMaterial({
  uniforms:{phase:{value:0},power:{value:0},plumeEdge,plumeCenter},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
  varying vec2 st;
  uniform float phase,power;
  uniform vec3 plumeEdge,plumeCenter;
  void main(){
   float x=st.x, u=phase-6.2*x;
   float ripple=sin(7.0*u)+.45*sin(14.0*u+4.0*x);
   float y=abs(2.0*st.y-1.0+x*.033*ripple);
   float radius=(.38-.32*x)*(1.0+.09*ripple+.1*sin(18.0*x-3.0*phase));
   float d=y/radius;
   float pulse=.82+.18*cos(u*4.5);
   float core=exp(-d*d*3.7)*smoothstep(.0,.7,1.-x)*pulse;
   float flame=exp(-d*d)*(.82+.18*ripple);
   float halo=exp(-d*d*.24);
   vec3 rgb=plumeEdge*halo+plumeCenter*flame+vec3(1.,.98,.84)*core;
   gl_FragColor=vec4(rgb,power*(1.-smoothstep(.04,1.,x))*(1.-smoothstep(.45,.99,y))*min(1.,halo*2.5));
  }`
 })
 const jet=group(engine,3.82,0,0)
 for(const a of [0,Math.PI/2])plane(jet,len/2,0,0,len,2.95*r,plume).rotation.x=a
 const halo=plane(engine,5,0,.2,15,7,exhaustGlow)
 thrusters.push({jet,halo,phase:thrusters.length*2.13})


}
nozzle(hull,21,2.65,16)
for(let s of [-1,1]){
 const flank=group(hull,0,0,0);flank.scale.z=s
 armor(flank,3.85,.5,[[-18,1],[-14.1,3.03],[-8,3.57],[-10,1.65]],ink)
 armor(flank,4.42,.04,[[-16.4,1.6],[-13.8,2.77],[-8.76,3.29],[-10.12,2.4]],glow('#409bc6'))
 armor(flank,4.52,.05,[[-15.6,1.96],[-13.81,2.76],[-9.15,3.25],[-13.6,2.58]],cyan,.01)
 armor(flank,4,.55,[[-21,-1.56],[-17,.89],[-8,1.78],[-3,4.52],[8,4.23],[3,-.41],[-13,-1.9]],pearl)
 armor(flank,4.6,.06,[[-20,-1.48],[-14,.24],[-8,.67],[-10,.04]],fire)
 armor(flank,4.69,.03,[[-8.9,1.63],[-7.84,1.72],[-2.98,4.37],[-4.1,4.28]],fire)
 armor(flank,4.58,.29,[[-7,1.35],[-2.31,3.93],[8,3.63],[4,.58],[-8.9,-.34]],ink)
 
 armor(flank,4.86,.48,[[-12,-1.1],[-6,1.14],[3,1.18],[8,3.45],[11,-1.69],[0,-3.7],[-7,-3.4]],pearl)
 plane(flank,-3.25,-1.13,5.47,6.2,3.1,mark)
 armor(flank,5.37,.08,[[-8,-2.95],[5,-2.85],[8,-2.29],[4,-3.48],[-6,-3.49]],fire)
 for(let j=0;j<4;j++)box(flank,1+j*.61,-1,5.46,.32,1.7,.13,carbon).rotation.z=-.46
 // 后掠翼、分离式发动机与翼尖航灯
 armor(flank,1.25,1.1,[[1,3.9],[11,6],[20,10.45],[22,10.52],[17,3.61],[12,2.6]],white)
 armor(flank,2.47,.05,[[9,5.33],[20,10.25],[21.72,10.37],[16,6.95]],fire)
 armor(flank,2.48,.07,[[12,4.54],[19.8,8.8],[16.7,4.4]],ink)
 armor(flank,2.5,.1,[[6,-2.94],[14,-3],[21,-8.1],[18.9,-8.13]],silver)
 armor(flank,2.72,.04,[[14,-4.3],[18.8,-6.9],[17.1,-6.7]],fire)
 const wing=armor(flank,0,1,[[1,0],[12,8],[17,9.7],[17,7],[15,0]],silver)
 wing.rotation.x=1.75
 const pod=group(flank,0,.68,8.5)
 loft(pod,[[2,-.3,.27,.24],[7,-1.85,1.98,1.84],[13,-2.19,2.58,2.41],[20,-1.73,1.94,1.85]],ink)
 armor(pod,1.63,.8,[[3,-.17],[9,1.84],[15,2.25],[19,1.73],[16.1,.05],[10,.13]],white)
 armor(pod,1.79,.62,[[5,-.75],[10,-.27],[16,-.39],[18.6,-1.34],[12,-2.12]],silver)
 armor(pod,2.54,.05,[[4.8,.22],[10,1.68],[14.81,2.02],[12,1.29]],fire)
 for(let j=0;j<5;j++)box(pod,13.1+j*.73,.9,2.55,.32,.86,.09,ink).rotation.z=-.54
 box(pod,12,-.12,2.53,7,.12,.15,cyan)
 nozzle(pod,19.88,1.81,12)
 ball(flank,21.65,10.48,2.4,.23,.13,.21,cyan);flare(flank,21.68,10.49,2.61,2.4)
}

for(const side of [-1,1]){
 const panel=group(hull,0,0,0);panel.scale.z=side
 armor(panel,5.64,.03,[[-7.7,1.32],[-2.3,3.71],[6.1,3.55],[4.5,1.41]],ink)
 for(let i=0;i<9;i++){
  box(panel,-4.5+1.03*i,2.23,5.77,.79,.46,.13,i===6?amber:cyan)
 }
 for(let i=0;i<3;i++)box(panel,-10.8+i*.47,-.18,5.07,.2,.68,.1,ink).rotation.z=-.6
 box(panel,1,-3.37,5.52,5.41,.086,.06,cyan)
}
// 左舷顶轨上的 MOSS 光学单元。机臂绕垂直轴承小幅巡航。
function mountMoss(){
 const ivory='#f2f1e9',alloy='#aab2bc',graphite='#262b36',rubber='#0c101a'
 const base=group(cab,-4.52,3.55,.16,.57)
 base.scale.setScalar(.78)
 const swivel=group(base,0,-.4,0)
 function cable(p,pts,r){
  const path=new T.CatmullRomCurve3(pts.map(a=>new V(...a)))
  put(p,new T.TubeGeometry(path,20,r,7,false),rubber,0,0,0)
 }
 function disk(p,x,y,z,r,h,k){
  const o=cyl(p,x,y,z,r,h,k);o.rotation.x=Math.PI/2;return o
 }
 function panel(p,z,d,points,k){return armor(p,z,d,points,k,.014)}
 box(base,0,-.039,0,1.38,.16,1.04,graphite)
 panel(base,-.43,.86,[[-.59,-.1],[.59,-.1],[.59,-.31],[.45,-.44],[-.4,-.44],[-.59,-.3]],ivory)
 for(let x of [-.46,.46])disk(base,x,-.23,.45,.034,.016,graphite)
 for(let i=-3;i<=3;i++)box(base,i*.05,-.265,.451,.022,.059,.013,graphite,0)
 cable(base,[[-.47,-.38,0],[-.59,-.89,.08],[-.33,-.93,.11],[-.2,-.72,.1]],.022)
 cyl(swivel,0,-.12,0,.228,.19,graphite)
 cyl(swivel,0,-.38,0,.26,.43,ivory)
 box(swivel,.53,-.37,0,1.06,.32,.34,ivory)
 box(swivel,.57,-.37,.181,.51,.17,.035,alloy)
 cyl(swivel,1,-.4,0,.205,.44,ivory)
 box(swivel,1,-1.13,0,.32,1.22,.36,alloy)
 for(let j=0;j<5;j++)box(swivel,1,-.645-j*.042,0,.348,.026,.38,graphite,.007)
 box(swivel,1,-.91,0,.36,.16,.394,'#f4b620')
 for(let j=-2;j<=2;j++)box(swivel,1+j*.071,-.91,.202,.038,.166,.013,graphite,0).rotation.z=-.39
 box(swivel,1.04,-1.34,0,.31,.63,.397,ivory)
 box(swivel,.79,-1.77,0,.91,.34,.475,ivory)
 box(swivel,.92,-1.98,0,.4,.12,.36,graphite)
 box(swivel,.83,-1.76,.244,.5,.18,.023,alloy)
 const head=group(swivel,0,-1.54,0)
 box(head,0,.83,0,.28,.27,.28,graphite)
 box(head,0,-.04,0,1.01,1.61,.72,alloy,.088)
 box(head,0,.012,.325,.96,1.46,.135,graphite)
 panel(head,.39,.063,[[-.47,.47],[-.22,.739],[.459,.739],[.459,.159],[.387,.07],[.387,-.53],[.47,-.63],[.47,-.7],[-.47,-.7]],ivory)
 box(head,-.251,-.375,.475,.26,.556,.031,graphite,.013)
 for(let j=0;j<5;j++)box(head,-.25,-.61+j*.11,.498,.21,.023,.02,alloy,.005)
 box(head,.171,-.438,.472,.29,.35,.037,graphite)
 plane(head,.17,-.43,.496,.252,.117,paint(c=>{c.fillStyle='#c5d3da';c.font='bold 112px monospace';c.fillText('H05',21,120)},256,160))
 plane(head,.084,.668,.471,.37,.058,paint(c=>{c.fillStyle='#92261a';c.font='bold 49px monospace';c.fillText('MOSS   /   01',5,52)},408,64))
 panel(head,.474,.035,[[-.152,.29],[.008,.492],[.39,.612],[.312,.207],[.2,.067],[-.056,.067]],graphite)
 const lens=group(head,.08,.263,.523)
 for(const [z,r,k] of [[0,.266,alloy],[.037,.241,rubber],[.077,.207,carbon],[.112,.183,rubber],[.14,.119,silver],[.16,.099,graphite]])disk(lens,0,0,z,r,.04,k)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  disk(lens,.212*Math.cos(a),.212*Math.sin(a),.095,.015,.014,ivory)
 }
 ring(lens,0,0,.184,.079,.015,glow('#ff1627'))
 ball(lens,0,0,.185,.064,.064,.029,glow('#c50411'))
 ball(lens,0,0,.213,.029,.029,.013,glow('#fff2d6'))
 const red=aura.clone();red.color.set('#ff1009');red.opacity=.94
 plane(lens,0,0,.234,.75,.75,red)
 const beacon=light(lens,0,0,.285,0xff0011,.38,.78)
 box(head,-.415,.254,.515,.306,.3,.164,ivory)
 disk(head,-.44,.254,.603,.111,.035,graphite)
 disk(head,-.44,.254,.63,.076,.022,glow('#ff891a'))
 box(head,-.44,.254,.65,.116,.039,.015,ice)
 for(const [x,y] of [[-.095,.563],[.002,.552],[.36,.557],[-.399,-.63],[.322,-.62],[.32,-.175]])disk(head,x,y,.487,.022,.025,carbon)
 box(head,-.026,-.86,.081,.556,.104,.47,graphite)
 box(head,.436,-.87,.055,.166,.32,.24,alloy).rotation.z=.55
 for(let i=0;i<2;i++)cable(head,[[-.31,-.804,.145],[-.18,-1.058-i*.055,.24],[.179,-1.049,.319],[.222,-.801,.334]],.017)
 return t=>{
  swivel.rotation.y=.135*Math.sin(t*.00068)
  beacon.intensity=.4+.13*Math.sin(t*.003)
 }
}
const scanMoss=mountMoss()


const ray=new T.Raycaster(),clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const homeZoom=1.27
let settle,target=homeZoom,dist=homeZoom,yaw=0,pitch=0,drag,external=true,previous=0
// 两台镜头分别拍摄完整驾驶舱和船体，切换时叠化，避免镜头穿过隔舱
const outerCamera=camera.clone(),edgeSun=new T.DirectionalLight(0xffe4be,1.65)
edgeSun.position.set(-2,3,5);scene.add(edgeSun)
const bridgeView=new T.WebGLRenderTarget(1,1,{samples:2})
const overlay=new T.Scene(),flatCamera=new T.OrthographicCamera(-1,1,1,-1,0,2)
const blend=new T.MeshBasicMaterial({map:bridgeView.texture,transparent:true,depthTest:false,depthWrite:false})
overlay.add(new T.Mesh(new T.PlaneGeometry(2,2),blend))
function renderFlight(fade){
 cab.visible=fade<1;hull.visible=edgeSun.visible=false
 if(!fade){renderer.render(scene,camera);return}
 if(cab.visible){
  bridgeView.setSize(renderer.domElement.width,renderer.domElement.height)
  renderer.setRenderTarget(bridgeView)
  renderer.render(scene,camera)
  renderer.setRenderTarget(null)
 }
 cab.visible=false;hull.visible=edgeSun.visible=true
 renderer.render(scene,outerCamera)
 if(fade<1){
  blend.opacity=1-fade
  renderer.autoClear=false
  renderer.render(overlay,flatCamera)
  renderer.autoClear=true
 }
}
function hit(e){
 if(dist>.16)return
 ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera)
 return ray.intersectObjects(picks,false)[0]?.object.userData.link
}
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
addEventListener('resize',resize);resize()
// Keep the default exterior at 1 and extend its exponential zoom by 10x.
const maxZoom=1+Math.log(10)/Math.log(1/.18)
function zoom(step){
 target=clamp(target+step,-.13,maxZoom)
 clearTimeout(settle)
 settle=setTimeout(()=>{if(target>.16&&target<.45)target=step>0?.46:.14},230)
}
host.onwheel=e=>{e.preventDefault();zoom(clamp(e.deltaY*(e.deltaMode?18:1)*.0014,-.23,.23))}
host.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,yaw,pitch};host.setPointerCapture(e.pointerId)}
host.onpointermove=e=>{
 if(!drag){host.style.cursor=hit(e)?'pointer':'grab';return}
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>4)drag.moved=true
 if(drag.moved){yaw=clamp(drag.yaw-dx*.004,-.46,.46);pitch=clamp(drag.pitch+dy*.003,-.23,.32)}
}
host.onpointerup=e=>{if(drag&&!drag.moved){let id=hit(e);if(id)location.hash=id}drag=null}
host.onpointercancel=()=>drag=null
$('#less').onclick=()=>zoom(.48)
$('#more').onclick=()=>zoom(-.48)
$('#tags').onclick=()=>{links.hidden=!links.hidden;$('#tags').classList.toggle('on',links.hidden)}
$('#reset').onclick=()=>{target=homeZoom;yaw=pitch=0}
const mode=$('#flight')
mode.textContent='返回驾驶舱'
mode.onclick=()=>{target=target>.39?0:homeZoom;yaw=pitch=0}
const liveries={
 orbit:['轨道白',pearl,fire,silver,white,'#73f8ff','#12233d'],
 eclipse:['曜黑金','#273147','#ffbe48','#52637a','#39465b','#ffdc89','#ffe3a9'],
 polar:['冰川蓝','#389aff','#e6ffff','#3757af','#95ddff','#74fbff','#071b46'],
 comet:['赤焰红','#ff3946','#ffdb97','#7d2039','#fff2de','#ffcd75','#fff7da'],
 mist:['星云紫','#9163ef','#ff83ca','#453881','#ddc7ff','#f1acff','#ffffff'],
 jade:['青玉绿','#39cfae','#eeff92','#146677','#afffea','#95ffcc','#062939']
}
const flames={
 ion:['离子蓝','#0d36ff','#0aa6fa'],
 sun:['日冕橙','#ff3904','#ffb31a'],
 nova:['脉冲紫','#7022ff','#ee6bff'],
 rose:['玫瑰红','#fa073e','#ff6199'],
 mint:['极光绿','#00c071','#66ffd6'],
 frost:['星尘白','#8199c2','#eaffff']
}

const finish=()=>({body:Object.hasOwn(liveries,data.ship?.body)?data.ship.body:'orbit',flame:Object.hasOwn(flames,data.ship?.flame)?data.ship.flame:'ion'})
// 仅复制船壳的可变材质，避免修改舱内和伊娃的共用颜色。
const surfaces=new Map(),slots=[pearl,fire,silver,white,'#73f8ff']
hull.traverse(o=>{
 if(!o.isMesh||!o.material.color||o.material.map)return
 const source=o.material,index=slots.indexOf('#'+source.color.getHexString())
 if(index<0)return
 if(!surfaces.has(source))surfaces.set(source,{material:source.clone(),index})
 o.material=surfaces.get(source).material
})
function repaint({body,flame}){
 const [, ...colors]=liveries[body]
 for(const {material,index} of surfaces.values())material.color.set(colors[index])
 const canvas=mark.map.image,c=canvas.getContext('2d')
 c.clearRect(0,0,canvas.width,canvas.height)
 drawMark(c,colors[5],colors[1])
 mark.map.needsUpdate=true
 const [,rim,inner]=flames[flame]
 exhaustRing.color.set(rim);exhaustLight.color.set(inner)
 plumeEdge.value.setStyle(rim,T.LinearSRGBColorSpace)
 plumeCenter.value.setStyle(inner,T.LinearSRGBColorSpace)
 exhaustGlow.color.set(inner)
}
repaint(finish())
const paintButton=document.createElement('button')
paintButton.id='paintShip';paintButton.title='飞船配色';paintButton.setAttribute('aria-label','飞船配色')
paintButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3a9 9 0 1 0 0 18c4 0-2-6 4-6h2c6 0 3-12-6-12Z"/><circle cx="7" cy="12" r=".8"/><circle cx="10" cy="8" r=".8"/><circle cx="15" cy="8" r=".8"/></svg>'
mode.before(paintButton)
const studio=document.createElement('dialog')
studio.id='shipStudio';studio.setAttribute('aria-label','飞船配色')
document.body.append(studio)
function swatches(key,title,list){
 return '<div role="group" aria-label="'+title+'"><b>'+title+'</b>'+Object.entries(list).map(([id,[name,a,b]])=>
 '<button data-part="'+key+'" data-id="'+id+'" style="--base:'+a+';--stripe:'+b+'"><i></i>'+name+'</button>').join('')+'</div>'
}
studio.innerHTML='<footer><strong>飞船配色</strong><button id="factory">恢复默认</button><button id="discard">取消</button><button id="applyShip">保存</button></footer>'+
 swatches('body','船身',liveries)+swatches('flame','喷焰',flames)+'<small role="alert"></small>'
let draft
function preview(next){
 draft=next
 repaint(next)
 for(const b of studio.querySelectorAll('[data-part]'))b.setAttribute('aria-pressed',String(next[b.dataset.part]===b.dataset.id))
}
paintButton.onclick=()=>{
 if(!owner)return
 clearTimeout(settle);target=1;yaw=pitch=0
 studio.querySelector('small').textContent=''
 preview(finish());studio.showModal()
}
studio.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>preview({...draft,[b.dataset.part]:b.dataset.id}))
$('#factory').onclick=()=>preview({body:'orbit',flame:'ion'})
$('#discard').onclick=()=>studio.close()
studio.onclose=()=>repaint(finish())
studio.oncancel=e=>{if($('#applyShip').disabled)e.preventDefault()}
$('#applyShip').onclick=async()=>{
 const buttons=studio.querySelectorAll('button')
 buttons.forEach(b=>b.disabled=true)
 try{
  data=await api('/save',{...data,ship:draft})
  studio.close();toast('飞船配色已保存')
 }catch(e){studio.querySelector('small').textContent=e.message}
 finally{buttons.forEach(b=>b.disabled=false)}
}


function help(){$('.help').innerHTML=icon('mouse')+(innerWidth<760?'滑动旋转 · 点按切换视角':external?'拖动旋转　/　滚轮拉近进入驾驶舱':'拖动旋转　/　滚轮拉远查看飞船')}
addEventListener('resize',help);help()
function lighting(){const night=document.body.classList.contains('night');fill.intensity=night?.68:1.25;sun.intensity=night?1.32:2.5}
addEventListener('light',lighting);lighting()
function frame(t){
 requestAnimationFrame(frame)
 if($('#home').hidden||t-previous<30)return
 const delta=Math.min(80,t-previous);previous=t
 dist+=(target-dist)*(1-Math.exp(-delta*.007))
 if(Math.abs(target-dist)<.0005)dist=target
 const wide=camera.aspect,k=clamp(dist,0,1),small=innerWidth<700
 const fade=T.MathUtils.smoothstep(dist,.16,.4)
 const travel=clamp(dist,-.13,.36)
 const distance=Math.max(9.55,Math.min(11.5,13.9/wide))*Math.exp(travel*.95)
 // 横竖屏都在舱内取景，宽度不足时扩大视野，不向后穿墙
 camera.fov=2*Math.atan(Math.tan(22*PI/180)*Math.max(1,13.9/(11.5*wide)))*180/PI
 camera.updateProjectionMatrix()
 const eyeX=3.95*Math.sin(yaw*2.65),eyeY=1.52+pitch*(pitch>0?4:8)
 camera.position.set(eyeX,eyeY,Math.min(14.8,Math.sqrt(distance*distance-eyeX*eyeX-eyeY*eyeY)))
 camera.lookAt(0,0,0);camera.updateMatrixWorld()
 if(fade>0){
  const angle=yaw-.215*k,tilt=.16+pitch+.055*k
  const end=Math.max(62,115/wide)
  outerCamera.far=end*10+100
  outerCamera.zoom=studio.open?.83:1
  if(studio.open)outerCamera.setViewOffset(innerWidth,innerHeight,0,Math.min(87,innerHeight*.12),innerWidth,innerHeight)
  else if(outerCamera.view?.enabled)outerCamera.clearViewOffset()
  outerCamera.aspect=wide;outerCamera.updateProjectionMatrix()
  outerCamera.position.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt)).multiplyScalar(end*Math.pow(.18,1-dist))
  outerCamera.lookAt(0,0,0)
 }
 root.rotation.z=-.06*k*fade+Math.sin(t*.00045)*.005
 root.position.x=-2.75*k*fade;root.position.y=Math.sin(t*.0008)*(.025+k*.33)
 scanMoss(t)
 floatEve(t)
 globeNav.rotation.y=t*.00024
 moveSky(delta*.001,k)
 if(fade>0)for(const {jet,halo,phase} of thrusters){
  const time=t*.001+phase
  const pulse=.105*Math.sin(time*5.6)+.048*Math.sin(time*13.3)+.03*Math.cos(time*22)
  jet.scale.set(1+pulse,.98+pulse*.52,.98+pulse*.52)
  const uniforms=jet.children[0].material.uniforms
  uniforms.phase.value=time
  uniforms.power.value=fade*(1+pulse)
  halo.scale.set(1+pulse,1+pulse*.65,1)
 }
 if(external!==(target>.39)){external=!external;help();mode.textContent=external?'返回驾驶舱':'切换至舱外'}
 const busy=[]
 for(let {a,pt} of anchors){
  const v=pt.clone().project(camera)
  let x=clamp((v.x+1)*innerWidth/2,small?43:68,innerWidth-(small?43:68)),y=(1-v.y)*innerHeight/2
  if(a.classList.contains('dev')&&wide<1.42)y+=small?20:25
  if(a.classList.contains('me')){
   if(small)y+=18
   else if(y>innerHeight-124){x+=Math.min(164,innerWidth*.17);y-=86}
  }
  a.hidden=dist>.16||y<(innerWidth<=850?118:91)||y>innerHeight-88||busy.some(b=>Math.abs(b.x-x)<(small?87:132)&&Math.abs(b.y-y)<45)
  if(!a.hidden){a.style.left=x+'px';a.style.top=y+'px';busy.push({x,y})}
 }
 renderFlight(fade)
}
requestAnimationFrame(frame)
})()