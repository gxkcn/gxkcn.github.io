// Account sessions are independent of the loopback studio's owner flag.
;(()=>{
 const entry=$('#account'), box=$('#members')
 const callback=new URLSearchParams(location.hash.slice(1))
 const recovery=callback.get('type')==='recovery'
 const target=location.origin+location.pathname
 const client=window.supabase.createClient('https://ckgpynbxntosvwbekqzc.supabase.co','sb_publishable_WuNpU84C9QpNJI3wT9xjQw_1GUMd_R_')
 const auth=client.auth
 const titles={login:'登录',signup:'注册账号',forgot:'找回密码',reset:'设置新密码',profile:'个人中心',admin:'用户管理'}
 const errors={invalid_credentials:'邮箱或密码不正确',email_not_confirmed:'请先点击邮箱中的验证链接',over_email_send_rate_limit:'发送过于频繁，请稍后再试',weak_password:'请使用更强的密码',same_password:'请设置与原密码不同的新密码',user_already_exists:'该邮箱已注册'}
 let user,mode
 function sync(next){
  user=next
  entry.title=entry.ariaLabel=user?'个人中心':'登录 / 注册'
  entry.textContent=user?(user.user_metadata.nickname||user.email||'我').slice(0,1).toUpperCase():'登录'
  entry.classList.toggle('signed',!!user)
 }
 const link=(id,text=titles[id])=>'<button type="button" data-view="'+id+'">'+text+'</button>'
 function view(id,notice=''){
  mode=id
  const profile=id==='profile',signup=id==='signup',reset=id==='reset',forgot=id==='forgot'
  const info=user?.user_metadata||{}
  box.innerHTML=`<div class="row"><small>MOSS　/　ACCOUNT</small><button type="button" aria-label="关闭" id="exitAccount">×</button></div>
   <h2>${titles[id]}</h2>
   <form>
   ${
   profile?`<div class="identity"><strong>◎</strong><div><b>${esc(user.email)}</b><small>注册于 ${esc(user.created_at.slice(0,10))}</small></div></div>
   <label>更换头像<input type="file" accept="image/png,image/jpeg,image/webp"></label>
   <label>昵称<input name="nickname" maxlength="24" required pattern=".*\\S.*" value="${esc(info.nickname||user.email.split('@')[0])}"></label>
   <label>个人简介<textarea name="bio" maxlength="200" rows="3">${esc(info.bio)}</textarea></label>`:
   (reset?'':'<label>邮箱<input type="email" name="email" autocomplete="email" required placeholder="you@example.com"></label>')+
   (forgot?'':`<label>${reset?'新密码':'密码'}<input name="password" type="password" autocomplete="${signup||reset?'new':'current'}-password" required ${signup||reset?'minlength="8" placeholder="至少 8 位"':''}></label>`)+
   (signup||reset?'<label>确认密码<input name="repeat" type="password" autocomplete="new-password" required></label>':'')}
   <output role="status"></output>
   ${'<button class="primary pill" type="submit">'+(profile?'保存资料':forgot?'发送重置邮件':reset?'更新密码':titles[id])+'</button>'}
   <div class="row">${profile?link('reset','修改密码')+'<span id="adminLink"></span>'+link('logout','退出登录'):id==='login'?link('signup','注册账号')+link('forgot','忘记密码？'):link(reset?'profile':'login','返回')}</div></form>`
  if(!box.open)box.showModal()
  box.querySelector('#exitAccount').onclick=()=>box.close()
  const form=box.querySelector('form'),out=form.querySelector('output'),f=form.elements
  out.textContent=notice
  if(profile){
   const preview=form.querySelector('strong')
   function avatar(url){
    if(!/^data:image\/jpeg;base64,/.test(url))return
    const img=new Image();img.src=url;preview.replaceChildren(img)
   }
   avatar(info.portrait)
   form.querySelector('[type=file]').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    const submit=form.querySelector('[type=submit]')
    submit.disabled=true
    try{
     if(file.size>8388608||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
     const bitmap=await createImageBitmap(file),s=Math.min(bitmap.width,bitmap.height)
     const canvas=document.createElement('canvas');canvas.width=canvas.height=96
     canvas.getContext('2d').drawImage(bitmap,(bitmap.width-s)/2,(bitmap.height-s)/2,s,s,0,0,96,96)
     bitmap.close()
     form.dataset.avatar=canvas.toDataURL('image/jpeg',.78)
     avatar(form.dataset.avatar);out.textContent='保存后更新头像'
    }catch{out.textContent='请选择 8 MB 以内的 JPG、PNG 或 WebP 图片'}
    finally{submit.disabled=false}
   }
   client.rpc('myweb_is_admin').then(({data,error})=>{
    if(data===true)form.querySelector('#adminLink').innerHTML=link('admin','管理后台')
    if(error)form.querySelector('#adminLink').textContent='管理权限未连接'
   })
  }
  form.onclick=async e=>{
   const go=e.target.dataset.view
   if(!go)return
   if(go==='admin'){box.close();location.hash='admin';return}
   if(go==='logout'){
    const {error}=await auth.signOut({scope:'local'})
    if(error)out.textContent='退出失败，请重试'
    else view('login','已退出登录')
   }else view(go)
  }
  form.onsubmit=async e=>{
   e.preventDefault()

   const password=f.password?.value,email=f.email?.value.trim()
   if(f.repeat&&password!==f.repeat.value){out.textContent='两次输入的密码不一致';return}
   const submit=form.querySelector('[type=submit]')
   submit.disabled=true;out.textContent='正在提交…'
   try{
    const result=profile?await auth.updateUser({data:{nickname:f.nickname.value.trim(),bio:f.bio.value.trim(),...(form.dataset.avatar?{portrait:form.dataset.avatar}:{})}}):
     reset?await auth.updateUser({password}):
     signup?await auth.signUp({email,password,options:{emailRedirectTo:target}}):
     forgot?await auth.resetPasswordForEmail(email,{redirectTo:target}):
     await auth.signInWithPassword({email,password})
    if(result.error)throw result.error
    if(!form.isConnected||!box.open)return
    if(forgot||signup&&!result.data.session)view('login',forgot?'如果账号存在，请查收重置邮件。':'请查收验证邮件，验证后登录。')
    else{
     sync(result.data.user)
     view('profile',profile?'资料已保存':reset?'密码已更新':'登录成功')
    }
   }catch(err){out.textContent=errors[err.code]||err.message||'连接失败，请重试'}
   finally{submit.disabled=false}
  }
 }

// 后台和评论共用会员会话，云端授权由 RPC 与 RLS 校验。
const fields='id,post_id,nickname,body,approved,created_at'
const sections={overview:'数据概览',users:'用户管理',posts:'文章管理',gallery:'画廊管理',tags:'标签管理',comments:'评论管理',settings:'网站设置'}
const glyphs=['compact','me','life','art','tags','dev','sun']
const linkTo=k=>'#admin/'+k
const stamp=d=>new Date(d).toLocaleDateString('zh-CN')
function discussion(post){
 if(post.private||post.demo)return
 const area=document.createElement('section')
 area.className='discussion'
 panel.querySelector('article').append(area)
 area.innerHTML='<h2>评论</h2><div></div>'+(user?'<form><textarea maxlength="1000" rows="3" placeholder="写下你的想法，审核通过后会员可见" required></textarea><button class="pill primary">提交审核</button></form>':'<button class="pill primary">登录后查看和发表评论</button>')
 if(!user){area.querySelector('button').onclick=()=>entry.click();return}
 const list=area.querySelector('div')
 client.from('myweb_comments').select(fields).eq('post_id',post.id).eq('approved',true).order('created_at',{ascending:false}).then(({data,error})=>{
  list.innerHTML=error?'评论加载失败':data.map(c=>'<div><b>'+esc(c.nickname)+'</b> · '+stamp(c.created_at)+'<p>'+esc(c.body)+'</p></div>').join('')||'暂无评论'
 })
 area.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  const [input,btn]=e.target.elements
  if(!input.value.trim()||btn.disabled)return
  btn.disabled=true
  const {error}=await client.from('myweb_comments').insert({post_id:post.id,body:input.value.trim(),nickname:String(user.user_metadata.nickname||'会员').slice(0,24)})
  btn.disabled=false
  if(!error)input.value=''
  toast(error?'提交失败，请重试':'评论已提交，等待审核')
 }
}
let run=0
async function dashboard(tab){
 const seq=++run
 if(!Object.hasOwn(sections,tab))tab='overview'
 const live=()=>seq===run&&current==='admin'
 function gate(msg,action){
  panel.innerHTML='<div class="panel gate"><small>MOSS / ADMIN</small><h2>'+msg+'</h2><div class="row"><a href="#home">返回首页</a><button class="primary pill">'+(user?'重新验证':'登录')+'</button></div></div>'
  panel.querySelector('button').onclick=action
 }
 if(!user)return gate('请先登录管理员账号',()=>entry.click())
 gate('正在验证管理员权限',()=>dashboard(tab))
 const authz=await client.rpc('myweb_is_admin')
 if(!live())return
 if(authz.data!==true)return gate(authz.error?'权限验证失败':'此账号没有后台权限',()=>dashboard(tab))
 const posts=data.posts.filter(p=>p.type!=='sites'),articles=posts.filter(p=>p.type!=='art'),images=posts.filter(p=>p.type==='art')
 const tags=[]
 for(const type of Object.keys(createNames))for(const name of availableTags(type)){
  if(!categories(type).includes(name))tags.push({type,name,count:posts.filter(p=>p.type===type&&customTags(p).includes(name)).length})
 }
 tags.sort((a,b)=>b.count-a.count)
 panel.innerHTML=`<div class="console"><div class="rail panel"><strong>MOSS <small>/ ADMIN</small></strong>
 ${Object.entries(sections).map(([k,v],i)=>'<a href="'+linkTo(k)+'" class="'+(tab===k?'chosen':'')+'">'+icon(glyphs[i])+v+'</a>').join('')}
 <a href="#home">${icon('home')}返回网站</a></div>
 <div class="desk"><div class="row"><h1>${sections[tab]}</h1><small>●　管理员　 /　${owner?'本机编辑':'云端管理'}</small></div>
 <div id="workbench">正在加载…</div></div></div>`
 const root=$('#workbench')
 const local=owner?'':'<p>内容编辑请使用本机管理服务。</p>'
 const action=(k,t)=>'<button class="pill" data-op="'+k+'">'+t+'</button>'
 const thumb=p=>{const src=cover(p);return src?'<img loading="lazy" '+imageAttr(src)+' alt="">':icon(p.type)}
 const postLine=p=>`<div class="record">${thumb(p)}<a href="#${p.type}/${esc(p.id)}">${esc(p.title)}<small>${label[p.type]} · ${esc(p.date)}${p.private?' · 私密':''}</small></a></div>`
 let users=[],comments=[]
 if(['users','overview'].includes(tab)){
  const r=await client.rpc('myweb_members')
  if(!live())return
  users=r.data
  if(!users&&tab==='users'){root.textContent='账号加载失败，请刷新重试';return}
 }
 if(['comments','overview'].includes(tab)){
  const r=await client.from('myweb_comments').select(fields).order('approved').order('created_at',{ascending:false})
  if(!live())return
  comments=r.data
  if(!comments&&tab==='comments'){root.textContent='评论加载失败，请刷新重试';return}
 }
 if(tab==='overview'){
  const counts=[['users','注册会员',users?.length],['posts','文章总数',articles.length],['gallery','画廊作品',images.length],['comments','待审评论',comments?.filter(c=>!c.approved).length]]
  root.innerHTML='<div class="metrics">'+counts.map(([k,v,n])=>'<a class="panel" href="'+linkTo(k)+'">'+icon(glyphs[Object.keys(sections).indexOf(k)])+'<small>'+v+'</small><b>'+(n??'—')+'</b></a>').join('')+'</div><div class="summary"><div class="panel"><div class="row"><h3>最近内容</h3><a href="#admin/posts">管理 →</a></div>'+posts.slice(0,6).map(postLine).join('')+'</div><div class="panel"><h3>栏目分布</h3>'+Object.keys(createNames).map(k=>{
   const n=posts.filter(p=>p.type===k).length
   return '<div class="distribution"><div class="row">'+label[k]+'<b>'+n+'</b></div><i style="width:'+100*n/Math.max(1,posts.length)+'%"></i></div>'
  }).join('')+'</div></div>'
  return
 }
 if(tab==='settings'){
  root.innerHTML=local+'<div class="panel adminSettings"><h3>'+esc(data.name)+'</h3><p>编辑站点资料、管理社交平台，或生成加密静态发布版。</p>'+(owner?action('profile','网站资料')+action('social','社交平台')+action('export','生成发布版'):'')+'<a href="#sites">网站导航 ↗</a><a href="#me">关于我 ↗</a></div>'
  root.onclick=async e=>{
   const k=e.target.dataset.op
   if(!owner)return
   if(k==='profile')edit(data)
   if(k==='social')managePlatforms()
   if(k==='export'&&confirm('重新生成本地 public 发布版？'))try{await api('/publish',{});toast('已生成本地发布版')}catch(err){toast(err.message)}
  }
  return
 }
 const writing=tab==='posts'||tab==='gallery',gallery=tab==='gallery'
 const items={users,posts:articles,gallery:images,tags,comments}[tab]
 const types=[...new Set(items.map(p=>p.type).filter(Boolean))]
 root.innerHTML=(writing||tab==='tags'?local:'')+'<div class="row controls"><input type="search" placeholder="搜索'+sections[tab].slice(0,2)+'…" aria-label="搜索"><select aria-label="筛选"><option value="">全部</option>'+types.map(t=>'<option value="'+t+'">'+label[t]+'</option>').join('')+(tab==='comments'?'<option value="pending">待审核</option><option value="approved">已通过</option>':'')+'</select><small></small>'+(writing&&owner?action('new',gallery?'＋ 上传图片':'＋ 新建文章'):'')+'</div><div class="results '+(gallery?'photos':'')+'"></div>'
 const search=root.querySelector('input'),select=root.querySelector('select'),results=root.querySelector('.results')
 if(!types.length&&tab!=='comments')select.hidden=true
 const findPost=p=>posts.find(a=>a.id===p.post_id)
 function draw(){
  const q=search.value.trim().toLowerCase()
  let count=0
  results.innerHTML=items.map((p,i)=>{
   const type=p.type||(p.approved?'approved':'pending')
   if(select.value&&select.value!==type)return ''
   if(![p.title,p.name,p.email,p.nickname,p.body,p.post_id&&findPost(p)?.title,...(p.tags||[])].join(' ').toLowerCase().includes(q))return ''
   count++
   let body=''
   if(writing)body=postLine(p)+(owner?action('edit','编辑')+action('delete','删除'):'')
   if(tab==='users')body='<div><b>'+esc(p.nickname||'未设置昵称')+'</b><small>'+esc(p.email)+'</small></div><small>'+stamp(p.joined)+' · '+(p.verified?'已验证':'待验证')+'</small><em>'+(p.is_admin?'管理员':'会员')+'</em>'
   if(tab==='tags')body='<div># '+esc(p.name)+'<small>'+label[p.type]+' · '+p.count+' 篇</small></div>'+(owner?action('rename','改名')+action('delete','删除'):'')
   if(tab==='comments')body='<div><small>'+esc(findPost(p)?.title||'原文不可见')+' · '+stamp(p.created_at)+' · '+(p.approved?'已通过':'待审核')+'</small><b>'+esc(p.nickname)+'</b><p>'+esc(p.body)+'</p></div>'+action('approve',p.approved?'撤回':'通过')+action('delete','删除')
   return '<div class="adminItem" data-i="'+i+'">'+body+'</div>'
  }).join('')||'<p>暂无匹配记录</p>'
  root.querySelector('small').textContent=count+' 条'
 }
 search.oninput=select.onchange=draw
 draw()
 root.onclick=async e=>{
  const op=e.target.dataset.op
  if(!op||!live())return
  if(op==='new')return edit({type:gallery?'art':select.value||'dev'})
  const i=Number(e.target.closest('[data-i]').dataset.i),p=items[i]
  if(op==='edit')return edit(p)
  if(op==='delete'&&!confirm(tab==='tags'?'从本栏目 '+p.count+' 篇内容移除标签「'+p.name+'」？':'确定删除'+(p.title?'《'+p.title+'》':'这条评论')+'？'))return
  try{
   if(tab==='comments'){
    const table=client.from('myweb_comments')
    const r=await (op==='delete'?table.delete():table.update({approved:!p.approved})).eq('id',p.id).select('id').single()
    if(r.error)throw Error('评论操作失败，请刷新权限')
    if(op==='delete')items.splice(i,1)
    else p.approved=!p.approved
    draw();return
   }
   if(!owner)return
   let next
   if(tab==='tags'){
    const name=op==='rename'?prompt('新标签名称',p.name)?.trim():''
    if(op==='rename'&&(!name||name===p.name))return
    if(name&&(name.length>24||/[,，]/.test(name)||availableTags(p.type).includes(name)||name==='全部'))return toast('名称重复或格式不正确')
    next=data.posts.map(a=>a.type===p.type&&customTags(a).includes(p.name)?{...a,tags:customTags(a).map(t=>t===p.name?name:t).filter(Boolean)}:a)
   }else next=data.posts.filter(a=>a!==p)
   data=await api('/save',{...data,posts:next})
   if(live())dashboard(tab)
   toast('已保存')
  }catch(err){toast(err.message)}
 }
}
window.openDashboard=dashboard
window.showDiscussion=discussion
function reloadAccountPage(){
 if(current==='admin'||panel.querySelector('article'))render()
}
 entry.onclick=()=>view(user?'profile':'login')
 auth.onAuthStateChange((event,session)=>{
  const previous=user?.id
  sync(session?.user)
  if(previous!==user?.id){
   if(previous&&current==='admin'&&ed.open)ed.close()
   setTimeout(reloadAccountPage,0)
  }
  if(box.open&&previous&&previous!==user?.id)box.close()
  if(event==='PASSWORD_RECOVERY')view('reset')
 })
 auth.getSession().then(({data})=>{
  sync(data.session?.user)
  reloadAccountPage()
  if(recovery&&user&&mode!=='reset')view('reset')
  if(callback.has('error')||recovery&&!user)view('login','链接无效或已过期，请重新申请。')
 })
})()
