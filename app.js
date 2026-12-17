const DB_NAME='project-pack-offline',DB_VERSION=1;let db,activeJob=null,photoBlob=null;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
function openDB(){return new Promise((resolve,reject)=>{let r=indexedDB.open(DB_NAME,DB_VERSION);r.onupgradeneeded=()=>{let d=r.result;['jobs','units','chambers','items','crates','photos','snags','audit'].forEach(n=>{if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:'id',autoIncrement:true})})};r.onsuccess=()=>{db=r.result;resolve()};r.onerror=()=>reject(r.error)})}
function all(store){return new Promise((res,rej)=>{let r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function add(store,obj){return new Promise((res,rej)=>{let tx=db.transaction(store,'readwrite'),r=tx.objectStore(store).add(obj);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function put(store,obj){return new Promise((res,rej)=>{let tx=db.transaction(store,'readwrite'),r=tx.objectStore(store).put(obj);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function toast(t){let e=$('#toast');e.textContent=t;e.style.display='block';setTimeout(()=>e.style.display='none',2600)}
function showTab(id){$$('.page').forEach(x=>x.classList.toggle('active',x.id===id));$$('#tabs button').forEach(x=>x.classList.toggle('active',x.dataset.tab===id));if(id==='jobs')renderJobs();if(id==='items')renderItems();if(id==='crates')renderCrates();if(id==='snags')renderSnags();if(id==='backup'){}}
$('#tabs').onclick=e=>{let b=e.target.closest('button[data-tab]');if(b)showTab(b.dataset.tab)};
function showForm(id){$('#'+id).classList.remove('hidden')}function hideForms(){$$('form').forEach(f=>{if(f.id.endsWith('Form'))f.classList.add('hidden')})}
$$('.cancel').forEach(b=>b.onclick=hideForms);
$('#newJobBtn').onclick=()=>showForm('jobForm');
$('#jobForm').onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target);await add('jobs',{job_no:f.get('job_no'),customer:f.get('customer'),destination:f.get('destination'),lead:f.get('lead'),date:f.get('date'),status:'DRAFT',created:new Date().toISOString()});e.target.reset();hideForms();toast('Job created');renderJobs()};
async function renderJobs(){let jobs=await all('jobs'),items=await all('items'),crates=await all('crates');$('#jobList').innerHTML=jobs.length?jobs.map(j=>`<div class="card"><div class="row"><h3>${esc(j.job_no)}</h3><span class="tag">${esc(j.status)}</span></div><div class="meta">${esc(j.customer||'No customer')} · ${esc(j.destination||'No destination')}</div><div class="detailgrid" style="margin-top:12px"><div class="detailbox"><small>Items</small><b>${items.filter(i=>i.job===j.id).length}</b></div><div class="detailbox"><small>Crates</small><b>${crates.filter(c=>c.job===j.id).length}</b></div></div><div class="actions"><button class="secondary" onclick="openJob(${j.id})">Open job</button><button class="secondary" onclick="openPhoto(${j.id})">Add photos</button></div></div>`).join(''):'<div class="empty">No jobs yet. Create your first test job.</div>'}
window.openJob=async id=>{activeJob=id;let j=(await all('jobs')).find(x=>x.id===id);let items=(await all('items')).filter(x=>x.job===id);let crates=(await all('crates')).filter(x=>x.job===id);let photos=(await all('photos')).filter(x=>x.job===id);$('#jobDetail').classList.remove('hidden');$('#jobDetail').innerHTML=`<div class="panel"><div class="row"><div><h2>${esc(j.job_no)}</h2><p>${esc(j.customer||'')} · ${esc(j.destination||'')}</p></div><button class="secondary" onclick="$('#jobDetail').classList.add('hidden')">Close</button></div><div class="detailgrid"><div class="detailbox"><small>Tracked items</small><b>${items.length}</b></div><div class="detailbox"><small>Crates</small><b>${crates.length}</b></div><div class="detailbox"><small>Packed / verified</small><b>${items.filter(i=>['PACKED','VERIFIED'].includes(i.status)).length}</b></div><div class="detailbox"><small>Photos</small><b>${photos.length}</b></div></div><div class="actions"><button class="primary" onclick="openPhoto(${id})">Take inspection photo</button><button class="secondary" onclick="showTab('items')">Add item</button><button class="secondary" onclick="showTab('crates')">Add crate</button></div><h3 style="margin-top:18px">Items</h3>${items.map(i=>`<div class="card"><b>${esc(i.tag)}</b> · ${esc(i.description||'')} <span class="tag">${esc(i.status)}</span></div>`).join('')||'<p>No items yet.</p>'}<h3 style="margin-top:18px">Photographs</h3><div class="cards">${photos.map(p=>`<div class="card"><span class="tag">${esc(p.stage)}</span><div class="meta">${new Date(p.created).toLocaleString()}</div><img class="preview" src="${p.url}" alt="Inspection photograph"><button class="secondary" onclick="downloadPhoto(${p.id})">Save photo</button></div>`).join('')||'<p>No photos yet.</p>'}</div></div>`;};
$('#newItemBtn').onclick=async()=>{await fillSelects();showForm('itemForm')};
async function fillSelects(){let jobs=await all('jobs'),crates=await all('crates');['#itemForm [name=job]','#crateForm [name=job]','#snagForm [name=job]'].forEach(s=>$(s).innerHTML=jobs.map(j=>`<option value="${j.id}">${esc(j.job_no)}</option>`).join(''));$('#itemForm [name=crate]').innerHTML='<option value="">Not allocated</option>'+crates.map(c=>`<option value="${c.id}">${esc(c.number)}</option>`).join('')}
$('#itemForm').onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target);await add('items',{job:+f.get('job'),tag:f.get('tag'),ao:f.get('ao'),description:f.get('description'),unit:f.get('unit'),crate:f.get('crate')?+f.get('crate'):null,status:f.get('status')});e.target.reset();hideForms();toast('Item saved');renderItems()};
async function renderItems(){let a=await all('items'),jobs=await all('jobs');$('#itemList').innerHTML=a.length?a.map(i=>`<div class="card"><h3>${esc(i.tag)} <span class="tag">${esc(i.status)}</span></h3><div>${esc(i.description||'')}</div><div class="meta">${esc((jobs.find(j=>j.id===i.job)||{}).job_no||'')} · ${esc(i.ao||'')}</div><div class="actions"><button class="secondary" onclick="cycleStatus(${i.id})">Advance status</button><button class="secondary" onclick="openPhoto(${i.job},${i.id})">Photo</button></div></div>`).join(''):'<div class="empty">No tracked items yet.</div>'}
window.cycleStatus=async id=>{let i=(await all('items')).find(x=>x.id===id),s=['NOT_STARTED','IN_PROGRESS','PACKED','VERIFIED'];i.status=s[Math.min(s.indexOf(i.status)+1,3)];await put('items',i);renderItems();toast('Status: '+i.status)};
$('#newCrateBtn').onclick=async()=>{await fillSelects();showForm('crateForm')};
$('#crateForm').onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target);await add('crates',{job:+f.get('job'),number:f.get('number'),destination:f.get('destination'),contents:f.get('contents'),stage:f.get('stage')});e.target.reset();hideForms();toast('Crate saved');renderCrates()};
async function renderCrates(){let a=await all('crates'),jobs=await all('jobs');$('#crateList').innerHTML=a.length?a.map(c=>`<div class="card"><h3>${esc(c.number)} <span class="tag">${esc(c.stage)}</span></h3><div class="meta">${esc((jobs.find(j=>j.id===c.job)||{}).job_no||'')} · ${esc(c.destination||'')}</div><div class="actions"><button class="secondary" onclick="advanceCrate(${c.id})">Advance stage</button></div></div>`).join(''):'<div class="empty">No crates yet.</div>'}
window.advanceCrate=async id=>{let c=(await all('crates')).find(x=>x.id===id),s=['OPEN','PACKING','READY_FOR_CHECK','SEALED','DISPATCHED'];c.stage=s[Math.min(s.indexOf(c.stage)+1,4)];await put('crates',c);renderCrates();toast('Crate stage: '+c.stage)};
$('#newSnagBtn').onclick=async()=>{await fillSelects();showForm('snagForm')};
$('#snagForm').onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target);await add('snags',{job:+f.get('job'),title:f.get('title'),description:f.get('description'),department:f.get('department'),assigned:f.get('assigned'),priority:f.get('priority'),status:'OPEN',created:new Date().toISOString()});e.target.reset();hideForms();toast('Snag logged');renderSnags()};
async function renderSnags(){let a=await all('snags'),jobs=await all('jobs');$('#snagList').innerHTML=a.length?a.map(s=>`<div class="card"><h3>${esc(s.title)} <span class="tag">${esc(s.status)}</span></h3><div class="meta">${esc((jobs.find(j=>j.id===s.job)||{}).job_no||'')} · ${esc(s.department||'Unassigned')} · ${esc(s.priority)}</div><p>${esc(s.description||'')}</p><button class="secondary" onclick="closeSnag(${s.id})">Mark resolved</button></div>`).join(''):'<div class="empty">No snags logged.</div>'}
window.closeSnag=async id=>{let s=(await all('snags')).find(x=>x.id===id);s.status='RESOLVED';s.updated=new Date().toISOString();await put('snags',s);renderSnags();toast('Snag resolved')};
window.openPhoto=async(job,item=null)=>{activeJob=job;photoBlob=null;$('#photoInput').value='';$('#photoPreview').classList.add('hidden');$('#savePhoto').disabled=true;let items=(await all('items')).filter(i=>i.job===job),crates=(await all('crates')).filter(c=>c.job===job);$('#photoItem').innerHTML='<option value="">No item link</option>'+items.map(i=>`<option value="${i.id}">${esc(i.tag)} — ${esc(i.description||'')}</option>`).join('');if(item)$('#photoItem').value=item;$('#photoCrate').innerHTML='<option value="">No crate link</option>'+crates.map(c=>`<option value="${c.id}">${esc(c.number)}</option>`).join('');$('#photoDialog').showModal()};
$('#photoInput').onchange=e=>{let f=e.target.files[0];if(!f)return;photoBlob=f;$('#photoPreview').src=URL.createObjectURL(f);$('#photoPreview').classList.remove('hidden');$('#savePhoto').disabled=false};
$('#savePhoto').onclick=async()=>{if(!photoBlob)return;let id=await add('photos',{job:activeJob,stage:$('#photoStage').value,item:$('#photoItem').value?+$('#photoItem').value:null,crate:$('#photoCrate').value?+$('#photoCrate').value:null,blob:photoBlob,created:new Date().toISOString(),name:photoBlob.name||'inspection.jpg'});$('#photoDialog').close();toast('Photograph saved on tablet');if($('#jobDetail').classList.contains('hidden')===false)openJob(activeJob)};
window.downloadPhoto=async id=>{let p=(await all('photos')).find(x=>x.id===id);let u=URL.createObjectURL(p.blob),a=document.createElement('a');a.href=u;a.download=p.name;a.click();URL.revokeObjectURL(u)};
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

const PACK_STORES=['jobs','units','chambers','items','crates','photos','snags','audit'];
const zipTextEncoder=new TextEncoder();
function zipU16(n){return [n&255,(n>>>8)&255]}
function zipU32(n){return [n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255]}
function zipJoin(parts){let len=parts.reduce((a,b)=>a+b.length,0),out=new Uint8Array(len),pos=0;for(const p of parts){out.set(p,pos);pos+=p.length}return out}
function zipCrc32(bytes){let c=-1;for(const b of bytes){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xEDB88320:0)}return (c^(-1))>>>0}
function zipDosTime(){const d=new Date();return {t:(d.getHours()<<11)|(d.getMinutes()<<5)|(Math.floor(d.getSeconds()/2)),d:((Math.max(1980,d.getFullYear())-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate()}}
function createStoredZip(entries){
 const locals=[],centrals=[],stamp=zipDosTime();let offset=0;
 for(const entry of entries){
  const name=zipTextEncoder.encode(entry.name),data=entry.bytes,crc=zipCrc32(data);
  const local=zipJoin([new Uint8Array([0x50,0x4b,0x03,0x04,...zipU16(20),...zipU16(0),...zipU16(0),...zipU16(stamp.t),...zipU16(stamp.d),...zipU32(crc),...zipU32(data.length),...zipU32(data.length),...zipU16(name.length),...zipU16(0)]),name,data]);
  locals.push(local);
  const central=zipJoin([new Uint8Array([0x50,0x4b,0x01,0x02,...zipU16(20),...zipU16(20),...zipU16(0),...zipU16(0),...zipU16(stamp.t),...zipU16(stamp.d),...zipU32(crc),...zipU32(data.length),...zipU32(data.length),...zipU16(name.length),...zipU16(0),...zipU16(0),...zipU16(0),...zipU32(0),...zipU32(offset)]),name]);
  centrals.push(central);offset+=local.length;
 }
 const body=zipJoin(locals),directory=zipJoin(centrals),n=entries.length;
 const end=new Uint8Array([0x50,0x4b,0x05,0x06,...zipU16(0),...zipU16(0),...zipU16(n),...zipU16(n),...zipU32(directory.length),...zipU32(body.length),...zipU16(0)]);
 return zipJoin([body,directory,end]);
}
async function downloadFileBlob(blob,name){
 const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
}
$('#backupZipBtn').onclick=async()=>{
 try{
  toast('Preparing full backup…');
  const stores={};
  for(const s of PACK_STORES.filter(x=>x!=='photos'))stores[s]=await all(s);
  const photos=await all('photos'),photoManifest=[],entries=[];
  for(const p of photos){
   if(!p.blob)continue;
   const safe=String(p.name||('photo_'+p.id+'.jpg')).replace(/[^a-zA-Z0-9._-]/g,'_');
   const path='photos/'+p.id+'_'+safe;
   entries.push({name:path,bytes:new Uint8Array(await p.blob.arrayBuffer())});
   photoManifest.push({id:p.id,path,mime:p.blob.type||'image/jpeg',name:p.name||safe,job:p.job,stage:p.stage,item:p.item??null,crate:p.crate??null,created:p.created||new Date().toISOString()});
  }
  const manifest={format:'Project PACK complete backup',version:2,created:new Date().toISOString(),stores,photos:photoManifest};
  entries.unshift({name:'backup.json',bytes:zipTextEncoder.encode(JSON.stringify(manifest))});
  const zip=createStoredZip(entries);
  await downloadFileBlob(new Blob([zip],{type:'application/zip'}),'Project_PACK_Full_Backup_'+new Date().toISOString().slice(0,10)+'.zip');
  toast('Complete ZIP backup downloaded');
 }catch(err){console.error(err);toast('Backup failed: '+err.message)}
};
async function readStoredZip(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let end=-1;for(let p=Math.max(0,bytes.length-65557);p<=bytes.length-22;p++){if(view.getUint32(p,true)===0x06054b50)end=p}
 if(end<0)throw new Error('ZIP directory not found');
 const count=view.getUint16(end+10,true);let pos=view.getUint32(end+16,true);const files=new Map();
 for(let i=0;i<count;i++){
  if(view.getUint32(pos,true)!==0x02014b50)throw new Error('Invalid ZIP entry');
  const method=view.getUint16(pos+10,true),size=view.getUint32(pos+24,true),nameLen=view.getUint16(pos+28,true),extraLen=view.getUint16(pos+30,true),commentLen=view.getUint16(pos+32,true),localOffset=view.getUint32(pos+42,true);
  const name=new TextDecoder().decode(bytes.subarray(pos+46,pos+46+nameLen));
  if(method!==0)throw new Error('Unsupported ZIP compression');
  if(view.getUint32(localOffset,true)!==0x04034b50)throw new Error('Invalid ZIP local entry');
  const localNameLen=view.getUint16(localOffset+26,true),localExtraLen=view.getUint16(localOffset+28,true),start=localOffset+30+localNameLen+localExtraLen;
  files.set(name,bytes.slice(start,start+size));pos+=46+nameLen+extraLen+commentLen;
 }
 return files;
}
$('#restoreZipFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 if(!confirm('Restore this complete backup? Records with matching IDs will be updated. Other existing records will be kept.')){e.target.value='';return}
 try{
  toast('Reading backup ZIP…');
  const files=await readStoredZip(file),manifestBytes=files.get('backup.json');
  if(!manifestBytes)throw new Error('backup.json is missing');
  const manifest=JSON.parse(new TextDecoder().decode(manifestBytes));
  if(manifest.format!=='Project PACK complete backup'||!manifest.stores)throw new Error('Not a Project PACK complete backup');
  for(const [store,records] of Object.entries(manifest.stores)){
   if(!PACK_STORES.includes(store)||store==='photos'||!Array.isArray(records))continue;
   for(const record of records)await put(store,record);
  }
  for(const photo of (manifest.photos||[])){
   const raw=files.get(photo.path);if(!raw)throw new Error('Missing photograph: '+photo.path);
   const blob=new Blob([raw],{type:photo.mime||'image/jpeg'});
   await put('photos',{id:photo.id,job:photo.job,stage:photo.stage,item:photo.item??null,crate:photo.crate??null,blob,created:photo.created||new Date().toISOString(),name:photo.name||'inspection.jpg'});
  }
  toast('Complete backup restored');showTab('jobs');
 }catch(err){console.error(err);toast('Restore failed: '+err.message)}
 finally{e.target.value=''}
};

$('#backupBtn').onclick=async()=>{let out={version:1,created:new Date().toISOString(),stores:{}};for(let s of ['jobs','units','chambers','items','crates','snags','audit'])out.stores[s]=await all(s);let photos=await all('photos');out.stores.photos=await Promise.all(photos.map(async p=>({...p,blobData:await blobToData(p.blob),blob:undefined})));let b=new Blob([JSON.stringify(out)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='Project_PACK_Backup_'+new Date().toISOString().slice(0,10)+'.json';a.click();URL.revokeObjectURL(u);toast('Backup downloaded')};
function blobToData(blob){return new Promise(r=>{let fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(blob)})}
$('#restoreFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let data=JSON.parse(await f.text());for(let [s,arr] of Object.entries(data.stores||{})){for(let x of arr){if(s==='photos'&&x.blobData){let res=await fetch(x.blobData);x.blob=await res.blob();delete x.blobData}await put(s,x)}}toast('Backup restored');showTab('jobs')}catch(err){toast('Restore failed: '+err.message)}};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js'));
openDB().then(()=>{renderJobs();if(navigator.onLine)$('#net').textContent='Ready · local storage';else $('#net').textContent='Offline';window.addEventListener('online',()=>$('#net').textContent='Online');window.addEventListener('offline',()=>$('#net').textContent='Offline')}).catch(e=>toast('Storage error: '+e.message));
