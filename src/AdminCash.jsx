import { useEffect, useState } from "react";
import { addDoc, collection, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

export default function AdminCash() {
  const [entries,setEntries] = useState([]);
  const [form,setForm] = useState({type:"Received",method:"Cash",amount:"",reference:"",person:"",note:""});
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);

  useEffect(()=>onSnapshot(collection(db,"cashEntries"),s=>
    setEntries(s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0))),
    e=>setError(e.message)
  ),[]);

  const save = async e=>{
    e.preventDefault();
    const amount=Number(form.amount);
    if(!Number.isFinite(amount)||amount<=0)return setError("Valid amount enter karein.");
    setBusy(true);setError("");
    try{
      await addDoc(collection(db,"cashEntries"),{...form,amount,createdAt:serverTimestamp()});
      setForm({type:"Received",method:"Cash",amount:"",reference:"",person:"",note:""});
    }catch(e){setError(e.message);}
    finally{setBusy(false);}
  };

  const total = (type,method)=>entries.filter(x=>x.type===type&&x.method===method).reduce((s,x)=>s+Number(x.amount||0),0);
  const cashIn=total("Received","Cash");
  const onlineIn=total("Received","Online");
  const deposited=total("Deposited","Cash");
  const expenses=total("Expense","Cash");
  const balance=cashIn-deposited-expenses;

  return <section className="daily-module">
    <div className="daily-module-head"><div><h2>Cash Management</h2><p>Collection, deposits, expenses and online receipts</p></div></div>
    <div className="daily-kpis">
      <div><small>Cash Received</small><strong>₹{cashIn.toFixed(2)}</strong></div>
      <div><small>Online Received</small><strong>₹{onlineIn.toFixed(2)}</strong></div>
      <div><small>Cash Deposited</small><strong>₹{deposited.toFixed(2)}</strong></div>
      <div><small>Cash Balance</small><strong>₹{balance.toFixed(2)}</strong></div>
    </div>
    {error&&<p className="daily-error">{error}</p>}
    <form className="daily-panel" onSubmit={save}>
      <h3>Add Financial Entry</h3>
      <div className="daily-form-grid">
        <label>Entry Type<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option>Received</option><option>Deposited</option><option>Expense</option><option>Refund</option></select></label>
        <label>Payment Method<select value={form.method} onChange={e=>setForm({...form,method:e.target.value})}><option>Cash</option><option>Online</option></select></label>
        <label>Amount (₹)<input type="number" min="0.01" step="0.01" required value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label>
        <label>Rider / Person / Transaction ID<input value={form.person} onChange={e=>setForm({...form,person:e.target.value})}/></label>
        <label>Order / Deposit Reference<input value={form.reference} onChange={e=>setForm({...form,reference:e.target.value})}/></label>
        <label>Note<input value={form.note} onChange={e=>setForm({...form,note:e.target.value})}/></label>
      </div><button disabled={busy}>{busy?"Saving...":"Save Entry"}</button>
    </form>
    <div className="daily-panel"><h3>Transaction History</h3><div className="daily-table-wrap"><table className="daily-table"><thead><tr><th>Date & Time</th><th>Type</th><th>Method</th><th>Amount</th><th>Person / Transaction</th><th>Reference</th><th>Note</th></tr></thead><tbody>
      {entries.map(x=><tr key={x.id}><td>{x.createdAt?.toDate?x.createdAt.toDate().toLocaleString("en-IN"):"Saving..."}</td><td>{x.type}</td><td>{x.method}</td><td>₹{Number(x.amount).toFixed(2)}</td><td>{x.person||"-"}</td><td>{x.reference||"-"}</td><td>{x.note||"-"}</td></tr>)}
    </tbody></table></div></div>
    <p className="daily-note">Entries are recorded manually. Website payment gateway and automatic rider/order reconciliation are not connected yet.</p>
  </section>;
}
