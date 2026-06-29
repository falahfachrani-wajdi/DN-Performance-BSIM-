import { useState } from "react";

// ─── STATUS ──────────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  followup:     { label: "Follow Up",  color: "#92400E", bg: "#FEF3C7", pill: "#F59E0B", icon: "📞" },
  "janji temu": { label: "Janji Temu", color: "#1E40AF", bg: "#DBEAFE", pill: "#3B82F6", icon: "📅" },
  pending:      { label: "Pending",    color: "#6B21A8", bg: "#F3E8FF", pill: "#A855F7", icon: "⏳" },
  closing:      { label: "Closing",    color: "#065F46", bg: "#D1FAE5", pill: "#10B981", icon: "✅" },
  batal:        { label: "Batal",      color: "#991B1B", bg: "#FEE2E2", pill: "#EF4444", icon: "❌" },
};

const MONTHS = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];

const DEFAULT_PRODUCTS = [
  "Tabungan","Deposito","Giro","Kredit Investasi",
  "Kredit Modal Kerja","KPR","Bancassurance","Reksa Dana","Obligasi","Treasury",
];

// ─── CURRENCY ────────────────────────────────────────────────────────────────
const CURRENCIES = [
  { code: "IDR", symbol: "Rp",  locale: "id-ID", label: "IDR — Rupiah" },
  { code: "USD", symbol: "$",   locale: "en-US", label: "USD — Dollar" },
  { code: "FREE",symbol: "",    locale: "id-ID", label: "Format Bebas" },
];

function parseAmount(val) {
  return parseFloat(String(val || "0").replace(/[^0-9.]/g, "")) || 0;
}

function formatAccounting(val, currency) {
  const n = parseAmount(val);
  if (!n) return "–";
  if (currency.code === "FREE") return val;
  const formatted = n.toLocaleString(currency.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return `${currency.symbol} ${formatted}`;
}

function formatShort(val, currency) {
  const n = parseAmount(val);
  if (!n) return "–";
  if (currency.code === "FREE") return val;
  if (currency.code === "IDR") {
    if (n >= 1e12) return `Rp ${(n/1e12).toFixed(1)}T`;
    if (n >= 1e9)  return `Rp ${(n/1e9).toFixed(1)}M`;
    if (n >= 1e6)  return `Rp ${(n/1e6).toFixed(1)}Jt`;
    return `Rp ${n.toLocaleString("id-ID")}`;
  }
  if (n >= 1e9)  return `$ ${(n/1e9).toFixed(2)}B`;
  if (n >= 1e6)  return `$ ${(n/1e6).toFixed(2)}M`;
  if (n >= 1e3)  return `$ ${(n/1e3).toFixed(1)}K`;
  return `$ ${n.toFixed(2)}`;
}

// ─── UTILS ───────────────────────────────────────────────────────────────────
function uid() { return Math.random().toString(36).slice(2, 9); }
function getInitials(name) {
  return (name || "").split(" ").slice(0, 2).map(w => (w[0] || "").toUpperCase()).join("");
}

function emptyRow(marketerId, defaultProduk) {
  const now = new Date();
  return {
    id: uid(), marketerId,
    nasabah: "", produk: defaultProduk || DEFAULT_PRODUCTS[0],
    amount: "", status: "followup", catatan: "",
    tanggal: now.toISOString().slice(0, 10),
    jam: now.toTimeString().slice(0, 5),
    checked: false,
  };
}

function calcStats(rows) {
  const counts = {};
  Object.keys(STATUS_CONFIG).forEach(k => { counts[k] = 0; });
  let totalAmount = 0, closingAmount = 0;
  rows.forEach(r => {
    if (counts[r.status] !== undefined) counts[r.status]++;
    const n = parseAmount(r.amount);
    totalAmount += n;
    if (r.status === "closing") closingAmount += n;
  });
  return { counts, totalAmount, closingAmount };
}

// ─── INITIAL DATA ─────────────────────────────────────────────────────────────
const INIT_MARKETERS = [
  { id: uid(), name: "Fenny Rachman Agustine",     initial: "FR" },
  { id: uid(), name: "Ester Srimirna Butar Butar", initial: "ES" },
  { id: uid(), name: "Anissa Prillya",              initial: "AP" },
  { id: uid(), name: "Nova Ferdian",                initial: "NF" },
  { id: uid(), name: "Lorika",                      initial: "LO" },
];

function initPipelines() {
  const p = {};
  INIT_MARKETERS.forEach(m => { p[m.id] = [emptyRow(m.id, DEFAULT_PRODUCTS[0])]; });
  return p;
}

// ═════════════════════════════════════════════════════════════════════════════
// APP
// ═════════════════════════════════════════════════════════════════════════════
export default function App() {
  const now = new Date();
  const [marketers,    setMarketers]    = useState(INIT_MARKETERS);
  const [activeTab,    setActiveTab]    = useState(INIT_MARKETERS[0].id);
  const [pipelines,    setPipelines]    = useState(initPipelines);
  const [products,     setProducts]     = useState(DEFAULT_PRODUCTS);
  const [month,        setMonth]        = useState(now.getMonth());
  const [year,         setYear]         = useState(now.getFullYear());
  const [viewMode,     setViewMode]     = useState("pipeline");
  const [currency,     setCurrency]     = useState(CURRENCIES[0]);

  // report filter
  const [reportFilter, setReportFilter] = useState("all"); // all | followup | janji temu | pending | closing | batal

  // product modal
  const [showProdMgr,    setShowProdMgr]    = useState(false);
  const [newProdName,    setNewProdName]    = useState("");
  const [editProdIdx,    setEditProdIdx]    = useState(null);
  const [editProdVal,    setEditProdVal]    = useState("");

  // marketer
  const [showAddMktr,  setShowAddMktr]  = useState(false);
  const [newMktrName,  setNewMktrName]  = useState("");
  const [editingMktr,  setEditingMktr]  = useState(null);
  const [editMktrName, setEditMktrName] = useState("");

  // ── pipeline helpers ──────────────────────────────────────────────────────
  const addRow = mid =>
    setPipelines(p => ({ ...p, [mid]: [...(p[mid]||[]), emptyRow(mid, products[0])] }));
  const updateRow = (mid, rid, field, val) =>
    setPipelines(p => ({ ...p, [mid]: p[mid].map(r => r.id===rid ? {...r,[field]:val} : r) }));
  const deleteRow = (mid, rid) =>
    setPipelines(p => ({ ...p, [mid]: p[mid].filter(r => r.id!==rid) }));
  const toggleCheck = (mid, rid) =>
    setPipelines(p => ({ ...p, [mid]: p[mid].map(r => r.id===rid ? {...r, checked:!r.checked} : r) }));

  // ── marketer helpers ──────────────────────────────────────────────────────
  const addMarketer = () => {
    if (!newMktrName.trim()) return;
    const m = { id: uid(), name: newMktrName.trim(), initial: getInitials(newMktrName) };
    setMarketers(p => [...p, m]);
    setPipelines(p => ({ ...p, [m.id]: [emptyRow(m.id, products[0])] }));
    setActiveTab(m.id); setNewMktrName(""); setShowAddMktr(false);
  };
  const saveMarketerName = id => {
    if (!editMktrName.trim()) return;
    setMarketers(p => p.map(m => m.id===id ? {...m, name:editMktrName.trim(), initial:getInitials(editMktrName)} : m));
    setEditingMktr(null); setEditMktrName("");
  };
  const deleteMarketer = id => {
    if (marketers.length <= 1) return;
    const next = marketers.find(m => m.id !== id);
    setMarketers(p => p.filter(m => m.id!==id));
    setPipelines(p => { const c={...p}; delete c[id]; return c; });
    if (activeTab===id) setActiveTab(next?.id);
  };

  // ── product helpers ───────────────────────────────────────────────────────
  const addProduct = () => {
    if (!newProdName.trim() || products.includes(newProdName.trim())) return;
    setProducts(p => [...p, newProdName.trim()]); setNewProdName("");
  };
  const saveProduct = idx => {
    if (!editProdVal.trim()) return;
    setProducts(p => p.map((v,i) => i===idx ? editProdVal.trim() : v));
    setEditProdIdx(null); setEditProdVal("");
  };
  const deleteProduct = idx => setProducts(p => p.filter((_,i) => i!==idx));

  // ── global stats ──────────────────────────────────────────────────────────
  const allRows  = Object.values(pipelines).flat().filter(r => r.nasabah);
  const globalSt = calcStats(allRows);

  // ── summary all marketing ─────────────────────────────────────────────────
  const summaryRows = allRows.filter(r => reportFilter==="all" || r.status===reportFilter);

  return (
    <div style={{ fontFamily:"'Inter','Segoe UI','Helvetica Neue',sans-serif", background:"#EEF2F7", minHeight:"100vh", color:"#0F1E2E" }}>

      {/* ══════════ HEADER ══════════ */}
      <header style={{ background:"linear-gradient(160deg,#071929 0%,#0D2B45 55%,#0F3D60 100%)", padding:"26px 40px 0", position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute",top:-60,right:-60,width:280,height:280,borderRadius:"50%",border:"1px solid rgba(255,255,255,0.04)",pointerEvents:"none" }} />
        <div style={{ position:"absolute",top:-30,right:-30,width:200,height:200,borderRadius:"50%",border:"1px solid rgba(255,255,255,0.06)",pointerEvents:"none" }} />

        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:16,position:"relative" }}>
          <div>
            <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:6 }}>
              <div style={{ width:3,height:32,background:"#38BDF8",borderRadius:2 }} />
              <div>
                <div style={{ fontSize:10,letterSpacing:"0.2em",color:"#64A8CC",fontWeight:700,textTransform:"uppercase" }}>Pipeline Management System</div>
                <h1 style={{ margin:0,fontSize:24,fontWeight:800,color:"#F0F8FF",letterSpacing:"-0.5px",lineHeight:1.1 }}>Dessy Nurhayati</h1>
              </div>
            </div>
            <div style={{ fontSize:12,color:"#7BBAD8",paddingLeft:13 }}>Sales Performance Dashboard · {MONTHS[month]} {year}</div>
          </div>

          <div style={{ display:"flex",gap:8,alignItems:"center",flexWrap:"wrap" }}>
            {/* currency picker */}
            <select value={currency.code} onChange={e => setCurrency(CURRENCIES.find(c=>c.code===e.target.value))} style={hdrSel}>
              {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.label}</option>)}
            </select>
            <select value={month} onChange={e=>setMonth(+e.target.value)} style={hdrSel}>
              {MONTHS.map((m,i)=><option key={i} value={i}>{m}</option>)}
            </select>
            <input type="number" value={year} onChange={e=>setYear(+e.target.value)} style={{...hdrSel,width:72}} />
            <div style={{ display:"flex",background:"rgba(255,255,255,0.06)",borderRadius:8,padding:3,gap:2 }}>
              {[["pipeline","Pipeline"],["summary","Laporan"],["allsummary","All Summary"]].map(([v,l])=>(
                <button key={v} onClick={()=>setViewMode(v)} style={{
                  background:viewMode===v?"#FFFFFF":"transparent",
                  color:viewMode===v?"#0D2B45":"#94C5E0",
                  border:"none",borderRadius:6,padding:"5px 12px",fontSize:11,
                  fontWeight:viewMode===v?700:500,cursor:"pointer",whiteSpace:"nowrap",
                }}>{l}</button>
              ))}
            </div>
            <button onClick={()=>setShowProdMgr(true)} style={{ background:"rgba(56,189,248,0.12)",border:"1px solid rgba(56,189,248,0.3)",color:"#7DD3F8",borderRadius:8,padding:"6px 13px",fontSize:12,fontWeight:600,cursor:"pointer" }}>
              ⚙ Produk
            </button>
          </div>
        </div>

        {/* KPI strip */}
        <div style={{ display:"grid",gridTemplateColumns:`repeat(${Object.keys(STATUS_CONFIG).length+1},1fr)`,gap:1,marginTop:20,borderTop:"1px solid rgba(255,255,255,0.07)" }}>
          <div style={{ padding:"14px 16px",borderRight:"1px solid rgba(255,255,255,0.05)" }}>
            <div style={{ fontSize:26,fontWeight:800,color:"#FFF",lineHeight:1 }}>{allRows.length}</div>
            <div style={{ fontSize:10,fontWeight:700,color:"#38BDF8",textTransform:"uppercase",letterSpacing:"0.12em",marginTop:4 }}>Total Nasabah</div>
            <div style={{ fontSize:10,color:"#6CA4C0",marginTop:2 }}>aktif</div>
          </div>
          {Object.entries(STATUS_CONFIG).map(([k,v])=>(
            <div key={k} style={{ padding:"14px 16px",borderRight:"1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ fontSize:26,fontWeight:800,color:"#FFF",lineHeight:1 }}>{globalSt.counts[k]||0}</div>
              <div style={{ fontSize:10,fontWeight:700,color:v.pill,textTransform:"uppercase",letterSpacing:"0.1em",marginTop:4 }}>{v.icon} {v.label}</div>
              {k==="closing" && <div style={{ fontSize:10,color:"#34D399",marginTop:2 }}>{formatShort(globalSt.closingAmount,currency)}</div>}
              {k!=="closing" && <div style={{ fontSize:10,color:"#6CA4C0",marginTop:2 }}>&nbsp;</div>}
            </div>
          ))}
        </div>
      </header>

      <div style={{ padding:"24px 40px" }}>

        {/* ══════════ PIPELINE VIEW ══════════ */}
        {viewMode==="pipeline" && (
          <div>
            {/* Marketer cards */}
            <div style={{ display:"flex",gap:10,marginBottom:20,flexWrap:"wrap",alignItems:"stretch" }}>
              {marketers.map(m=>{
                const isActive = m.id===activeTab;
                const mRows    = (pipelines[m.id]||[]).filter(r=>r.nasabah);
                const mSt      = calcStats(mRows);
                return (
                  <button key={m.id} onClick={()=>setActiveTab(m.id)} style={{
                    background:isActive?"#FFFFFF":"rgba(255,255,255,0.65)",
                    border:isActive?"2px solid #0D2B45":"1.5px solid #D1DCE8",
                    borderRadius:12,padding:"10px 16px",cursor:"pointer",textAlign:"left",
                    boxShadow:isActive?"0 4px 18px rgba(13,43,69,0.14)":"0 1px 4px rgba(13,43,69,0.06)",
                    minWidth:160,position:"relative",outline:"none",
                  }}>
                    <div style={{ display:"flex",alignItems:"center",gap:9 }}>
                      <div style={{
                        width:34,height:34,borderRadius:"50%",flexShrink:0,
                        background:isActive?"linear-gradient(135deg,#0D2B45,#1E5C8A)":"#E0EAF4",
                        display:"flex",alignItems:"center",justifyContent:"center",
                        fontSize:12,fontWeight:800,color:isActive?"#FFF":"#4B7094",
                      }}>{m.initial||getInitials(m.name)}</div>
                      <div style={{ flex:1,minWidth:0 }}>
                        {editingMktr===m.id ? (
                          <div onClick={e=>e.stopPropagation()} style={{ display:"flex",gap:4 }}>
                            <input autoFocus value={editMktrName} onChange={e=>setEditMktrName(e.target.value)}
                              onKeyDown={e=>{ if(e.key==="Enter") saveMarketerName(m.id); if(e.key==="Escape") setEditingMktr(null); }}
                              style={{ fontSize:12,border:"1px solid #3B82F6",borderRadius:4,padding:"2px 6px",width:"100%",outline:"none" }} />
                            <span onClick={()=>saveMarketerName(m.id)} style={{ cursor:"pointer",color:"#10B981",fontSize:14 }}>✓</span>
                          </div>
                        ) : (
                          <>
                            <div style={{ fontSize:12,fontWeight:700,color:isActive?"#0D2B45":"#2C4A62",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",maxWidth:120 }}>{m.name}</div>
                            <div style={{ fontSize:10,color:"#7899B0",marginTop:1 }}>
                              {mRows.length} nasabah · <span style={{ color:"#10B981",fontWeight:600 }}>{mSt.counts.closing||0} closing</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    {/* status bar */}
                    <div style={{ display:"flex",gap:3,marginTop:8 }}>
                      {Object.entries(STATUS_CONFIG).map(([k,v])=>(
                        <div key={k} title={v.label} style={{ flex:1,height:3,borderRadius:2,background:(mSt.counts[k]||0)>0?v.pill:"#E0EAF4" }} />
                      ))}
                    </div>
                    {isActive && (
                      <div style={{ position:"absolute",top:6,right:8,display:"flex",gap:4 }}>
                        <span onClick={e=>{e.stopPropagation();setEditingMktr(m.id);setEditMktrName(m.name);}} style={{ fontSize:11,color:"#7899B0",cursor:"pointer" }}>✏</span>
                        {marketers.length>1 && <span onClick={e=>{e.stopPropagation();deleteMarketer(m.id);}} style={{ fontSize:11,color:"#EF4444",cursor:"pointer",opacity:0.6 }}>✕</span>}
                      </div>
                    )}
                  </button>
                );
              })}
              {showAddMktr ? (
                <div style={{ display:"flex",gap:6,alignItems:"center",background:"#FFF",border:"1.5px solid #3B82F6",borderRadius:12,padding:"8px 12px" }}>
                  <input autoFocus placeholder="Nama marketing baru..." value={newMktrName}
                    onChange={e=>setNewMktrName(e.target.value)}
                    onKeyDown={e=>{ if(e.key==="Enter") addMarketer(); if(e.key==="Escape") setShowAddMktr(false); }}
                    style={{ fontSize:13,border:"none",outline:"none",minWidth:180 }} />
                  <button onClick={addMarketer} style={btnPrim}>Tambah</button>
                  <button onClick={()=>setShowAddMktr(false)} style={{ background:"none",border:"none",color:"#6B8299",cursor:"pointer",fontSize:12 }}>Batal</button>
                </div>
              ) : (
                <button onClick={()=>setShowAddMktr(true)} style={{ background:"none",border:"1.5px dashed #A8C5DC",borderRadius:12,padding:"10px 18px",color:"#5A8CAA",fontSize:12,fontWeight:600,cursor:"pointer" }}>
                  + Tambah Marketing
                </button>
              )}
            </div>

            {/* Pipeline table */}
            {marketers.filter(m=>m.id===activeTab).map(m=>{
              const rows = pipelines[m.id]||[];
              const mSt  = calcStats(rows.filter(r=>r.nasabah));
              return (
                <div key={m.id}>
                  {/* status badges */}
                  <div style={{ display:"flex",gap:8,marginBottom:14,flexWrap:"wrap" }}>
                    {Object.entries(STATUS_CONFIG).map(([k,v])=>(
                      <div key={k} style={{ background:v.bg,borderRadius:8,padding:"7px 13px",display:"flex",gap:7,alignItems:"center" }}>
                        <span style={{ fontSize:13 }}>{v.icon}</span>
                        <span style={{ fontSize:12,fontWeight:600,color:v.color }}>{v.label}</span>
                        <span style={{ fontSize:19,fontWeight:800,color:v.color }}>{mSt.counts[k]||0}</span>
                      </div>
                    ))}
                    <div style={{ marginLeft:"auto",background:"#EEF6FF",borderRadius:8,padding:"7px 16px",display:"flex",gap:10,alignItems:"center" }}>
                      <span style={{ fontSize:11,color:"#3B82F6",fontWeight:600 }}>Total AUM</span>
                      <span style={{ fontSize:16,fontWeight:800,color:"#1E3A5F" }}>{formatShort(mSt.totalAmount,currency)}</span>
                      <span style={{ fontSize:11,color:"#10B981",fontWeight:700 }}>| Closing {formatShort(mSt.closingAmount,currency)}</span>
                    </div>
                  </div>

                  <div style={card}>
                    <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 20px",borderBottom:"1px solid #EDF2F7" }}>
                      <div>
                        <div style={{ fontSize:14,fontWeight:700,color:"#0D2B45" }}>Pipeline Nasabah</div>
                        <div style={{ fontSize:12,color:"#7899B0",marginTop:1 }}>{m.name} · {MONTHS[month]} {year}</div>
                      </div>
                      <button onClick={()=>addRow(m.id)} style={btnPrim}>+ Tambah Nasabah</button>
                    </div>

                    <div style={{ overflowX:"auto" }}>
                      <table style={{ width:"100%",borderCollapse:"collapse",fontSize:13 }}>
                        <thead>
                          <tr style={{ background:"#F5F8FB" }}>
                            {["#","✓","Tanggal","Jam","Nama Nasabah","Produk",`Amount (${currency.code})`,"Status","Catatan",""].map(h=>(
                              <th key={h} style={thS}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r,idx)=>(
                            <tr key={r.id} style={{ borderBottom:"1px solid #EDF2F7",background:r.checked?"#F0FDF4":"transparent",opacity:r.checked?0.7:1 }}>
                              <td style={{...tdS,color:"#9BADC0",fontWeight:600,textAlign:"center",width:28}}>{idx+1}</td>
                              {/* checkbox */}
                              <td style={{...tdS,textAlign:"center",width:32}}>
                                <input type="checkbox" checked={!!r.checked} onChange={()=>toggleCheck(m.id,r.id)}
                                  style={{ width:15,height:15,cursor:"pointer",accentColor:"#10B981" }} />
                              </td>
                              <td style={{...tdS,minWidth:120}}>
                                <input type="date" value={r.tanggal||""} onChange={e=>updateRow(m.id,r.id,"tanggal",e.target.value)} style={{...cellIn,fontSize:12}} />
                              </td>
                              <td style={{...tdS,minWidth:80}}>
                                <input type="time" value={r.jam||""} onChange={e=>updateRow(m.id,r.id,"jam",e.target.value)} style={{...cellIn,fontSize:12}} />
                              </td>
                              <td style={{...tdS,minWidth:150}}>
                                <input placeholder="Nama nasabah..." value={r.nasabah} onChange={e=>updateRow(m.id,r.id,"nasabah",e.target.value)} style={cellIn} />
                              </td>
                              <td style={{...tdS,minWidth:140}}>
                                <select value={r.produk} onChange={e=>updateRow(m.id,r.id,"produk",e.target.value)} style={cellSel}>
                                  {products.map(p=><option key={p}>{p}</option>)}
                                </select>
                              </td>
                              {/* amount — accounting format input */}
                              <td style={{...tdS,minWidth:150}}>
                                <div style={{ display:"flex",alignItems:"center",gap:4 }}>
                                  {currency.code!=="FREE" && <span style={{ fontSize:11,color:"#9BADC0",flexShrink:0 }}>{currency.symbol}</span>}
                                  <input placeholder="0" value={r.amount}
                                    onChange={e=>updateRow(m.id,r.id,"amount",e.target.value)}
                                    style={{...cellIn,textAlign:"right",fontVariantNumeric:"tabular-nums",fontFeatureSettings:'"tnum"',flex:1}} />
                                </div>
                              </td>
                              <td style={{...tdS,minWidth:126}}>
                                <select value={r.status} onChange={e=>updateRow(m.id,r.id,"status",e.target.value)}
                                  style={{...cellSel,background:STATUS_CONFIG[r.status]?.bg,color:STATUS_CONFIG[r.status]?.color,fontWeight:700}}>
                                  {Object.entries(STATUS_CONFIG).map(([k,v])=><option key={k} value={k}>{v.icon} {v.label}</option>)}
                                </select>
                              </td>
                              <td style={{...tdS,minWidth:170}}>
                                <input placeholder="Catatan..." value={r.catatan} onChange={e=>updateRow(m.id,r.id,"catatan",e.target.value)} style={cellIn} />
                              </td>
                              <td style={{...tdS,textAlign:"center",width:34}}>
                                <button onClick={()=>deleteRow(m.id,r.id)} style={{ background:"none",border:"none",cursor:"pointer",color:"#EF4444",fontSize:13,opacity:0.4 }}
                                  onMouseEnter={e=>e.currentTarget.style.opacity=1} onMouseLeave={e=>e.currentTarget.style.opacity=0.4}>✕</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div style={{ padding:"12px 20px",display:"flex",justifyContent:"space-between",alignItems:"center",borderTop:"1px solid #EDF2F7" }}>
                      <button onClick={()=>addRow(m.id)} style={{ background:"none",border:"1.5px dashed #BFDBFE",color:"#3B82F6",borderRadius:7,padding:"6px 14px",fontSize:12,fontWeight:600,cursor:"pointer" }}>+ Baris Baru</button>
                      <div style={{ fontSize:11,color:"#7899B0" }}>{rows.filter(r=>r.nasabah).length} nasabah · {rows.filter(r=>r.checked).length} selesai ditandai</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ══════════ LAPORAN PER MARKETING ══════════ */}
        {viewMode==="summary" && (
          <div>
            {/* filter tabs */}
            <div style={{ display:"flex",gap:6,marginBottom:18,flexWrap:"wrap",alignItems:"center" }}>
              <span style={{ fontSize:11,fontWeight:700,color:"#7899B0",textTransform:"uppercase",letterSpacing:"0.12em",marginRight:4 }}>Filter Status:</span>
              {[["all","Semua","#0D2B45","#EEF2F7"],...Object.entries(STATUS_CONFIG).map(([k,v])=>[k,`${v.icon} ${v.label}`,v.color,v.bg])].map(([k,l,col,bg])=>(
                <button key={k} onClick={()=>setReportFilter(k)} style={{
                  background:reportFilter===k?col:bg,
                  color:reportFilter===k?"#FFF":col,
                  border:`1.5px solid ${col}`,
                  borderRadius:20,padding:"4px 14px",fontSize:12,fontWeight:600,cursor:"pointer",
                }}>{l}</button>
              ))}
            </div>

            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(340px,1fr))",gap:16 }}>
              {marketers.map(m=>{
                const rows = (pipelines[m.id]||[]).filter(r=>r.nasabah && (reportFilter==="all"||r.status===reportFilter));
                const allMRows = (pipelines[m.id]||[]).filter(r=>r.nasabah);
                const mSt  = calcStats(allMRows);
                if(reportFilter!=="all" && rows.length===0) return null;
                return (
                  <div key={m.id} style={{...card}}>
                    {/* card header */}
                    <div style={{ background:"linear-gradient(90deg,#0D2B45,#1A4A72)",padding:"14px 18px",display:"flex",alignItems:"center",gap:12 }}>
                      <div style={{ width:38,height:38,borderRadius:"50%",background:"rgba(255,255,255,0.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:800,color:"#FFF" }}>
                        {m.initial||getInitials(m.name)}
                      </div>
                      <div>
                        <div style={{ fontWeight:700,fontSize:14,color:"#FFF" }}>{m.name}</div>
                        <div style={{ fontSize:11,color:"#7BBAD8" }}>{allMRows.length} nasabah · {formatShort(mSt.totalAmount,currency)} AUM</div>
                      </div>
                      <div style={{ marginLeft:"auto",textAlign:"right" }}>
                        <div style={{ background:"rgba(52,211,153,0.2)",border:"1px solid rgba(52,211,153,0.4)",color:"#6EE7B7",fontWeight:700,fontSize:12,borderRadius:8,padding:"3px 10px" }}>
                          ✅ {mSt.counts.closing||0} Closing
                        </div>
                        <div style={{ fontSize:11,color:"#34D399",marginTop:4 }}>{formatShort(mSt.closingAmount,currency)}</div>
                      </div>
                    </div>

                    {/* status pills */}
                    <div style={{ padding:"10px 14px",display:"flex",gap:5,flexWrap:"wrap",borderBottom:"1px solid #EDF2F7" }}>
                      {Object.entries(STATUS_CONFIG).map(([k,v])=>(
                        <span key={k} style={{ fontSize:11,padding:"3px 9px",borderRadius:20,background:reportFilter===k||reportFilter==="all"?v.bg:"#F5F8FB",color:v.color,fontWeight:700,border:`1px solid ${(mSt.counts[k]||0)>0?v.pill:"transparent"}` }}>
                          {v.icon} {v.label} {mSt.counts[k]||0}
                        </span>
                      ))}
                    </div>

                    {/* checklist rows */}
                    <div style={{ padding:"8px 0" }}>
                      {rows.length===0 && (
                        <div style={{ textAlign:"center",color:"#9BADC0",padding:"20px 0",fontSize:13 }}>Tidak ada data untuk filter ini</div>
                      )}
                      {rows.map((r,idx)=>{
                        const sv = STATUS_CONFIG[r.status];
                        return (
                          <div key={r.id} style={{ display:"flex",alignItems:"flex-start",gap:10,padding:"9px 18px",borderBottom:"1px solid #F5F8FB",background:r.checked?"#F0FDF4":"transparent" }}>
                            <input type="checkbox" checked={!!r.checked}
                              onChange={()=>toggleCheck(m.id,r.id)}
                              style={{ width:15,height:15,marginTop:2,cursor:"pointer",accentColor:"#10B981",flexShrink:0 }} />
                            <div style={{ flex:1,minWidth:0 }}>
                              <div style={{ display:"flex",alignItems:"center",gap:8,flexWrap:"wrap" }}>
                                <span style={{ fontWeight:700,fontSize:13,color:r.checked?"#6B7280":"#0D2B45",textDecoration:r.checked?"line-through":"none" }}>{r.nasabah}</span>
                                <span style={{ fontSize:10,padding:"2px 8px",borderRadius:20,background:sv?.bg,color:sv?.color,fontWeight:700 }}>{sv?.icon} {sv?.label}</span>
                                {r.amount && <span style={{ fontSize:12,fontWeight:700,color:"#1E3A5F" }}>{formatAccounting(r.amount,currency)}</span>}
                              </div>
                              <div style={{ display:"flex",gap:12,marginTop:4,flexWrap:"wrap" }}>
                                <span style={{ fontSize:11,color:"#7899B0" }}>📅 {r.tanggal||"–"} {r.jam||""}</span>
                                <span style={{ fontSize:11,color:"#7899B0" }}>🏦 {r.produk}</span>
                                {r.catatan && <span style={{ fontSize:11,color:"#7899B0" }}>📝 {r.catatan}</span>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══════════ ALL SUMMARY ══════════ */}
        {viewMode==="allsummary" && (
          <div>
            <div style={{ fontSize:10,fontWeight:700,letterSpacing:"0.16em",textTransform:"uppercase",color:"#7899B0",marginBottom:6 }}>
              Summary Semua Marketing — {MONTHS[month]} {year}
            </div>

            {/* grand totals */}
            <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:10,marginBottom:20 }}>
              <div style={{...statCard,"--acc":"#38BDF8"}}>
                <div style={{ fontSize:28,fontWeight:800,color:"#0D2B45" }}>{allRows.length}</div>
                <div style={{ fontSize:10,fontWeight:700,color:"#38BDF8",textTransform:"uppercase",letterSpacing:"0.1em",marginTop:3 }}>Total Nasabah</div>
                <div style={{ fontSize:11,color:"#6CA4C0",marginTop:2 }}>{marketers.length} marketing</div>
              </div>
              {Object.entries(STATUS_CONFIG).map(([k,v])=>(
                <div key={k} style={{ background:v.bg,borderRadius:10,padding:"12px 14px",borderLeft:`3px solid ${v.pill}` }}>
                  <div style={{ fontSize:28,fontWeight:800,color:v.color }}>{globalSt.counts[k]||0}</div>
                  <div style={{ fontSize:10,fontWeight:700,color:v.color,textTransform:"uppercase",letterSpacing:"0.08em",marginTop:3 }}>{v.icon} {v.label}</div>
                  {k==="closing" && <div style={{ fontSize:11,color:v.color,marginTop:2,fontWeight:600 }}>{formatShort(globalSt.closingAmount,currency)}</div>}
                </div>
              ))}
              <div style={{ background:"#EEF6FF",borderRadius:10,padding:"12px 14px",borderLeft:"3px solid #3B82F6" }}>
                <div style={{ fontSize:20,fontWeight:800,color:"#1E3A5F" }}>{formatShort(globalSt.totalAmount,currency)}</div>
                <div style={{ fontSize:10,fontWeight:700,color:"#3B82F6",textTransform:"uppercase",letterSpacing:"0.08em",marginTop:3 }}>Total AUM</div>
                <div style={{ fontSize:11,color:"#3B82F6",marginTop:2,fontWeight:600 }}>Closing {formatShort(globalSt.closingAmount,currency)}</div>
              </div>
            </div>

            {/* filter + pickup list */}
            <div style={{ display:"flex",gap:6,marginBottom:14,flexWrap:"wrap",alignItems:"center" }}>
              <span style={{ fontSize:11,fontWeight:700,color:"#7899B0",textTransform:"uppercase",letterSpacing:"0.12em",marginRight:4 }}>Pickup List:</span>
              {[["all","📋 Semua","#0D2B45","#E8EDF2"],...Object.entries(STATUS_CONFIG).map(([k,v])=>[k,`${v.icon} ${v.label}`,v.color,v.bg])].map(([k,l,col,bg])=>(
                <button key={k} onClick={()=>setReportFilter(k)} style={{
                  background:reportFilter===k?col:bg,
                  color:reportFilter===k?"#FFF":col,
                  border:`1.5px solid ${col}40`,
                  borderRadius:20,padding:"4px 13px",fontSize:12,fontWeight:600,cursor:"pointer",
                }}>{l}</button>
              ))}
            </div>

            {/* per-marketer summary table */}
            <div style={{...card,marginBottom:20}}>
              <div style={{ padding:"14px 20px",borderBottom:"1px solid #EDF2F7",fontWeight:700,fontSize:14,color:"#0D2B45" }}>
                Ringkasan per Marketing
              </div>
              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%",borderCollapse:"collapse",fontSize:13 }}>
                  <thead>
                    <tr style={{ background:"#F5F8FB" }}>
                      <th style={thS}>Marketing</th>
                      {Object.entries(STATUS_CONFIG).map(([k,v])=>(
                        <th key={k} style={{...thS,color:v.color}}>{v.icon} {v.label}</th>
                      ))}
                      <th style={thS}>Total</th>
                      <th style={thS}>AUM</th>
                      <th style={thS}>Closing Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {marketers.map(m=>{
                      const mRows = (pipelines[m.id]||[]).filter(r=>r.nasabah);
                      const mSt   = calcStats(mRows);
                      return (
                        <tr key={m.id} style={{ borderBottom:"1px solid #EDF2F7" }}
                          onMouseEnter={e=>e.currentTarget.style.background="#F7FAFD"}
                          onMouseLeave={e=>e.currentTarget.style.background=""}>
                          <td style={{...tdS,fontWeight:700,color:"#0D2B45"}}>
                            <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                              <div style={{ width:28,height:28,borderRadius:"50%",background:"#0D2B45",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,color:"#FFF",flexShrink:0 }}>
                                {m.initial||getInitials(m.name)}
                              </div>
                              {m.name}
                            </div>
                          </td>
                          {Object.keys(STATUS_CONFIG).map(k=>(
                            <td key={k} style={{...tdS,textAlign:"center"}}>
                              <span style={{ fontSize:15,fontWeight:800,color:STATUS_CONFIG[k].color }}>{mSt.counts[k]||0}</span>
                            </td>
                          ))}
                          <td style={{...tdS,textAlign:"center",fontWeight:700}}>{mRows.length}</td>
                          <td style={{...tdS,fontVariantNumeric:"tabular-nums",color:"#1E3A5F",fontWeight:600}}>{formatShort(mSt.totalAmount,currency)}</td>
                          <td style={{...tdS,fontVariantNumeric:"tabular-nums",color:"#065F46",fontWeight:700}}>{formatShort(mSt.closingAmount,currency)}</td>
                        </tr>
                      );
                    })}
                    {/* totals row */}
                    <tr style={{ background:"#F0F9FF",borderTop:"2px solid #BFDBFE" }}>
                      <td style={{...tdS,fontWeight:800,color:"#0D2B45"}}>TOTAL</td>
                      {Object.keys(STATUS_CONFIG).map(k=>(
                        <td key={k} style={{...tdS,textAlign:"center"}}>
                          <span style={{ fontSize:15,fontWeight:800,color:STATUS_CONFIG[k].color }}>{globalSt.counts[k]||0}</span>
                        </td>
                      ))}
                      <td style={{...tdS,textAlign:"center",fontWeight:800}}>{allRows.length}</td>
                      <td style={{...tdS,fontWeight:800,color:"#1E3A5F"}}>{formatShort(globalSt.totalAmount,currency)}</td>
                      <td style={{...tdS,fontWeight:800,color:"#065F46"}}>{formatShort(globalSt.closingAmount,currency)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pickup list — filtered nasabah across all marketers */}
            <div style={card}>
              <div style={{ padding:"14px 20px",borderBottom:"1px solid #EDF2F7",display:"flex",justifyContent:"space-between",alignItems:"center" }}>
                <div>
                  <div style={{ fontWeight:700,fontSize:14,color:"#0D2B45" }}>
                    Pickup List {reportFilter!=="all" ? `— ${STATUS_CONFIG[reportFilter]?.icon} ${STATUS_CONFIG[reportFilter]?.label}` : "— Semua Status"}
                  </div>
                  <div style={{ fontSize:12,color:"#7899B0",marginTop:1 }}>{MONTHS[month]} {year} · {summaryRows.length} nasabah</div>
                </div>
              </div>
              {summaryRows.length===0 && (
                <div style={{ textAlign:"center",color:"#9BADC0",padding:"32px 0",fontSize:13 }}>Tidak ada data untuk filter ini</div>
              )}
              {Object.entries(STATUS_CONFIG).map(([statusKey,sv])=>{
                const sRows = summaryRows.filter(r=>r.status===statusKey);
                if(sRows.length===0) return null;
                if(reportFilter!=="all" && reportFilter!==statusKey) return null;
                return (
                  <div key={statusKey}>
                    <div style={{ padding:"8px 20px",background:sv.bg,display:"flex",alignItems:"center",gap:8 }}>
                      <span style={{ fontSize:14 }}>{sv.icon}</span>
                      <span style={{ fontSize:12,fontWeight:700,color:sv.color,textTransform:"uppercase",letterSpacing:"0.1em" }}>{sv.label}</span>
                      <span style={{ fontSize:12,fontWeight:800,color:sv.color,marginLeft:4 }}>{sRows.length}</span>
                    </div>
                    {sRows.map((r,idx)=>{
                      const mktr = marketers.find(m=>(pipelines[m.id]||[]).some(row=>row.id===r.id));
                      return (
                        <div key={r.id} style={{ display:"flex",alignItems:"flex-start",gap:12,padding:"10px 20px",borderBottom:"1px solid #F5F8FB",background:r.checked?"#F0FDF4":"transparent" }}>
                          <div style={{ fontSize:11,color:"#C0CCDA",fontWeight:700,minWidth:20,marginTop:2 }}>{idx+1}</div>
                          <input type="checkbox" checked={!!r.checked}
                            onChange={()=>{ if(mktr) toggleCheck(mktr.id,r.id); }}
                            style={{ width:15,height:15,marginTop:3,cursor:"pointer",accentColor:"#10B981",flexShrink:0 }} />
                          <div style={{ flex:1 }}>
                            <div style={{ display:"flex",alignItems:"center",gap:8,flexWrap:"wrap" }}>
                              <span style={{ fontWeight:700,fontSize:13,color:r.checked?"#6B7280":"#0D2B45",textDecoration:r.checked?"line-through":"none" }}>{r.nasabah}</span>
                              {r.amount && <span style={{ fontSize:12,fontWeight:700,color:"#1E3A5F",background:"#EEF6FF",padding:"1px 8px",borderRadius:6 }}>{formatAccounting(r.amount,currency)}</span>}
                              {mktr && <span style={{ fontSize:11,color:"#7899B0",background:"#F5F8FB",padding:"1px 8px",borderRadius:6 }}>{mktr.name}</span>}
                            </div>
                            <div style={{ display:"flex",gap:12,marginTop:4,flexWrap:"wrap" }}>
                              <span style={{ fontSize:11,color:"#7899B0" }}>📅 {r.tanggal||"–"} {r.jam||""}</span>
                              <span style={{ fontSize:11,color:"#7899B0" }}>🏦 {r.produk}</span>
                              {r.catatan && <span style={{ fontSize:11,color:"#7899B0" }}>📝 {r.catatan}</span>}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ══════════ PRODUCT MODAL ══════════ */}
      {showProdMgr && (
        <div style={{ position:"fixed",inset:0,background:"rgba(7,25,41,0.55)",zIndex:100,display:"flex",alignItems:"center",justifyContent:"center" }}
          onClick={()=>setShowProdMgr(false)}>
          <div style={{ background:"#FFF",borderRadius:16,padding:"28px 28px 24px",width:420,maxWidth:"92vw",boxShadow:"0 20px 60px rgba(7,25,41,0.25)",maxHeight:"80vh",display:"flex",flexDirection:"column" }}
            onClick={e=>e.stopPropagation()}>
            <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18 }}>
              <div>
                <div style={{ fontWeight:800,fontSize:16,color:"#0D2B45" }}>Kelola Produk</div>
                <div style={{ fontSize:12,color:"#7899B0",marginTop:2 }}>Tambah, edit, atau hapus jenis produk</div>
              </div>
              <button onClick={()=>setShowProdMgr(false)} style={{ background:"none",border:"none",fontSize:20,cursor:"pointer",color:"#9BADC0" }}>✕</button>
            </div>
            <div style={{ flex:1,overflowY:"auto",marginBottom:14 }}>
              {products.map((p,i)=>(
                <div key={i} style={{ display:"flex",gap:8,alignItems:"center",padding:"7px 0",borderBottom:"1px solid #EDF2F7" }}>
                  {editProdIdx===i ? (
                    <>
                      <input autoFocus value={editProdVal} onChange={e=>setEditProdVal(e.target.value)}
                        onKeyDown={e=>{ if(e.key==="Enter") saveProduct(i); if(e.key==="Escape") setEditProdIdx(null); }}
                        style={{ flex:1,border:"1px solid #3B82F6",borderRadius:6,padding:"5px 8px",fontSize:13,outline:"none" }} />
                      <button onClick={()=>saveProduct(i)} style={{...btnSm,background:"#10B981",color:"#FFF"}}>✓</button>
                      <button onClick={()=>setEditProdIdx(null)} style={{...btnSm,background:"#F0F4F8",color:"#6B8299"}}>✕</button>
                    </>
                  ) : (
                    <>
                      <span style={{ flex:1,fontSize:13,color:"#1A2636",fontWeight:500 }}>{p}</span>
                      <button onClick={()=>{setEditProdIdx(i);setEditProdVal(p);}} style={{...btnSm,background:"#EEF6FF",color:"#3B82F6"}}>Edit</button>
                      <button onClick={()=>deleteProduct(i)} style={{...btnSm,background:"#FEE2E2",color:"#EF4444"}}>Hapus</button>
                    </>
                  )}
                </div>
              ))}
            </div>
            <div style={{ display:"flex",gap:8 }}>
              <input placeholder="Nama produk baru..." value={newProdName}
                onChange={e=>setNewProdName(e.target.value)}
                onKeyDown={e=>{ if(e.key==="Enter") addProduct(); }}
                style={{ flex:1,border:"1.5px solid #D1DCE8",borderRadius:8,padding:"8px 11px",fontSize:13,outline:"none" }} />
              <button onClick={addProduct} style={btnPrim}>+ Tambah</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── STYLE CONSTANTS ─────────────────────────────────────────────────────────
const hdrSel = {
  background:"rgba(255,255,255,0.09)",border:"1px solid rgba(255,255,255,0.18)",
  borderRadius:7,color:"#FFF",padding:"5px 10px",fontSize:12,outline:"none",cursor:"pointer",
};
const card = {
  background:"#FFF",borderRadius:14,
  boxShadow:"0 1px 4px rgba(13,43,69,0.07),0 6px 20px rgba(13,43,69,0.04)",overflow:"hidden",
};
const statCard = {
  background:"#FFF",borderRadius:10,padding:"12px 14px",
  boxShadow:"0 1px 4px rgba(13,43,69,0.07)",borderLeft:"3px solid #38BDF8",
};
const thS = {
  padding:"9px 10px",textAlign:"left",fontSize:10,fontWeight:700,
  color:"#7899B0",textTransform:"uppercase",letterSpacing:"0.08em",
  borderBottom:"2px solid #E2EAF2",whiteSpace:"nowrap",
};
const tdS = { padding:"8px 10px",verticalAlign:"middle" };
const cellIn = {
  width:"100%",border:"1px solid transparent",borderRadius:5,
  padding:"5px 7px",fontSize:13,color:"#1A2636",background:"transparent",
  outline:"none",boxSizing:"border-box",
};
const cellSel = {
  width:"100%",border:"1px solid transparent",borderRadius:5,
  padding:"5px 7px",fontSize:13,color:"#1A2636",background:"transparent",
  outline:"none",cursor:"pointer",
};
const btnPrim = {
  background:"#0D2B45",color:"#FFF",border:"none",borderRadius:8,
  padding:"7px 15px",fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap",
};
const btnSm = {
  border:"none",borderRadius:6,padding:"4px 10px",fontSize:11,fontWeight:600,cursor:"pointer",
};
