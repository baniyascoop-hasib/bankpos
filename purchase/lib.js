'use strict';
/* Purchase approvals: helpers, server calls, lookups */
const $=s=>document.querySelector(s), main=$('#main');
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n2=v=>v==null||v===''?'':Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const n0=v=>Number(v).toLocaleString('en-US',{maximumFractionDigits:2});
const r2=v=>Math.round(((Number(v)||0)+1e-9)*100)/100;
const M=['January','February','March','April','May','June','July','August','September','October','November','December'];
const pad=(n,w=3)=>String(n).padStart(w,'0');
const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1,2)}-${pad(d.getDate(),2)}`};
const dS=v=>{if(!v)return '';const[y,m,d]=v.slice(0,10).split('-');return `${d}-${M[m-1].slice(0,3)}-${y}`};
const dT=v=>v?`${dS(v)} ${v.slice(11,16)}`:'';
const dL=v=>{if(!v)return '';const[y,m,d]=v.split('-');return `${d} ${M[m-1]} ${y}`};
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const copy=o=>JSON.parse(JSON.stringify(o));
const CO={B:{n:'Baniyas',full:'Baniyas Co-operative Society',rfaLogo:'img/bcs_rfa.png',lpoLogo:'img/bcs_lpo.png'},R:{n:'Al Resala',full:'Al Resala Investment & Property Development',rfaLogo:'img/alresala.png',lpoLogo:'img/alresala.png'}};
const CATS=['Project','AMC','Operating Maintenance','Operating Expenses','Assets Replacement'];
const BASIS={once:'One time',month:'Per month',year:'Per year',budget:'Budget amount'};
const TERMS=['100% upon completion of works','100% advance payment','50% Advance payment\n50% Upon completion of works','30% Advance payment\n40% Progress payment\n30% Upon completion of works','Monthly upon receipt of invoice','Quarterly upon receipt of invoice','As per the attached quotation'];
const KINDS=['Advance Payment','Interim Progress Payment','Release of 50 % Retention','One Time Payment','Final Pay and Release of Retention','Monthly Payment'];
const CHECK=['Approved RFA','Approved LPO / Letter of Award','Original Tax Invoice','Progress Payment Certificate - PPC','Annual Maintenance Contract (AMC)','AMC Related Expenses','Project Expenses','Fixed Assets','Operating Expenses'];
const PAPERS=CHECK.slice(0,4),EXCAT=CHECK.slice(4),DEPTS=['Projects and Maintenance','IT','Purchase','Finance','Other'];
const PERMS={rfa_make:'Make RFAs, and edit them until they are signed',rfa_sign:'Record the Chairman’s decision and upload the signed RFA',lpo_make:'Make LPOs, and edit them until the signed LPO is attached',lpo_close:'Close, cancel or link LPOs',pay_prep:'Make payment requests, with or without an LPO',pay_issue:'Accounts: mark payments prepared and signed, and upload the signed payment',pay_release:'Mark payments released, and cleared by the bank',vendors:'Add and edit vendors, their papers and bank details, and do the supplier check',lists:'Change signatories and lists',dash:'See the management home screen, with totals and charts',fix:'Change papers after approval or signature, always with a remark, and see the change log'};
const roleName=r=>r==='Purchasing'?'RFA and LPO':r;      /* the name used before */
const ROLES={Admin:['rfa_make','rfa_sign','lpo_make','lpo_close','pay_prep','vendors','lists','fix'],'RFA and LPO':['rfa_make','rfa_sign','lpo_make','lpo_close','pay_prep','vendors'],'Payment requests only':['pay_prep','vendors'],Accounts:['pay_issue','pay_release'],'Management, view only':['dash'],Custom:null};

/* ---------- server ---------- */
let S=null,ME=null;
class Err extends Error{constructor(m,c){super(m);this.code=c}}
async function api(path,body,headers){let r,j;const o=body===undefined?{}:{method:'POST',headers:{'X-Purchase':'1',...(headers||{'Content-Type':'application/json'})},body:headers?body:JSON.stringify(body)};
 try{r=await(window.PA_LINK||fetch)('/api/'+path,o)}catch(x){throw new Err(window.PA_LINK?x.message:'The server cannot be reached. Check your internet connection, then try again.',0)}
 try{j=await r.json()}catch(x){throw new Err('The server did not answer correctly.',r.status)}
 if(r.status===401&&!/^(login|me)$/.test(path)){ME=null;$('#dlg').open&&$('#dlg').close();signin('Please sign in again.')}
 if(!r.ok)throw new Err(j.error||'Not saved.',r.status);return j}
async function op(name,b){const j=await api('do/'+name,b);for(const[k,d]of j.changed||[]){if(k==='list'){for(const x in d)if(x!=='id'&&x!=='rev')S[x]=d[x]}else{const i=S[k].findIndex(x=>x.id===d.id);i<0?S[k].push(d):S[k][i]=d}}S.ver=j.ver;return j}
async function loadAll(){if(window.PA_LOGOS)await PA_LOGOS();S=await api('data');ME=S.me}
async function upload(f){if(f.size>30*1048576)throw new Err('The file is larger than 30 MB.');return api('file',f,{'X-Name':encodeURIComponent(f.name),'Content-Type':'application/octet-stream'})}
const myRole=()=>ME.admin?'Super Admin':roleName(ME.role);
const can=(...p)=>!!ME&&(ME.admin||p.some(x=>ME.perms.includes(x)));
const fileLink=(f,t)=>!f?'':f.key?`<a class="btn s" target="_blank" rel="noopener" href="/api/file/${e(f.key)}">${e(t||f.name)}</a>`:f.scan?`<a class="btn s" target="_blank" rel="noopener" href="/api/scan/${e(f.scan)}">${e(t||'Open scan')}</a>`:'';
const ACC='accept="application/pdf,image/jpeg,image/png"';

/* unsaved forms stay on this device until they are saved */
const WK=()=>'purchase-form-'+ME.username;
const wip={get(k){try{return JSON.parse(localStorage.getItem(WK()+k))}catch(x){return null}},set(k,v){try{v?localStorage.setItem(WK()+k,JSON.stringify(v)):localStorage.removeItem(WK()+k)}catch(x){}}};

/* ---------- lookups and sums ---------- */
const by=(L,id)=>S[L].find(x=>x.id===id);
const vend=x=>x&&(by('vendors',x.vid)?.name||x.vendor)||'';
const recQ=r=>(r.quotes||[]).find(q=>q.rec);
const total=x=>x.amt==null||x.amt===''?null:r2(x.amt*(x.basis==='month'?(+x.months||1):1));
const net=l=>{const t=total(l);return t==null?null:l.inc?r2(t/1.05):t};
const gross=l=>{const n=net(l);return n==null?null:r2(n*(l.vat===false?1:1.05))};
const approved=r=>r.limit!=null?r.limit:total(r);
const dead=l=>['cancelled','replaced','draft'].includes(l.status);
const lposOf=r=>S.lpos.filter(l=>l.rfaId===r.id&&!dead(l));
const paysOf=l=>S.pays.filter(p=>p.lpoId===l.id&&!p.void);
const ordered=(r,but)=>r2(lposOf(r).reduce((a,l)=>a+(l.id!==but&&net(l)||0),0));
/* what a payment is for: from its LPO, or from the request itself when there is no LPO */
const payV=p=>{const l=p.lpoId?by('lpos',p.lpoId):null;return l?{l,co:l.co,go:'lpo/'+l.id,vendor:vend(l),subject:l.subject,prop:l.prop,terms:l.terms||'',total:gross(l),
 before:r2(paysOf(l).filter(x=>x.id!==p.id&&x.payDate&&(!p.payDate||x.payDate<p.payDate||p.payDate===x.payDate&&x.id<p.id)).reduce((a,x)=>a+x.gross,0))}
 :{l:null,co:p.co,go:'req/'+p.id,vendor:vend(p),subject:p.subject,prop:p.prop,terms:p.terms||'',total:p.total===''||p.total==null?p.gross:+p.total,before:+p.before||0}};
const payCat=p=>(p.check||[]).find(c=>EXCAT.includes(c))||'';
const pStage=p=>p.relOn?6:p.outOn?5:p.paySignOn?4:p.payDate?3:p.subOn?2:p.reqDate?1:0;
/* what came with the request; a proforma or no invoice means the tax invoice must follow */
const DOCS=[['tax','Tax invoice'],['pro','Proforma invoice'],['none','Without a tax invoice']],docN=p=>DOCS.find(d=>d[0]===(p.doc||'tax'))[1],OTI='Original Tax Invoice';
const taxDue=p=>!!p.doc&&p.doc!=='tax'&&!p.taxOn&&!p.void,taxLate=(p,T=today())=>taxDue(p)&&!!p.taxBy&&p.taxBy<T;
const invT=p=>p.invNo?(p.doc==='pro'?'Proforma ':'')+p.invNo+(p.taxNo?`, tax invoice ${p.taxNo}`:''):p.taxNo||'No invoice yet';
const PST=[['To be prepared','a'],['Request prepared','a'],['With Accounts','b'],['Payment prepared','a'],['Payment signed','a'],['Released','b'],['Cleared by the bank','g1']];
const rSt=r=>({draft:['Draft',''],sent:['With Chairman','a'],signed:['Signed','g1'],rejected:['Not approved','r'],cancelled:['Cancelled','r']}[r.status]);
const lSt=l=>({draft:['Draft',''],issued:['Open','b'],closed:['Closed','g1'],cancelled:['Cancelled','r'],replaced:['Replaced by revision','']}[l.status]);
const rLocked=r=>r.status==='signed'||r.status==='rejected';
const lLocked=l=>!!(l.hist||l.signed||!['draft','issued'].includes(l.status)||paysOf(l).length);
const pill=([t,c])=>`<span class="pill ${c}">${e(t)}</span>`;
const mark=x=>x.amended?.length?`<span class="pill r">Changed after signature${x.amended.length>1?' '+x.amended.length+' times':''}</span>`:'';
const wr=v=>e(v).replace(/\//g,'/<wbr>');
const seq=no=>parseInt(String(no).replace(/^(PO-BYC-|LPO )/,''))||0;
/* one style for every paper: RFA-BCS-2027-0001. The number goes on through 2026 and starts again from 0001 every year from 2027, by the date on the paper */
const noTxt=n=>pad(n,4);
const runOf=(L,co,d)=>L==='lpos'&&co==='B'&&d<'2027'?'':d.slice(0,4);
const sameRun=(L,co,a,b)=>runOf(L,co,a)===runOf(L,co,b);
const nextNo=(L,co,d)=>Math.max(0,...S[L].filter(x=>x.co===co&&sameRun(L,co,x.date,d)).map(x=>seq(x.no)),...oldNos(L,co,d))+1;
/* numbers used on the papers from before the clean start */
const oldNos=(L,co,d)=>(S.oldNos||{})[(L==='rfas'?'rfa-':'lpo-')+co+(runOf(L,co,d)&&'-'+runOf(L,co,d))]||[];
const usedNo=(L,x)=>x.date&&(oldNos(L,x.co,x.date).includes(seq(x.no))||S[L].some(o=>o.id!==x.id&&o.co===x.co&&seq(o.no)===seq(x.no)&&sameRun(L,x.co,o.date,x.date)));
const refOf=(T,co,no,d)=>`${T}-${co==='B'?'BCS':'ALR'}-${d.slice(0,4)}-${noTxt(no)}`,rfaRef=(co,no,d)=>refOf('RFA',co,no,d),lpoRef=(co,no,d)=>refOf('LPO',co,no,d);
const nextTxt=(L,co,d)=>noTxt(nextNo(L,co,d));
/* a date in another year takes the next number of that year; the saved number comes back with the saved year */
const lastYr=new WeakMap();
function renum(L,x,prev){if(!lastYr.has(x)&&prev>='2000')lastYr.set(x,prev.slice(0,4));if(!(x.date>='2000'))return;const y=x.date.slice(0,4),was=lastYr.get(x)||y;lastYr.set(x,y);if(y===was)return;
 const s=S[L].find(o=>o.id===x.id);x.no=s&&s.date.slice(0,4)===y?s.no:nextTxt(L,x.co,x.date)}
const active=()=>S.people.filter(p=>p.active!==false);
const titleOf=(p,co)=>p?.[co]||'';
const W1='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '),W10=',,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(',');
function words(n){const u=k=>k<20?W1[k]:k<100?W10[k/10|0]+(k%10?'-'+W1[k%10]:''):W1[k/100|0]+' hundred'+(k%100?' '+u(k%100):'');
 const i=Math.floor(r2(n)),f=Math.round((r2(n)-i)*100);let p=[];if(i>=1e6)p.push(u(Math.floor(i/1e6)%1000)+' million');const t=Math.floor(i/1e3)%1000;if(t)p.push(u(t)+' thousand');if(i%1000||!i)p.push(u(i%1000));
 const s=p.join(' ');return s[0].toUpperCase()+s.slice(1)+(f?` and fils ${pad(f,2)}/100`:'')+' only'}
const basisTxt=x=>x.basis==='month'?' PER MONTH':x.basis==='year'?' PER YEAR':'';
const amtLine=x=>x.amt===''||x.amt==null?'':`AED ${n0(x.amt)}/-${basisTxt(x)} (EXCLUDING VAT)${x.basis==='budget'?' – BUDGETARY COST':''}`;
function clean(h){const d=new DOMParser().parseFromString(h||'','text/html');const ok={P:1,DIV:1,B:1,STRONG:1,OL:1,UL:1,LI:1,BR:1};
 (function w(x){for(const c of[...x.childNodes]){if(c.nodeType===1){w(c);if(!ok[c.tagName])c.replaceWith(...c.childNodes);else for(const a of[...c.attributes])c.removeAttribute(a.name)}else if(c.nodeType!==3)c.remove()}})(d.body);
 return d.body.innerHTML.replace(/<(\/?)div>/g,'<$1p>')}

/* ---------- marks: what was taken out is struck through, what was put in is highlighted ---------- */
function mk(a,b){if(a===b)return b;const tk=h=>h.match(/<[^>]+>|\s+|[^\s<]+/g)||[],A=tk(a),B=tk(b),n=A.length,m=B.length;
 const wrap=(t,T)=>/^<|^\s+$/.test(t)?t:`<${T}>${t}</${T}>`;
 if(n*m>4e6)return `<del>${a.replace(/<[^>]+>/g,' ')}</del> <ins>${b.replace(/<[^>]+>/g,' ')}</ins>`;
 const D=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)D[i][j]=A[i]===B[j]?D[i+1][j+1]+1:Math.max(D[i+1][j],D[i][j+1]);
 let i=0,j=0,o='';while(i<n||j<m){if(i<n&&j<m&&A[i]===B[j]){o+=B[j++];i++}else if(i<n&&(j>=m||D[i+1][j]>=D[i][j+1])){const t=A[i++];if(!/^<|^\s+$/.test(t))o+=`<del>${t}</del> `}else o+=wrap(B[j++],'ins')}return o}

/* ---------- small helpers ---------- */
let tt;function toast(t){const o=$('#toast');o.textContent=t;o.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>o.classList.remove('on'),3400)}
const opt=(L,v)=>L.map(o=>{const[a,b]=Array.isArray(o)?o:[o,o];return `<option value="${e(a)}"${String(a)===String(v??'')?' selected':''}>${e(b)}</option>`}).join('');
const names=v=>{const n=active().map(p=>p.name);return [['','Choose'],...(v&&!n.includes(v)?[v]:[]),...n]};
const sgRow=(x={})=>`<div class="sr"><input class="sr_a" aria-label="What this person does" placeholder="For example: Payment Reviewed by Finance" value="${e(x.a)}"><select class="sr_n" aria-label="Name">${opt(names(x.n),x.n)}</select><button type="button" class="btn s d sr_x">Remove</button></div>`;
/* dialog built from a list of fields; ok(values) returns an error text, or throws, or nothing */
function ask(title,fields,ok,okText='Save',intro=''){const d=$('#dlg');
 d.innerHTML=`<form novalidate><h2>${e(title)}</h2>${intro?`<p>${e(intro)}</p>`:''}<div class="f">${fields.map(f=>{const id='dl_'+f.k,w=f.w?' class="w"':'';
  if(f.t==='check')return `<label class="ck w"><input type="checkbox" id="${id}"${f.v?' checked':''}><span>${e(f.l)}</span></label>`;
  if(f.t==='head')return `<h3 class="w" id="${id}">${e(f.l)}</h3>`;
  if(f.t==='signers')return `<div class="w fl"><span>${e(f.l)}</span><div id="${id}">${f.v.map(sgRow).join('')}</div><div><button type="button" class="btn s" id="${id}_add">Add a signatory</button></div></div>`;
  const c=f.t==='select'?`<select id="${id}">${opt(f.o,f.v)}</select>`:f.t==='area'?`<textarea id="${id}" rows="3">${e(f.v)}</textarea>`:`<input id="${id}" type="${f.t||'text'}"${f.t==='number'?' step="0.01" min="0" inputmode="decimal"':''}${f.t==='file'?' '+ACC:` value="${e(f.v)}"`}${f.list?` list="${f.list}"`:''}${f.ac?` autocomplete="${f.ac}"`:''}>`;
  return `<label${w}><span>${e(f.l)}${f.req?' *':''}</span>${c}${f.h?`<small>${e(f.h)}</small>`:''}</label>`}).join('')}</div><div id="dl_err" role="alert"></div><div class="acts"><button type="button" class="btn" id="dl_no">Cancel</button><button class="btn p" id="dl_ok">${e(okText)}</button></div></form>`;
 for(const f of fields)if(f.t==='signers')$(`#dl_${f.k}_add`).onclick=()=>$('#dl_'+f.k).insertAdjacentHTML('beforeend',sgRow());
 d.onclick=ev=>{if(ev.target.matches('.sr_x'))ev.target.closest('.sr').remove()};
 $('#dl_no').onclick=()=>d.close();for(const f of fields)if(f.on)$('#dl_'+f.k).onchange=ev=>f.on(ev.target.value);
 d.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const B=$('#dl_ok');if(B.disabled)return;const v={};let miss,er=null;
  for(const f of fields){const el=$('#dl_'+f.k);if(f.t==='head')continue;v[f.k]=f.t==='check'?el.checked:f.t==='signers'?[...el.querySelectorAll('.sr')].map(r=>({a:r.querySelector('.sr_a').value.trim(),n:r.querySelector('.sr_n').value})):f.t==='file'?el.files[0]||null:f.t==='number'?(el.value===''?null:+el.value):el.type==='password'?el.value:el.value.trim();if(f.req&&(v[f.k]==null||v[f.k]===''))miss=miss||f.l}
  B.disabled=true;const was=B.textContent;try{if(miss)er='Please fill in: '+miss;else{for(const f of fields)if(f.t==='file'&&v[f.k]){const el=$('#dl_'+f.k);B.textContent='Uploading…';v[f.k]=el._up=el._up?.f===v[f.k]?el._up:{...await upload(v[f.k]),f:v[f.k]};v[f.k]={key:el._up.key,name:el._up.name}}er=await ok(v)}}catch(x){er=x.message}
  B.disabled=false;B.textContent=was;if(er){$('#dl_err').innerHTML=`<div class="note r">${e(er)}</div>`;$('#dl_err').scrollIntoView({block:'nearest'});return}d.close();if(ok.stay!==1)again()};
 d.showModal()}
const again=()=>{keep=true;render();keep=false};let keep=false;
function lists(){$('#dl-vendors').innerHTML=S.vendors.map(v=>`<option value="${e(v.name)}">`).join('');$('#dl-props').innerHTML=S.props.map(v=>`<option value="${e(v)}">`).join('');$('#dl-people').innerHTML=active().map(v=>`<option value="${e(v.name)}">`).join('')}
