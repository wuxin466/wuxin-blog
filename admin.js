'use strict';
if(top!==self)throw Error('请直接打开后台');
const $=id=>document.getElementById(id),api='https://api.github.com/',path='repos/wuxin466/wuxin-blog/contents/questions.json',letters=[...'ABCD'],keys=['考点','题型','题干',...letters,'答案','解析'];
let secret='',sha='',bank,base,page=0,id='',batch=[],dirty=false,timer,locked=false;
const make=(tag,text)=>{let el=document.createElement(tag);el.textContent=text;return el};
const message=s=>$('msg').textContent=s;
async function request(url,data){
 let res=await fetch(api+url,{method:data?'PUT':'GET',redirect:'error',cache:'no-store',credentials:'omit',headers:{Authorization:'Bearer '+secret,Accept:'application/vnd.github+json',...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(45000)});
 if(!res.ok)throw Error(({401:'令牌无效或已过期',403:'权限不足，请检查仓库范围、Contents 读写权限及 GitHub 使用限额',409:'版本冲突，请先导出草稿，再刷新核对最新版本',422:'提交冲突或文件未通过校验，请导出备份后重新登录'})[res.status]||'GitHub 请求失败 '+res.status);
 return res.json()
}
function kick(){clearTimeout(timer);if(secret)timer=setTimeout(()=>{dirty=false;secret='';location.reload()},1800000)}
for(let event of ['pointerdown','keydown'])document.addEventListener(event,kick)
window.addEventListener('pagehide',()=>{secret='';$('token').value='';$('panel').hidden=true;$('login').hidden=false})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}}
function encode(s){let a=new TextEncoder().encode(s),b='';for(let i=0;i<a.length;i+=8192)b+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(b)}
$('enter').onclick=async()=>{
 message('');secret=$('token').value.trim();$('token').value=''
 if(!/^github_pat_[A-Za-z0-9_]+$/.test(secret)){secret='';return message('请使用 GitHub 细粒度令牌')}
 $('enter').disabled=true
 try{
 let u=await request('user');if(u.id!==231809550||u.login!=='wuxin466')throw Error('此账号没有管理权限')
 let r=await request('repos/wuxin466/wuxin-blog');if(r.owner.id!==u.id||!r.permissions?.admin)throw Error('仓库所有者验证未通过')
 let f=await request(path+'?ref=main');sha=f.sha
 let src=f.content?f:await request('repos/wuxin466/wuxin-blog/git/blobs/'+sha)
 base=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(src.content),c=>c.charCodeAt(0))))
 bank=structuredClone(base);render();kick();$('login').hidden=true;$('panel').hidden=false
 }catch(e){secret='';message(e.message)}finally{$('enter').disabled=false}
}
$('publish').onclick=async()=>{
 if(!dirty||locked||!secret||!confirm($('diff').textContent+'。确认发布给所有访客？'))return
 locked=true;$('panel').inert=true;message('正在提交 GitHub…')
 try{
 const snapshot=structuredClone(bank);snapshot.rev=crypto.randomUUID()
 const data=encode(JSON.stringify(snapshot));if(data.length>5400000)throw Error('题库超过当前发布上限，请导出备份并缩小题库。')
 let r=await request(path,{message:'更新公共题库 · '+snapshot.questions.length+' 题',content:data,branch:'main',sha})
 sha=r.content.sha;base=snapshot;bank=structuredClone(base);render();message('');$('info').textContent='已提交 '+r.commit.sha.slice(0,7)+'。GitHub Pages 部署完成后访客将自动获取更新。'
 }catch(e){message(e.message+'。草稿已保留，可先导出备份。')}finally{locked=false;$('panel').inert=false}
}
function render(){
 const a=bank.questions,orig=new Map(base.questions.map(q=>[q.id,JSON.stringify(q)])),added=a.filter(q=>!orig.has(q.id)).length,changed=a.filter(q=>orig.has(q.id)&&orig.get(q.id)!==JSON.stringify(q)).length,removed=orig.size+added-a.length
 dirty=!!(added+changed+removed);$('publish').disabled=$('discard').disabled=!dirty;$('total').textContent='公共题库 · '+a.length+' 题';$('diff').textContent='新增 '+added+'　修改 '+changed+'　删除 '+removed
 let t=$('query').value.trim().replace(/^#/,''),c=$('chapter').value,k=$('type').value
 let rows=a.filter(q=>(!c||q.c===+c-1)&&(!k||q.kind===k)&&(!t||q.id===t||q.stem.includes(t))).reverse()
 page=Math.max(0,Math.min(page,Math.ceil(rows.length/15)-1));$('list').replaceChildren()
 for(let q of rows.slice(page*15,page*15+15)){
 let d=make('div',''),edit=make('button','编辑'),del=make('button','删除');del.className='red';edit.onclick=()=>openEdit(q)
 del.onclick=()=>{if(confirm('将第 '+q.id+' 题从草稿移除？发布前可撤销全部。')){bank.questions=a.filter(x=>x.id!==q.id);render()}}
 d.append(make('small','#'+q.id+'　'+topics[q.t-1]+' · '+q.kind+' · '+q.level+'　答案 '+q.ans),make('p',q.stem),edit,del);$('list').append(d)
 }
 $('page').textContent='共 '+rows.length+' 题 · 第 '+(page+1)+' 页';$('prev').disabled=!page;$('next').disabled=rows.length<=(page+1)*15
}
$('chapter').add(new Option('全部章节',''));chap.forEach((x,i)=>$('chapter').add(new Option(x,i+1)));topics.forEach((x,i)=>$('topic').add(new Option((i+1)+' · '+x,i+1)))
for(let k of ['chapter','type','query'])$(k).oninput=()=>{page=0;render()}
$('next').onclick=()=>{page++;render()};$('prev').onclick=()=>{page--;render()}
$('discard').onclick=()=>{if(confirm('撤销本次所有未发布的改动？')){bank=structuredClone(base);render()}}
$('exit').onclick=()=>{if(!dirty||confirm('退出将放弃未发布的草稿，继续？')){secret='';dirty=false;location.reload()}}
for(let b of document.querySelectorAll('.cancel'))b.onclick=()=>b.closest('dialog').close()
const clean=x=>String(x??'').trim(),norm=x=>clean(x).replace(/\s/g,'')
function check(row,level='中等'){
 if(row.length!==9)throw Error('应有九列')
 let [num,kind,stem,A,B,C,D,ans,why]=row.map(clean),t=+num,opts=[A,B,C,D]
 kind=kind.replace(/题$/,'');ans=ans.toUpperCase().replace(/[、,，\s]/g,'').split('').sort().join('')
 if(!Number.isInteger(t)||t<1||t>48||!['单选','多选','判断'].includes(kind)||!stem||!why)throw Error('请核对考点、题型、题干和解析')
 if(kind==='判断'){if(opts.some(Boolean))throw Error('判断题选项需留空');opts=[];ans=({'正确':'对','错误':'错','√':'对','×':'错'})[ans]||ans;if(!/^[对错]$/.test(ans))throw Error('判断题答案应为对或错')}
 else if(opts.some(x=>!x)||new Set(opts).size!==4||!/^[ABCD]+$/.test(ans)||new Set(ans).size!==ans.length||(kind==='单选')!==(ans.length===1))throw Error('核对四个选项和答案字母，多选至少两项')
 return {t,c:mapC[t-1],kind,stem,opts,ans,why,level:['基础','中等','强化'].includes(level)?level:'中等'}
}
letters.forEach(k=>{let e=make('input','');e.id=k;e.placeholder=k+' 选项';$('options').append(e)})
$('kind').onchange=()=>$('options').hidden=$('kind').value==='判断'
function openEdit(q){id=q?.id;$('title').textContent=id?'编辑 #'+id:'新增题目';$('topic').value=q?.t||1;$('kind').value=q?.kind||'单选';$('level').value=q?.level||'中等';for(let k of ['stem','why','ans'])$(k).value=q?.[k]||'';letters.forEach((k,i)=>$(k).value=q?.opts[i]||'');$('kind').onchange();$('editor').showModal()}
$('add').onclick=()=>openEdit()
function append(q){bank.questions.push({...q,id:String(bank.next++)})}
function resetList(){page=0;$('query').value=$('chapter').value=$('type').value='';$('info').textContent='草稿已更新，请核对后发布。';render()}
$('apply').onclick=()=>{try{let q=check(['topic','kind','stem',...letters,'ans','why'].map(k=>letters.includes(k)&&$('options').hidden?'':$(k).value),$('level').value)
 if(bank.questions.some(x=>x.id!==id&&norm(x.stem)===norm(q.stem)))throw Error('已有相同题干')
 if(id)Object.assign(bank.questions.find(x=>x.id===id),q);else append(q)
 $('editor').close();resetList()}catch(e){alert(e.message)}}
function download(name,s){let a=make('a','');a.href=URL.createObjectURL(new Blob([s],{type:'application/octet-stream'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
$('template').onclick=()=>download('题目导入模板.csv','\ufeff'+keys.join(',')+'\r\n1,单选,两只相同电阻并联后总电阻为单只的几倍？,0.5,1,2,4,A,两条相同支路分流，总电阻减半。\r\n')
$('guide').onclick=()=>download('考点编号.csv','\ufeff编号,章节,考点\r\n'+topics.map((x,i)=>[i+1,chap[mapC[i]],x].join(',')).join('\r\n'))
$('backup').onclick=()=>download('公共题库草稿.json',JSON.stringify(bank,null,2))
function parse(s){
 s=s.replace(/^\uFEFF/,'').trim()
 if(!s)throw Error('请先选择文件或粘贴表格')
 if(/^[\[{]/.test(s)){let v=JSON.parse(s);return (v.questions||v).map(q=>({row:[q.t,q.kind,q.stem,...letters.map((k,i)=>q.opts?.[i]||''),q.ans,q.why],level:q.level}))}
 let sep=s.split('\n')[0].includes('\t')?'\t':',',rows=[],row=[],f='',quoted=false
 for(let i=0;i<=s.length;i++){
 let x=s[i]??'\n'
 if(x==='"'&&quoted&&s[i+1]==='"'){f+='"';i++}
 else if(x==='"'&&(quoted||!f))quoted=!quoted
 else if(!quoted&&(x===sep||x==='\n')){row.push(f.trim());f='';if(x==='\n'){if(row.some(Boolean))rows.push(row);row=[]}}
 else if(x!=='\r')f+=x
 }
 if(quoted||rows.shift()?.join('|')!==keys.join('|'))throw Error('请按模板保留九列表头，并检查双引号')
 return rows.map(row=>({row}))
}
function resetBatch(){batch=[];$('merge').disabled=true;$('note').textContent=''}
$('bulk').onclick=()=>{resetBatch();$('file').value=$('paste').value='';$('importer').showModal()}
$('paste').oninput=resetBatch
$('file').onchange=async()=>{resetBatch();let f=$('file').files[0];$('paste').value='';if(f){if(f.size>5000000)return alert('文件过大，请分批导入');$('paste').value=await f.text();$('preview').click()}}
$('preview').onclick=()=>{
 resetBatch();let issues=[],seen=new Set(bank.questions.map(q=>norm(q.stem))),skip=0
 try{parse($('paste').value).forEach(({row,level},i)=>{try{let q=check(row,level);if(seen.has(norm(q.stem)))skip++;else{seen.add(norm(q.stem));batch.push(q)}}catch(e){issues.push('数据第 '+(i+1)+' 条 · '+e.message)}})}catch(e){issues.push(e.message)}
 $('note').className=issues.length?'bad':''
 $('note').textContent=['新增 '+batch.length+' 题，重复 '+skip+' 题，错误 '+issues.length+' 条',...issues.slice(0,20),...batch.map(q=>q.t+' · '+q.kind+' · '+q.stem+'　答案 '+q.ans)].join('\n')
 $('merge').disabled=!!issues.length||!batch.length
}
$('merge').onclick=()=>{batch.forEach(append);resetBatch();$('importer').close();resetList()}

