'use strict';
/* The printed papers. With an older version o, the differences are marked. */
const revLine=x=>x.amended?.length?`<div class="rv">Revision ${x.amended.length}: changed after signature. ${x.amended.map(a=>`${dS(a.ts)}, ${e(a.name)}: ${e(a.remark)}`).join(' | ')}</div>`:'';
const mx=(r,o)=>f=>{const n=f(r);return o?mk(f(o),n):n};
const signs=(r)=>r.sign?.length?`<p>Prepared and checked by:</p><div class="sigs">${r.sign.map(s=>`<div><b>${e(s.name)}</b>${s.title&&r.titles?`<br>(${e(s.title)})`:''}</div>`).join('')}</div>`:'';
function paperRFA(r,o){const c=CO[r.co],P=S.chair,x=mx(r,o);
 const tb=r=>{const t=(r.quotes||[]).filter(q=>q.vendor);return r.table&&t.length?`<table><tr><th>Vendors</th><th>Amount in AED</th><th>Remarks</th></tr>${t.map(q=>`<tr><td>${e(q.vendor)}</td><td class="c">${e(q.amt===''||q.amt==null?'':n0(q.amt))}</td><td>${e([q.rec?'We recommend':'',q.rem].filter(Boolean).join('. '))}</td></tr>`).join('')}</table>`:''};
 const rows=h=>(h.match(/<tr>/g)||[]).length,T=!o||tb(o)===tb(r)?tb(r):rows(tb(o))===rows(tb(r))?x(tb):`<div class="olds">${tb(o)}</div><div class="news">${tb(r)}</div>`;
 return `<div class="paper"><img class="lh" src="${c.rfaLogo}" alt="${e(c.full)}"><div>REF: ${x(r=>e(r.ref))}</div><div class="box">Approved by:<br>${e(P)} - Chairman</div>
 <dl class="hd"><dt>TO</dt><dd class="to">: H.E ${e(P.replace(/^Mr\.?\s*/,'').toUpperCase())}<br>&nbsp;&nbsp;CHAIRMAN</dd><dt>${x(r=>e(r.propLabel||'PROPERTY'))}</dt><dd>: ${x(r=>e((r.prop||'').toUpperCase()))}</dd><dt>SUBJECT</dt><dd>: REQUEST FOR APPROVAL – ${x(r=>e((r.subject||'').toUpperCase()))}</dd><dt>AMOUNT</dt><dd>: ${x(r=>e(r.amtText||amtLine(r)))}</dd><dt>DATE</dt><dd>: ${x(r=>e(dL(r.date).toUpperCase()))}</dd></dl><hr>
 <p><b>Your Excellency,</b></p>${x(r=>clean(r.body))}${T}${x(r=>clean(r.close))}<p>Yours sincerely,</p>
 <div class="sub1"><div>${x(r=>`<b>Submitted: ${e(r.sub?.name)}</b>${r.sub?.title&&r.titles?`<div style="padding-left:19mm">(${e(r.sub.title)})</div>`:''}`)}</div><div class="ln"></div></div>
 ${o&&(o.sign||[]).length!==(r.sign||[]).length?`<div class="olds">${signs(o)}</div><div class="news">${signs(r)}</div>`:x(signs)}${revLine(r)}
 <div class="ft">${r.co==='B'?'www.baniyascoop.ae':'PO Box: 11399, Abu Dhabi – UAE Tel: 02 583 1315 Email: alresala@baniyascoop.ae'}</div></div>`}
const autoIntro=l=>`<p>With reference to your quotation${l.qref?` ref. no.: <b>${e(l.qref)}</b>`:''}${l.qdate?` dated <b>${e(dL(l.qdate))}</b>`:''}, we are pleased to confirm our order as per your attached quotation:</p>`;
function paperLPO(l,o){const c=CO[l.co],x=mx(l,o),bt=l=>l.basis==='month'?' per month':l.basis==='year'?' per year':'';
 const V=l=>{const v=by('vendors',l.vid)||{name:l.vendor};return `<b>${e(v.name)}</b><br>${[v.tel&&'Tel. No.: '+v.tel,v.email&&'Email: '+v.email,v.city].filter(Boolean).map(x=>`<b>${e(x)}</b>`).join('<br>')}`};
 const I=l=>{const it=(l.items||[]).filter(i=>i.d);return it.length?`<table><tr><th>SL No</th><th>Description</th><th>Qty</th><th>Rate AED</th><th>Total AED</th></tr>${it.map((i,k)=>`<tr><td class="c">${k+1}</td><td>${e(i.d)}</td><td class="c">${e(i.q)}</td><td>${n2(i.r)}</td><td>${n2(i.q*i.r)}</td></tr>`).join('')}</table>`:''};
 return `<div class="paper"><img class="lh" src="${c.lpoLogo}" alt="${e(c.full)}" ${l.co==='B'?'style="height:13mm"':''}><div class="ti">LOCAL PURCHASE ORDER</div>
 <p>Date: ${x(l=>e(dL(l.date)))}<br>Ref: &nbsp;&nbsp;${x(l=>e(l.ref))}</p><p style="margin-top:7mm;text-align:left">${x(V)}</p>
 <p style="margin-top:7mm">Dear Sir,</p><dl class="hd"><dt><b>Subject</b></dt><dd><b>: Local Purchase Order for ${x(l=>e(l.subject))}</b></dd><dt>Property</dt><dd>: ${x(l=>e(l.prop))}</dd></dl>
 ${x(l=>clean(l.intro))}${o&&(o.items||[]).length!==(l.items||[]).length?`<div class="olds">${I(o)}</div><div class="news">${I(l)}</div>`:x(I)}
 <p style="margin:7mm 0"><b>Total amount excluding VAT: ${x(l=>`AED ${n2(l.amt)}${bt(l)} (AED ${e(words(l.amt||0))})`)}</b></p>
 <p><b>Payment Terms:</b><br><span style="display:block;padding-left:12mm;white-space:pre-line">${x(l=>e(l.terms))}</span></p>${x(l=>clean(l.extra))}
 <p style="margin-top:9mm"><b>Regards,</b></p><div style="height:20mm"></div><p>${x(l=>`<b>${e(l.signer?.name)}</b>${l.titles!==false&&l.signer?.title?`<br>${e(l.signer.title)}`:''}`)}${l.co==='B'?'<br>Baniyas Coop Society':''}</p>${signs(l)}${revLine(l)}
 <div class="ft">${l.co==='B'?'Po Box 11399, Abu Dhabi - UAE Tel: 02 5831315 Email: bcs@baniyascoop.ae<br>www.baniyascenter.com':'PO Box: 11399, Abu Dhabi – UAE Tel: 02 583 1315 Email: info@alresalaproperties.com'}</div></div>`}
function paperPay(p){const l=by('lpos',p.lpoId),g=gross(l),before=r2(paysOf(l).filter(x=>x.id!==p.id&&x.payDate&&(!p.payDate||x.payDate<p.payDate||p.payDate===x.payDate&&x.id<p.id)).reduce((a,x)=>a+x.gross,0)),tk=(t,on)=>`<div style="display:flex"><span class="tick">${on?'✓':''}</span><span>${e(t)}</span></div>`;
 const row=(a,b)=>`<tr><td style="width:52mm"><b>${a}</b></td><td style="width:4mm">:</td><td>${b}</td></tr>`,A=p.signers||S.paySign,h=Math.max(11,Math.min(18,72/A.length));
 return `<div class="paper"><img class="lh" src="${CO[l.co].lpoLogo}" alt="${e(CO[l.co].full)}" ${l.co==='B'?'style="height:13mm"':''}><div class="ti">Request for Payment</div>
 <div class="g3">${KINDS.map(k=>tk(k,k===p.kind)).join('')}</div>
 <table class="pr">${row('Date',e(dL(p.reqDate||today())))}${row('Property Name',e(l.prop))}${row('Category of Expenses',e(l.subject))}${row('Contractor/Supplier Name',e(vend(l)))}${row('LPO Number',e(l.ref))}${row('Invoice Number',e(p.invNo)+(p.invDate?' dated '+dL(p.invDate):''))}${row('Contract Amount',`AED: ${n2(g)} including VAT`)}${row('Payment up to date',`AED: ${n2(before)}`)}${row('This Payment',`<b>AED: ${n2(p.gross)} including VAT</b>`)}${row('Balance Amount',`AED: ${n2(g-before-p.gross)} including VAT`)}${row('Payment Terms',e((l.terms||'').replace(/\n/g,', ')))}
 <tr><td><b>Document Checklist</b></td><td>:</td><td><div class="g2">${[0,4,1,5,2,6,3,7].map(i=>tk(CHECK[i],p.check?.includes(CHECK[i]))).join('')}</div></td></tr></table>
 ${A.map(s=>`<div class="ap" style="height:${h}mm"><b>${e(s.a)}:</b><b>Remarks</b><i>${e(s.n)}</i></div>`).join('')}${revLine(p)}</div>`}
