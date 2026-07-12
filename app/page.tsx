"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Deal = { address:string; price:string; acceptance:string; closing:string; buyer:string; seller:string; escrowCompany:string; escrowOfficer:string; escrowNumber:string; agent:string; special:string };
type Item = { id:string; ref:string; label:string; days:number; basis:"acceptance"|"closing"; business:boolean; enabled:boolean; done:boolean; note:string };

const blankDeal: Deal = { address:"", price:"", acceptance:"", closing:"", buyer:"", seller:"", escrowCompany:"", escrowOfficer:"", escrowNumber:"", agent:"", special:"" };
const initialItems: Item[] = [
  {id:"deposit",ref:"B-1",label:"Initial deposit",days:3,basis:"acceptance",business:true,enabled:true,done:false,note:"Business days after acceptance"},
  {id:"conveyance",ref:"F-7",label:"Buyer’s conveyance tax change",days:10,basis:"acceptance",business:false,enabled:true,done:false,note:"After acceptance"},
  {id:"tenancy",ref:"G-3",label:"Buyer’s title and tenancy",days:15,basis:"acceptance",business:false,enabled:true,done:false,note:"After acceptance"},
  {id:"disclosure",ref:"I-2",label:"Seller’s real property disclosure",days:10,basis:"acceptance",business:false,enabled:true,done:false,note:"Delivery deadline"},
  {id:"inspection",ref:"J-1",label:"Property inspection period",days:14,basis:"acceptance",business:false,enabled:true,done:false,note:"Buyer’s inspection and election period"},
  {id:"survey",ref:"K-1",label:"Survey / staking",days:20,basis:"acceptance",business:false,enabled:true,done:false,note:"After acceptance"},
  {id:"loan",ref:"L-2",label:"Loan application",days:5,basis:"acceptance",business:false,enabled:true,done:false,note:"Submit completed application"},
  {id:"approval",ref:"L-3",label:"Conditional loan approval",days:25,basis:"acceptance",business:false,enabled:true,done:false,note:"Financing milestone"},
  {id:"appraisal",ref:"L-4",label:"Appraisal contingency",days:30,basis:"acceptance",business:false,enabled:true,done:false,note:"Appraisal review period"},
  {id:"walkthrough",ref:"M-1",label:"Final walkthrough",days:-3,basis:"closing",business:false,enabled:true,done:false,note:"Before scheduled closing"},
  {id:"extension",ref:"F-3(a)",label:"Closing extension window",days:5,basis:"closing",business:false,enabled:true,done:false,note:"After scheduled closing"},
];

function addDays(value:string, amount:number, business:boolean){
  if(!value) return "";
  const d = new Date(value + "T12:00:00");
  if(!business){ d.setDate(d.getDate()+amount); }
  else { let left=Math.abs(amount), dir=amount<0?-1:1; while(left){ d.setDate(d.getDate()+dir); const day=d.getDay(); if(day!==0&&day!==6) left--; } }
  return d.toISOString().slice(0,10);
}
function pretty(value:string){ return value ? new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric"}).format(new Date(value+"T12:00:00")) : "Date pending"; }
function money(value:string){ const n=Number(value.replace(/[^0-9.]/g,"")); return Number.isFinite(n)&&n ? new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(n) : value || "—"; }

export default function Home(){
  const [deal,setDeal]=useState<Deal>(blankDeal);
  const [items,setItems]=useState<Item[]>(initialItems);
  const [tab,setTab]=useState<"deal"|"timeline"|"review">("deal");
  const [sort,setSort]=useState(true);
  const [saved,setSaved]=useState(false);
  const importRef=useRef<HTMLInputElement>(null);

  useEffect(()=>{ const raw=localStorage.getItem("vpre-timeline-draft"); if(raw){ try{ const x=JSON.parse(raw); setDeal(x.deal||blankDeal); setItems(x.items||initialItems); }catch{} } },[]);
  useEffect(()=>{ const t=setTimeout(()=>{ localStorage.setItem("vpre-timeline-draft",JSON.stringify({deal,items})); setSaved(true); setTimeout(()=>setSaved(false),1200); },500); return()=>clearTimeout(t); },[deal,items]);

  const dated=useMemo(()=>items.map(x=>({...x,date:addDays(x.basis==="acceptance"?deal.acceptance:deal.closing,x.days,x.business)})),[items,deal.acceptance,deal.closing]);
  const visible=useMemo(()=>{ const a=dated.filter(x=>x.enabled); return sort ? [...a].sort((x,y)=>(x.date||"9999").localeCompare(y.date||"9999")) : a; },[dated,sort]);
  const complete=items.filter(x=>x.enabled&&x.done).length, total=items.filter(x=>x.enabled).length;
  const updateDeal=(key:keyof Deal,value:string)=>setDeal(d=>({...d,[key]:value}));
  const updateItem=(id:string,patch:Partial<Item>)=>setItems(rows=>rows.map(r=>r.id===id?{...r,...patch}:r));
  const addItem=()=>setItems(rows=>[...rows,{id:crypto.randomUUID(),ref:"Custom",label:"New milestone",days:0,basis:"acceptance",business:false,enabled:true,done:false,note:""}]);
  const exportFile=()=>{ const blob=new Blob([JSON.stringify({type:"vpre-timeline",version:1,deal,items},null,2)],{type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`timeline-${(deal.address||"draft").replace(/[^a-z0-9]+/gi,"-").toLowerCase()}.json`; a.click(); URL.revokeObjectURL(a.href); };
  const importFile=async(e:React.ChangeEvent<HTMLInputElement>)=>{ const f=e.target.files?.[0]; if(!f)return; try{ const x=JSON.parse(await f.text()); if(x.type!=="vpre-timeline")throw 0; setDeal(x.deal); setItems(x.items); }catch{ alert("That file is not a timeline exported from this tool."); } e.target.value=""; };
  const reset=()=>{ if(confirm("Start a new timeline? Your current draft will be replaced.")){setDeal(blankDeal);setItems(initialItems);setTab("deal");} };

  return <main>
    <header className="topbar no-print">
      <div className="brand"><span className="brandmark">VP</span><span>Virtual Pro RE</span><b>Timeline Studio</b></div>
      <div className="top-actions"><span className={`save-state ${saved?"show":""}`}>✓ Saved on this device</span><button className="button quiet" onClick={()=>importRef.current?.click()}>Import</button><button className="button quiet" onClick={exportFile}>Share file</button><button className="button primary" onClick={()=>window.print()}>Print / PDF</button><input ref={importRef} hidden type="file" accept="application/json" onChange={importFile}/></div>
    </header>
    <section className="hero no-print">
      <div><p className="eyebrow">Hawaii transaction workspace</p><h1>Build a timeline your whole team can trust.</h1><p>Enter the deal once. Deadlines calculate automatically, stay editable, and print as a polished client-ready summary.</p></div>
      <div className="hero-stat"><span>{complete}/{total}</span><small>milestones complete</small><div className="progress"><i style={{width:`${total?complete/total*100:0}%`}}/></div></div>
    </section>
    <nav className="steps no-print" aria-label="Timeline steps">
      {[["deal","1","Deal details"],["timeline","2","Milestones"],["review","3","Review & share"]].map(([id,n,label])=><button key={id} className={tab===id?"active":""} onClick={()=>setTab(id as typeof tab)}><span>{n}</span>{label}</button>)}
    </nav>

    {tab==="deal"&&<section className="workspace no-print">
      <div className="section-head"><div><p className="eyebrow">Step 1</p><h2>Deal details</h2><p>These details appear on the final timeline.</p></div><button className="button quiet" onClick={reset}>New timeline</button></div>
      <div className="form-grid">
        <label className="wide">Property address<input autoFocus value={deal.address} onChange={e=>updateDeal("address",e.target.value)} placeholder="44-712 Hoonani Pl, Kaneohe, HI 96744"/></label>
        <label>Purchase price<input value={deal.price} onChange={e=>updateDeal("price",e.target.value)} placeholder="$1,250,000"/></label>
        <label>Acceptance date<input type="date" value={deal.acceptance} onChange={e=>updateDeal("acceptance",e.target.value)}/></label>
        <label>Scheduled closing<input type="date" value={deal.closing} onChange={e=>updateDeal("closing",e.target.value)}/></label>
        <label>Buyer(s)<input value={deal.buyer} onChange={e=>updateDeal("buyer",e.target.value)} placeholder="Buyer name(s)"/></label>
        <label>Seller(s)<input value={deal.seller} onChange={e=>updateDeal("seller",e.target.value)} placeholder="Seller name(s)"/></label>
        <label>Primary agent<input value={deal.agent} onChange={e=>updateDeal("agent",e.target.value)} placeholder="Agent name, license"/></label>
        <label>Escrow company<input value={deal.escrowCompany} onChange={e=>updateDeal("escrowCompany",e.target.value)} placeholder="Title Guaranty Hawaii"/></label>
        <label>Escrow officer<input value={deal.escrowOfficer} onChange={e=>updateDeal("escrowOfficer",e.target.value)} placeholder="Officer name"/></label>
        <label>Escrow number<input value={deal.escrowNumber} onChange={e=>updateDeal("escrowNumber",e.target.value)} placeholder="TBD"/></label>
      </div>
      <div className="footer-actions"><span>{deal.acceptance&&deal.closing?"Dates ready — milestones can be calculated.":"Add acceptance and closing dates to calculate the timeline."}</span><button className="button primary" onClick={()=>setTab("timeline")}>Build milestones →</button></div>
    </section>}

    {tab==="timeline"&&<section className="workspace no-print">
      <div className="section-head"><div><p className="eyebrow">Step 2</p><h2>Milestones</h2><p>Turn rows on or off, adjust the day count, and check off completed work.</p></div><div className="row-actions"><label className="check"><input type="checkbox" checked={sort} onChange={e=>setSort(e.target.checked)}/> Sort by date</label><button className="button quiet" onClick={addItem}>+ Add milestone</button></div></div>
      <div className="milestone-list">
        {dated.map(row=><article key={row.id} className={`milestone ${!row.enabled?"disabled":""} ${row.done?"done":""}`}>
          <input className="toggle" aria-label={`Include ${row.label}`} type="checkbox" checked={row.enabled} onChange={e=>updateItem(row.id,{enabled:e.target.checked})}/>
          <div className="ref">{row.ref}</div>
          <div className="milestone-main"><input className="label-edit" value={row.label} onChange={e=>updateItem(row.id,{label:e.target.value})}/><input className="note-edit" value={row.note} onChange={e=>updateItem(row.id,{note:e.target.value})} placeholder="Clarification"/></div>
          <div className="date-block"><strong>{pretty(row.date)}</strong><span>{row.business?"Business":"Calendar"} days</span></div>
          <div className="calc"><input type="number" value={row.days} onChange={e=>updateItem(row.id,{days:Number(e.target.value)})}/><select value={row.basis} onChange={e=>updateItem(row.id,{basis:e.target.value as Item["basis"]})}><option value="acceptance">from acceptance</option><option value="closing">from closing</option></select></div>
          <label className="done-box"><input type="checkbox" checked={row.done} onChange={e=>updateItem(row.id,{done:e.target.checked})}/><span>Done</span></label>
          {row.id.length>20&&<button className="remove" aria-label="Remove milestone" onClick={()=>setItems(x=>x.filter(i=>i.id!==row.id))}>×</button>}
        </article>)}
      </div>
      <div className="footer-actions"><span>{total} milestones included</span><button className="button primary" onClick={()=>setTab("review")}>Review timeline →</button></div>
    </section>}

    {tab==="review"&&<section className="review-wrap">
      <div className="review-tools no-print"><div><p className="eyebrow">Step 3</p><h2>Ready to share</h2><p>Use Share file so a teammate can continue editing, or Print / PDF for clients and records.</p></div><div><button className="button quiet" onClick={exportFile}>Share editable file</button><button className="button primary" onClick={()=>window.print()}>Print / Save PDF</button></div></div>
      <article className="paper">
        <header className="paper-head"><div className="paper-logo">VP</div><div><p>CONTINGENCY TIMELINE</p><h2>{deal.address||"Property address"}</h2></div><div className="prepared"><span>Prepared by</span><b>{deal.agent||"Virtual Pro RE"}</b></div></header>
        <div className="deal-summary"><div><span>Purchase price</span><b>{money(deal.price)}</b><span>Acceptance</span><b>{pretty(deal.acceptance)}</b></div><div><span>Scheduled closing</span><b>{pretty(deal.closing)}</b><span>Escrow</span><b>{deal.escrowCompany||"—"}{deal.escrowOfficer?` · ${deal.escrowOfficer}`:""}</b></div><div><span>Buyer</span><b>{deal.buyer||"—"}</b><span>Seller</span><b>{deal.seller||"—"}</b></div></div>
        <table><thead><tr><th>Ref</th><th>Milestone</th><th>Due date</th><th>Clarification</th><th>Status</th></tr></thead><tbody>{visible.map(x=><tr key={x.id} className={x.done?"complete":""}><td>{x.ref}</td><td>{x.label}</td><td>{pretty(x.date)}</td><td>{x.note}</td><td>{x.done?"Complete":"Open"}</td></tr>)}</tbody></table>
        <div className="special"><span>Special terms / notes</span><textarea value={deal.special} onChange={e=>updateDeal("special",e.target.value)} placeholder="Add transaction-specific notes here…"/></div>
        <footer><span>Prepared with Virtual Pro RE Timeline Studio</span><span>{new Intl.DateTimeFormat("en-US",{dateStyle:"long"}).format(new Date())}</span></footer>
      </article>
      <p className="disclaimer no-print">Timeline calculations are a planning aid. Always verify dates against the executed contract, addenda, applicable law, and escrow instructions.</p>
    </section>}
  </main>;
}
