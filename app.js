const $=s=>$$(s)[0],$$=s=>document.querySelectorAll(s),LS=localStorage;
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const T=()=>iso(new Date());
const add=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const fd=s=>new Date(s+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const inr=n=>'₹'+Math.round(+n).toLocaleString('en-IN');
const dl=s=>Math.round((new Date(s+'T00:00')-new Date(T()+'T00:00'))/864e5);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sha=async s=>crypto.subtle?[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join(''):btoa(s);
let db=JSON.parse(LS.tw||'null'),users=JSON.parse(LS.twu||'[]'),me=LS.twm,view='dash',flt='all',sq='',mode='in';
const save=()=>LS.tw=JSON.stringify(db);
const toast=m=>{const t=document.createElement('div');t.id='toast';t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),2600)};

/* ---------- measurement fields ---------- */
const SF=[['collar','Collar'],['shoulder','Shoulder'],['chest','Chest'],['length','Shirt length (front)'],['sleeveLen','Sleeve length']];
const PF=[['waist','Waist'],['hip','Hip'],['length','Pant length'],['thigh','Thigh'],['knee','Knee'],['bottom','Bottom'],['rise','Rise']];
const SS=[['sleeve','Sleeve',['Full sleeve','Half sleeve']],['cut','Shirt cut',['Straight cut','Apple cut']],['cuff','Hand cuff',['Single cuff','Double cuff','No cuff']]];
const PS=[['fit','Pant fit',['Slim','Regular','Loose']]];
const L=Object.fromEntries([...SF,...PF,...SS,...PS].map(x=>[x[0],x[1]]));L.length='Length';

/* ---------- sample data for the shop ---------- */
function seed(){
  const N=[["Rahul Kulkarni","9822011101"],["Amit Deshmukh","9890123402"],["Sachin Patil","9970234503"],["Vishal Jadhav","9765345604"],["Nitin Shinde","9922456705"],["Omkar Pawar","9881567806"],["Prasad Gaikwad","9823678907"],["Suraj Mane","9096789008"],["Ganesh Bhosale","9604890109"],["Akshay Chavan","9552901210"],["Mahesh Kadam","9421012311"],["Tushar Salunkhe","9730123412"]];
  db={n:1,c:N.map((x,i)=>({id:i+1,name:x[0],phone:x[1]})),o:[]};
  const sh=i=>({collar:14.5+i%4*.5,shoulder:17+i%3*.5,chest:38+i%5*2,length:28+i%3,sleeveLen:i%4==2?10:24+i%3*.5,sleeve:i%4==2?'Half sleeve':'Full sleeve',cut:i%2?'Apple cut':'Straight cut',cuff:i%4==2?'No cuff':['Single cuff','Double cuff','Single cuff'][i%3]});
  const pn=i=>({waist:30+i%5*2,hip:38+i%5*2,length:40+i%3,thigh:23+i%4,knee:17+i%3*.5,bottom:14+i%3*.5,rise:10+i%2,fit:['Slim','Regular','Loose'][i%3]});
  [[0,-10,-3,'SP',1400,500,0],[1,-8,-1,'S',600,300,0],[2,-6,0,'P',700,300,0],[3,-5,1,'SP',1500,700,0],[4,-4,2,'S',650,200,0],[5,-3,4,'P',750,350,0],[6,-3,6,'SP',1600,800,0],[7,-2,9,'S',700,300,0],[8,-1,12,'SP',1800,900,0],[9,0,14,'P',800,400,0],[10,-20,-12,'SP',1450,1450,1],[11,-18,-10,'S',620,620,1],[0,-40,-30,'P',700,700,1],[2,-35,-27,'S',600,600,1],[3,-25,-17,'S',650,650,1],[5,-15,-7,'SP',1500,1500,1]]
  .forEach(([c,o,d,t,cost,adv,dn])=>db.o.push({id:db.n++,cid:c+1,date:add(o),due:add(d),shirt:/S/.test(t)?sh(c):null,pant:/P/.test(t)?pn(c):null,cost,adv,paid:dn?cost:adv,done:dn,note:''}));
  save();
}

/* ---------- helpers ---------- */
const C=id=>db.c.find(c=>c.id==id),bal=o=>o.cost-o.paid;
const st=o=>o.done?'done':dl(o.due)<0?'late':'pend',stl={done:'Completed',late:'Overdue',pend:'Pending'};
const items=o=>[o.shirt&&'Shirt',o.pant&&'Pant'].filter(Boolean).join(' + ');
const due=o=>{if(o.done)return'';const d=dl(o.due);return d<0?`${-d} day${d<-1?'s':''} late`:d==0?'Due today':d==1?'Due tomorrow':`In ${d} days`};
const wa=o=>{const c=C(o.cid),d=dl(o.due);return`https://wa.me/91${c.phone}?text=`+encodeURIComponent(`Hello ${c.name}, your ${items(o)} at our tailoring shop ${d<0?'is ready':'will be ready'} on ${fd(o.due)}. Balance to pay: ${inr(bal(o))}. Thank you!`)};
const byDue=(a,b)=>a.due<b.due?-1:a.due>b.due?1:a.id-b.id;
const row=o=>{const c=C(o.cid),s=st(o);return`<tr class="${s}"><td><b>${fd(o.due)}</b><small>${due(o)}</small></td><td>${esc(c.name)}<small>${c.phone}</small></td><td>${items(o)}</td><td>${inr(bal(o))}</td><td><span class="pill ${s}">${stl[s]}</span></td><td class="ac"><button data-a="bill" data-id="${o.id}">Details</button>${o.done?'':`<button data-a="done" data-id="${o.id}">Deliver</button><a class="btn" target="_blank" rel="noopener" href="${wa(o)}">Remind</a>`}${bal(o)>0?`<button data-a="pay" data-id="${o.id}">Add payment</button>`:''}<button data-a="del" data-id="${o.id}">Delete</button></td></tr>`};
const tbl=l=>l.length?`<div class="tw"><table><tr><th>Due date</th><th>Customer</th><th>Items</th><th>Balance</th><th>Status</th><th></th></tr>${l.map(row).join('')}</table></div>`:'<p class="em">No orders match.</p>';
const kv=m=>`<div class="kv">${Object.entries(m).map(([k,v])=>`<div><span>${L[k]||k}</span>${typeof v=='number'?v+' in':esc(v)}</div>`).join('')}</div>`;
const modal=h=>{const m=$('#modal');m.innerHTML=`<div>${h}<p class="noprint"><button data-a="x">Close</button></p></div>`;m.hidden=0};

/* ---------- views ---------- */
const TT={dash:'Dashboard',ord:'Orders',cus:'Customers',new:'New order'};
const V={
dash(){
  const open=db.o.filter(o=>!o.done).sort(byDue),late=open.filter(o=>dl(o.due)<0),soon=open.filter(o=>dl(o.due)>=0&&dl(o.due)<=2);
  const owed=db.o.reduce((s,o)=>s+bal(o),0),rem=[...late,...soon];
  return`<div class="st"><div><b>${open.length}</b><span>Pending orders</span></div><div><b>${soon.length}</b><span>Due in 2 days</span></div><div class="late"><b>${late.length}</b><span>Overdue</span></div><div><b>${inr(owed)}</b><span>Balance to collect</span></div></div>
  <div class="cols"><div class="card"><h3 style="margin-top:0">Pending orders by due date</h3>${tbl(open)}</div>
  <div class="card"><h3 style="margin-top:0">Reminders</h3>${rem.length?rem.map(o=>`<div class="rem"><div>${esc(C(o.cid).name)}<small>${items(o)}, <span class="${st(o)}">${due(o)}</span></small></div><a class="btn" target="_blank" rel="noopener" href="${wa(o)}">Remind</a></div>`).join(''):'<p class="em">Nothing is due in the next 2 days.</p>'}</div></div>`},
ord:()=>`<div class="chips">${[['all','All'],['pend','Pending'],['late','Overdue'],['done','Completed']].map(([k,l])=>`<button data-f="${k}" class="${flt==k?'on':''}">${l}</button>`).join('')}</div><p><input id="sq" placeholder="Search by customer name or phone" value="${esc(sq)}"></p><div class="card" id="ol"></div>`,
cus:()=>`<p><input id="sq" placeholder="Search by customer name or phone" value="${esc(sq)}"></p><div class="card" id="cl"></div>`,
new:()=>{const n=(p,[k,l])=>`<label>${l} (in)<input name="${p}_${k}" type="number" step=".25" min="0" required inputmode="decimal"></label>`,s=(p,[k,l,o])=>`<label>${l}<select name="${p}_${k}">${o.map(x=>`<option>${x}</option>`).join('')}</select></label>`;
  return`<form id="nf" class="card"><h3 style="margin-top:0">Customer</h3><div class="g"><label>Phone number<input name="phone" required pattern="[0-9]{10}" maxlength="10" inputmode="numeric"></label><label>Name<input name="name" required></label></div><p class="hint" id="hint">Enter the phone number first. Returning customers load their last measurements.</p>
  <div class="g"><label>Date received<input type="date" name="date" value="${T()}" required></label><label>Delivery due date<input type="date" name="due" value="${add(7)}" required></label></div>
  <h3><label class="chk"><input type="checkbox" id="cs" checked>Shirt</label></h3><div class="g" id="ss">${SF.map(f=>n('s',f)).join('')}${SS.map(f=>s('s',f)).join('')}</div>
  <h3><label class="chk"><input type="checkbox" id="cp" checked>Pant</label></h3><div class="g" id="ps">${PF.map(f=>n('p',f)).join('')}${PS.map(f=>s('p',f)).join('')}</div>
  <h3>Payment</h3><div class="g"><label>Stitching cost (₹)<input name="cost" type="number" min="0" required inputmode="numeric"></label><label>Advance paid (₹)<input name="adv" type="number" min="0" value="0" inputmode="numeric"></label><label>Remaining<output id="rem">₹0</output></label></div>
  <p><label>Notes<input name="note" placeholder="Fabric, style, special request"></label></p><button class="pri">Save order</button></form>`}
};
function render(){
  $('#t').textContent=TT[view];$$('nav [data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v==view));
  $('#v').innerHTML=V[view]();
  if(view=='new')bindForm();if(view=='ord')olist();if(view=='cus')clist();
}
const match=c=>!sq||(c.name+c.phone).toLowerCase().includes(sq.toLowerCase());
function olist(){$('#ol').innerHTML=tbl(db.o.filter(o=>(flt=='all'||st(o)==flt)&&match(C(o.cid))).sort(byDue))}
function clist(){
  const l=db.c.filter(match).map(c=>{const os=db.o.filter(o=>o.cid==c.id),last=os.map(o=>o.date).sort().pop();return`<tr class="cl" data-a="cv" data-id="${c.id}"><td>${esc(c.name)}</td><td>${c.phone}</td><td>${os.length}</td><td>${last?fd(last):'-'}</td><td>${inr(os.reduce((s,o)=>s+bal(o),0))}</td></tr>`});
  $('#cl').innerHTML=l.length?`<div class="tw"><table><tr><th>Name</th><th>Phone</th><th>Orders</th><th>Last order</th><th>Balance</th></tr>${l.join('')}</table></div>`:'<p class="em">No customers match.</p>';
}

/* ---------- new order form ---------- */
function bindForm(){
  const f=$('#nf'),rem=()=>$('#rem').textContent=inr((+f.cost.value||0)-(+f.adv.value||0));
  f.cost.oninput=f.adv.oninput=rem;
  [['cs','ss'],['ps','ps']].forEach(([c,s])=>$('#'+c).onchange=e=>{$('#'+s).hidden=!e.target.checked;$$('#'+s+' input,#'+s+' select').forEach(i=>i.disabled=!e.target.checked)});
  f.phone.oninput=()=>{
    const c=db.c.find(c=>c.phone==f.phone.value);if(!c)return $('#hint').textContent='New customer. Measurements will be saved with this order.';
    f.name.value=c.name;const os=db.o.filter(o=>o.cid==c.id).sort((a,b)=>b.id-a.id);
    [['shirt','s'],['pant','p']].forEach(([k,p])=>{const o=os.find(o=>o[k]);if(o)Object.entries(o[k]).forEach(([n,v])=>{if(f[p+'_'+n])f[p+'_'+n].value=v})});
    $('#hint').textContent=`Returning customer with ${os.length} earlier order${os.length>1?'s':''}. Last measurements loaded, check them before saving.`;
  };
  f.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f)),cs=$('#cs').checked,cp=$('#cp').checked;
    if(!cs&&!cp)return toast('Select shirt, pant or both.');
    if(d.due<d.date)return toast('Due date cannot be before the date received.');
    if(+d.adv>+d.cost)return toast('Advance cannot be more than the stitching cost.');
    let c=db.c.find(c=>c.phone==d.phone);if(!c){c={id:Math.max(0,...db.c.map(x=>x.id))+1,name:d.name.trim(),phone:d.phone};db.c.push(c)}else c.name=d.name.trim();
    const g=(p,F,S)=>{const m={};F.forEach(([k])=>m[k]=+d[p+'_'+k]);S.forEach(([k])=>m[k]=d[p+'_'+k]);return m};
    const o={id:db.n++,cid:c.id,date:d.date,due:d.due,shirt:cs?g('s',SF,SS):null,pant:cp?g('p',PF,PS):null,cost:+d.cost,adv:+d.adv,paid:+d.adv,done:0,note:d.note};
    db.o.push(o);save();toast('Order saved');view='dash';render();bill(o.id);
  };
}

/* ---------- order details and receipt ---------- */
function bill(id){const o=db.o.find(o=>o.id==id),c=C(o.cid);
  modal(`<h2>Order #${o.id}</h2><p class="hint">${esc(c.name)}, ${c.phone}<br>Received ${fd(o.date)}. Due ${fd(o.due)}. <span class="pill ${st(o)}">${stl[st(o)]}</span></p>
  ${o.shirt?`<h3>Shirt</h3>${kv(o.shirt)}`:''}${o.pant?`<h3>Pant</h3>${kv(o.pant)}`:''}${o.note?`<p class="hint">Notes: ${esc(o.note)}</p>`:''}
  <h3>Billing</h3><div class="tot"><span>Stitching cost</span><span>${inr(o.cost)}</span></div><div class="tot"><span>Paid so far</span><span>${inr(o.paid)}</span></div><div class="tot big"><span>Remaining</span><span>${inr(bal(o))}</span></div>
  <p class="noprint"><button class="pri" onclick="print()">Print receipt</button></p>`)}
function cview(id){const c=C(id),os=db.o.filter(o=>o.cid==id).sort((a,b)=>b.id-a.id),
  last=k=>{const o=os.find(o=>o[k]);return o?`<h3>${k=='shirt'?'Shirt':'Pant'} (from ${fd(o.date)})</h3>${kv(o[k])}`:''};
  modal(`<h2>${esc(c.name)}</h2><p class="hint">${c.phone}, ${os.length} order${os.length!=1?'s':''}</p>${last('shirt')}${last('pant')}<h3>Order history</h3>${os.map(o=>`<div class="rem"><div>${items(o)}<small>Received ${fd(o.date)}, due ${fd(o.due)}</small></div><div><span class="pill ${st(o)}">${stl[st(o)]}</span> <button data-a="bill" data-id="${o.id}">Details</button></div></div>`).join('')}`)}

/* ---------- events ---------- */
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-v],[data-f],[data-a]');if(!t)return;
  if(t.dataset.v){view=t.dataset.v;sq='';$('#modal').hidden=1;return render()}
  if(t.dataset.f){flt=t.dataset.f;$$('[data-f]').forEach(b=>b.classList.toggle('on',b==t));return olist()}
  const a=t.dataset.a,id=+t.dataset.id,o=db.o.find(o=>o.id==id);
  if(a=='x')$('#modal').hidden=1;
  else if(a=='bill')bill(id);
  else if(a=='cv')cview(id);
  else if(a=='done'){if(bal(o)>0&&!confirm(`Balance of ${inr(bal(o))} will be marked as received. Deliver this order?`))return;o.paid=o.cost;o.done=1;o.doneOn=T();save();toast('Order delivered');render()}
  else if(a=='pay'){const v=+prompt(`Amount received (₹). Balance is ${inr(bal(o))}.`);if(!v||v<0)return;if(v>bal(o))return toast('Amount is more than the balance.');o.paid+=v;save();toast('Payment added');render()}
  else if(a=='del'){if(!confirm('Delete this order permanently?'))return;db.o=db.o.filter(x=>x.id!=id);save();render()}
});
document.addEventListener('input',e=>{if(e.target.id=='sq'){sq=e.target.value;view=='ord'?olist():clist()}});
document.addEventListener('keydown',e=>{if(e.key=='Escape')$('#modal').hidden=1});

/* ---------- login ---------- */
$$('[data-m]').forEach(b=>b.onclick=()=>{mode=b.dataset.m;$$('[data-m]').forEach(x=>x.classList.toggle('on',x==b));
  $$('.reg').forEach(l=>{l.hidden=mode=='in';l.firstElementChild.required=mode=='up'});$('#go').textContent=mode=='in'?'Sign in':'Create account';$('#err').textContent=''});
$('#af').onsubmit=async e=>{e.preventDefault();const f=e.target,em=f.email.value.trim().toLowerCase(),h=await sha(f.pw.value),err=m=>$('#err').textContent=m;
  if(mode=='up'){if(users.some(u=>u.em==em))return err('This email already has an account. Use Sign in.');users.push({em,h,name:f.name.value.trim(),ph:f.phone.value});LS.twu=JSON.stringify(users)}
  else if(!users.some(u=>u.em==em&&u.h==h))return err('Email or password is incorrect.');
  LS.twm=me=em;f.reset();start()};
function start(){const u=users.find(u=>u.em==me);if(!u)return;$('#auth').hidden=1;$('#app').hidden=0;$('#who').textContent=(u.name||u.em)+' (admin)';if(!db)seed();render()}
$('#out').onclick=()=>{delete LS.twm;me=null;$('#app').hidden=1;$('#auth').hidden=0};
$('#reset').onclick=()=>{if(confirm('Replace all orders and customers with the sample shop data?')){seed();view='dash';render();toast('Sample data loaded')}};
start();
