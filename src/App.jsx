import { useState, useEffect, useCallback, useRef } from "react";

// ─── CONFIG ───────────────────────────────────────────────────────────────────
// Preencha estes dois valores (o Client ID do Google não é segredo) para ativar o login.
// Enquanto o Client ID for o de exemplo, o site roda em modo demonstração (sem login, sem Drive).
const CONFIG_DEFAULT = {
  GOOGLE_CLIENT_ID: "415431981724-4eqaeev930o5q72jspiqoobbhkhpdjse.apps.googleusercontent.com",
  ALLOWED_EMAIL: "hmisales@protonmail.com",
  DRIVE_FOLDER_NAME: "Bom Dia com Dividendos",
  DRIVE_FILE_NAME: "carteira.json",
};
const DEMO_MODE = CONFIG_DEFAULT.GOOGLE_CLIENT_ID.startsWith("SEU_");
const DEMO_USER = { name: "Investidor", email: "seu@email.com", picture: null };

// ─── CORES ────────────────────────────────────────────────────────────────────
const C = {
  bg:"#0D0F14", surface:"#13161E", card:"#191D28", border:"#252A3A", hover:"#1E2335",
  green:"#00C896", greenBg:"#00C89612", red:"#F0506E", redBg:"#F0506E12",
  yellow:"#F5C842", yellowBg:"#F5C84212", blue:"#4D9EFF", blueBg:"#4D9EFF12",
  purple:"#A855F7", purpleBg:"#A855F712",
  text:"#E4E8F0", sub:"#8B92A8", muted:"#4A5068",
  font:"'Inter', system-ui, sans-serif",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
  *, *::before, *::after { box-sizing:border-box; margin:0; padding:0; }
  html,body { height:100%; }
  body { background:${C.bg}; color:${C.text}; font-family:${C.font}; -webkit-font-smoothing:antialiased; }
  ::-webkit-scrollbar { width:4px; height:4px; }
  ::-webkit-scrollbar-track { background:transparent; }
  ::-webkit-scrollbar-thumb { background:${C.border}; border-radius:4px; }
  @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  @keyframes pulse  { 0%,100%{opacity:1} 50%{opacity:.25} }
  @keyframes spin   { to{transform:rotate(360deg)} }
  @keyframes flashRed { 0%,100%{background:transparent} 50%{background:#F0506E18} }
  @keyframes glow { 0%,100%{box-shadow:0 0 8px #00C89640} 50%{box-shadow:0 0 20px #00C89680} }
  .page { animation:fadeUp .28s ease both; }
  button { font-family:inherit; cursor:pointer; }
  input,select,textarea { font-family:inherit; }
  input:focus,select:focus,textarea:focus { outline:1.5px solid ${C.green}!important; }
  @media (max-width:1100px){ .painel{ grid-template-columns:1fr!important; } }
  @media (max-width:900px){ .hero{ grid-template-columns:1fr!important; } }
`;

// ─── DADOS SIMULADOS ──────────────────────────────────────────────────────────
const CARTEIRA_INICIAL = []; // a carteira começa vazia; os ativos entram pela aba Carteira


const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

// Base de ativos para sugestões (ações apenas, sem FIIs)
const ACOES_BASE = [
  // Mensais
  {ticker:"VIVT3", nome:"Vivo/Telefônica",    preco:54.30, dy:7.4, div:1.00, freq:1, payout:88, regular:12, acionistas:180000},
  {ticker:"BBDC4", nome:"Banco Bradesco",     preco:13.80, dy:8.4, div:0.38, freq:1, payout:68, regular:12, acionistas:420000},
  {ticker:"ITUB4", nome:"Itaú Unibanco",      preco:34.52, dy:6.8, div:0.47, freq:1, payout:72, regular:12, acionistas:560000},
  {ticker:"SANB11",nome:"Santander BR",       preco:28.60, dy:8.2, div:0.39, freq:1, payout:75, regular:12, acionistas:280000},
  {ticker:"BBSE3", nome:"BB Seguridade",      preco:36.40, dy:9.6, div:0.58, freq:1, payout:90, regular:11, acionistas:195000},
  {ticker:"KLBN11",nome:"Klabin",             preco:22.80, dy:5.4, div:0.20, freq:1, payout:65, regular:10, acionistas:145000},
  // Bimestrais
  {ticker:"EGIE3", nome:"Engie Brasil",       preco:48.20, dy:9.8, div:1.18, freq:2, payout:78, regular:10, acionistas:72000},
  {ticker:"CPLE6", nome:"Copel",              preco:10.92, dy:8.9, div:0.24, freq:2, payout:65, regular:9,  acionistas:88000},
  {ticker:"SBSP3", nome:"Sabesp",             preco:74.80, dy:4.2, div:0.78, freq:2, payout:38, regular:7,  acionistas:105000},
  // Trimestrais
  {ticker:"BBAS3", nome:"Banco do Brasil",    preco:28.90, dy:9.1, div:0.66, freq:3, payout:40, regular:10, acionistas:340000},
  {ticker:"PETR4", nome:"Petrobras PN",       preco:38.20, dy:13.2,div:1.26, freq:3, payout:60, regular:8,  acionistas:890000},
  {ticker:"VALE3", nome:"Vale",               preco:58.40, dy:7.6, div:1.11, freq:3, payout:55, regular:8,  acionistas:450000},
  {ticker:"TAEE11",nome:"Taesa",              preco:12.18, dy:10.2,div:0.31, freq:3, payout:95, regular:10, acionistas:95000},
  {ticker:"TRPL4", nome:"CTEEP",              preco:24.10, dy:11.3,div:0.68, freq:3, payout:85, regular:10, acionistas:68000},
  {ticker:"SAPR11",nome:"Sanepar",            preco:22.50, dy:8.1, div:0.45, freq:3, payout:55, regular:9,  acionistas:55000},
  {ticker:"TIMS3", nome:"TIM",               preco:16.40, dy:7.2, div:0.29, freq:3, payout:70, regular:9,  acionistas:120000},
  {ticker:"CSAN3", nome:"Cosan",              preco:11.20, dy:5.8, div:0.16, freq:3, payout:45, regular:7,  acionistas:95000},
  {ticker:"CMIG4", nome:"Cemig PN",           preco:12.80, dy:11.4,div:0.29, freq:3, payout:82, regular:10, acionistas:210000},
  {ticker:"CPFE3", nome:"CPFL Energia",       preco:36.50, dy:8.7, div:0.79, freq:3, payout:72, regular:9,  acionistas:88000},
  {ticker:"ODPV3", nome:"Odontoprev",         preco:14.20, dy:7.8, div:0.28, freq:3, payout:85, regular:9,  acionistas:65000},
  {ticker:"PSSA3", nome:"Porto Seguro",       preco:92.40, dy:6.2, div:0.95, freq:3, payout:60, regular:8,  acionistas:75000},
  {ticker:"CXSE3", nome:"Caixa Seguridade",   preco:15.60, dy:9.3, div:0.36, freq:3, payout:88, regular:9,  acionistas:55000},
  // Semestrais/Anuais
  {ticker:"WEGE3", nome:"WEG",                preco:51.40, dy:2.3, div:0.30, freq:6, payout:35, regular:8,  acionistas:310000},
];

// Cotas totais simuladas (em milhões)
// Calendário B3 — todos os ativos com dividendos por mês
const CALENDARIO_B3 = [
  {ticker:"VIVT3", nome:"Vivo",           dy:7.4, payout:88, meses:[{m:0,dataCom:"15/01",pgto:"30/01",val:1.00},{m:1,dataCom:"14/02",pgto:"28/02",val:1.00},{m:2,dataCom:"14/03",pgto:"31/03",val:1.00},{m:3,dataCom:"15/04",pgto:"30/04",val:1.00},{m:4,dataCom:"15/05",pgto:"30/05",val:1.00},{m:5,dataCom:"13/06",pgto:"30/06",val:1.00},{m:6,dataCom:"15/07",pgto:"30/07",val:1.00},{m:7,dataCom:"14/08",pgto:"29/08",val:1.00},{m:8,dataCom:"12/09",pgto:"30/09",val:1.00},{m:9,dataCom:"15/10",pgto:"30/10",val:1.00},{m:10,dataCom:"13/11",pgto:"28/11",val:1.00},{m:11,dataCom:"12/12",pgto:"30/12",val:1.00}]},
  {ticker:"BBDC4", nome:"Banco Bradesco", dy:8.4, payout:68, meses:[{m:0,dataCom:"10/01",pgto:"25/01",val:0.38},{m:1,dataCom:"10/02",pgto:"25/02",val:0.38},{m:2,dataCom:"10/03",pgto:"25/03",val:0.38},{m:3,dataCom:"10/04",pgto:"25/04",val:0.38},{m:4,dataCom:"10/05",pgto:"25/05",val:0.38},{m:5,dataCom:"10/06",pgto:"25/06",val:0.38},{m:6,dataCom:"10/07",pgto:"25/07",val:0.38},{m:7,dataCom:"10/08",pgto:"25/08",val:0.38},{m:8,dataCom:"10/09",pgto:"25/09",val:0.38},{m:9,dataCom:"10/10",pgto:"25/10",val:0.38},{m:10,dataCom:"10/11",pgto:"25/11",val:0.38},{m:11,dataCom:"10/12",pgto:"26/12",val:0.38}]},
  {ticker:"ITUB4", nome:"Itaú Unibanco",  dy:6.8, payout:72, meses:[{m:0,dataCom:"02/01",pgto:"15/01",val:0.44},{m:1,dataCom:"01/02",pgto:"14/02",val:0.44},{m:2,dataCom:"03/03",pgto:"17/03",val:0.44},{m:3,dataCom:"01/04",pgto:"15/04",val:0.44},{m:4,dataCom:"02/05",pgto:"15/05",val:0.44},{m:5,dataCom:"02/06",pgto:"16/06",val:0.44},{m:6,dataCom:"01/07",pgto:"15/07",val:0.47},{m:7,dataCom:"01/08",pgto:"15/08",val:0.47},{m:8,dataCom:"01/09",pgto:"15/09",val:0.47},{m:9,dataCom:"01/10",pgto:"15/10",val:0.47},{m:10,dataCom:"03/11",pgto:"17/11",val:0.47},{m:11,dataCom:"01/12",pgto:"15/12",val:0.47}]},
  {ticker:"BBAS3", nome:"Banco do Brasil",dy:9.1, payout:40, meses:[{m:0,dataCom:"14/01",pgto:"30/01",val:0.62},{m:3,dataCom:"14/04",pgto:"30/04",val:0.62},{m:5,dataCom:"13/06",pgto:"30/06",val:0.62},{m:8,dataCom:"15/09",pgto:"30/09",val:0.66},{m:11,dataCom:"12/12",pgto:"30/12",val:0.66}]},
  {ticker:"PETR4", nome:"Petrobras PN",   dy:13.2,payout:60, meses:[{m:2,dataCom:"14/03",pgto:"31/03",val:1.26},{m:5,dataCom:"13/06",pgto:"30/06",val:1.26},{m:8,dataCom:"14/08",pgto:"29/08",val:1.26},{m:11,dataCom:"12/12",pgto:"30/12",val:1.26}]},
  {ticker:"VALE3", nome:"Vale",           dy:7.6, payout:55, meses:[{m:3,dataCom:"14/04",pgto:"30/04",val:1.20},{m:7,dataCom:"14/08",pgto:"29/08",val:1.20},{m:8,dataCom:"15/09",pgto:"30/09",val:1.20},{m:9,dataCom:"15/10",pgto:"30/10",val:1.20},{m:11,dataCom:"12/12",pgto:"30/12",val:1.20}]},
  {ticker:"TAEE11",nome:"Taesa",          dy:10.2,payout:95, meses:[{m:0,dataCom:"10/01",pgto:"25/01",val:0.29},{m:3,dataCom:"10/04",pgto:"25/04",val:0.29},{m:6,dataCom:"10/07",pgto:"25/07",val:0.31},{m:9,dataCom:"10/10",pgto:"25/10",val:0.31}]},
  {ticker:"TRPL4", nome:"CTEEP",          dy:11.3,payout:85, meses:[{m:0,dataCom:"08/01",pgto:"23/01",val:0.64},{m:3,dataCom:"08/04",pgto:"23/04",val:0.64},{m:6,dataCom:"08/07",pgto:"23/07",val:0.68},{m:9,dataCom:"08/10",pgto:"23/10",val:0.68}]},
  {ticker:"EGIE3", nome:"Engie Brasil",   dy:9.8, payout:78, meses:[{m:1,dataCom:"12/02",pgto:"28/02",val:1.15},{m:3,dataCom:"12/04",pgto:"28/04",val:1.15},{m:7,dataCom:"12/08",pgto:"28/08",val:1.18},{m:11,dataCom:"12/12",pgto:"28/12",val:1.20}]},
  {ticker:"CPLE6", nome:"Copel",          dy:8.9, payout:65, meses:[{m:1,dataCom:"10/02",pgto:"25/02",val:0.22},{m:3,dataCom:"10/04",pgto:"25/04",val:0.22},{m:5,dataCom:"10/06",pgto:"25/06",val:0.24},{m:7,dataCom:"10/08",pgto:"25/08",val:0.24},{m:9,dataCom:"10/10",pgto:"25/10",val:0.25}]},
  {ticker:"TIMS3", nome:"TIM",            dy:7.2, payout:70, meses:[{m:2,dataCom:"10/03",pgto:"25/03",val:0.29},{m:5,dataCom:"10/06",pgto:"25/06",val:0.29},{m:8,dataCom:"10/09",pgto:"25/09",val:0.29},{m:11,dataCom:"10/12",pgto:"26/12",val:0.29}]},
  {ticker:"SAPR11",nome:"Sanepar",        dy:8.1, payout:55, meses:[{m:0,dataCom:"05/01",pgto:"20/01",val:0.42},{m:3,dataCom:"05/04",pgto:"20/04",val:0.42},{m:6,dataCom:"05/07",pgto:"20/07",val:0.45},{m:9,dataCom:"05/10",pgto:"20/10",val:0.45}]},
  {ticker:"WEGE3", nome:"WEG",            dy:2.3, payout:35, meses:[{m:2,dataCom:"10/03",pgto:"25/03",val:0.30},{m:8,dataCom:"10/09",pgto:"25/09",val:0.30}]},
  {ticker:"SBSP3", nome:"Sabesp",         dy:4.2, payout:38, meses:[{m:1,dataCom:"10/02",pgto:"25/02",val:0.39},{m:3,dataCom:"10/04",pgto:"25/04",val:0.39},{m:5,dataCom:"10/06",pgto:"25/06",val:0.39},{m:7,dataCom:"10/08",pgto:"25/08",val:0.39},{m:9,dataCom:"10/10",pgto:"25/10",val:0.39},{m:11,dataCom:"10/12",pgto:"26/12",val:0.39}]},
  {ticker:"CSAN3", nome:"Cosan",          dy:5.8, payout:45, meses:[{m:2,dataCom:"08/03",pgto:"22/03",val:0.16},{m:5,dataCom:"08/06",pgto:"22/06",val:0.16},{m:8,dataCom:"08/09",pgto:"22/09",val:0.16},{m:11,dataCom:"08/12",pgto:"22/12",val:0.16}]},
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const fmt    = n => Number(n).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2});
const fmtN   = n => Number(n).toLocaleString("pt-BR",{minimumFractionDigits:0});
const freqLabel = f => ({1:"Mensal",2:"Bimestral",3:"Trimestral",6:"Semestral",12:"Anual"}[f]||`${f}m`);
const freqColor = f => f===1?C.green:f===2?C.blue:f===3?C.yellow:C.muted;
const trendColor= t => t==="compra"?C.green:t==="venda"?C.red:C.muted;
const trendBg   = t => t==="compra"?C.greenBg:t==="venda"?C.redBg:"#ffffff08";
const trendIcon = t => t==="compra"?"↑":t==="venda"?"↓":"—";
const trendLabel= t => t==="compra"?"Comprando":t==="venda"?"Vendendo":"Neutro";

// ─── COMPONENTES BASE ─────────────────────────────────────────────────────────
const Card = ({children,style={},onClick,danger=false}) => (
  <div onClick={onClick} style={{
    background:danger?"#F0506E08":C.card,
    border:`1px solid ${danger?C.red+"44":C.border}`,
    borderRadius:14,padding:20,transition:"border-color .18s,background .18s",
    cursor:onClick?"pointer":undefined,...style,
  }}
    onMouseEnter={onClick?e=>{e.currentTarget.style.borderColor=danger?C.red:C.green;e.currentTarget.style.background=C.hover;}:undefined}
    onMouseLeave={onClick?e=>{e.currentTarget.style.borderColor=danger?C.red+"44":C.border;e.currentTarget.style.background=danger?"#F0506E08":C.card;}:undefined}
  >{children}</div>
);

const Pill = ({children,color=C.green,style={}}) => (
  <span style={{background:color+"18",color,fontSize:11,fontWeight:600,padding:"3px 10px",borderRadius:20,whiteSpace:"nowrap",...style}}>{children}</span>
);
const Lbl = ({children,style={}}) => (
  <div style={{fontSize:10,color:C.muted,fontWeight:600,textTransform:"uppercase",letterSpacing:".6px",marginBottom:6,...style}}>{children}</div>
);
const Val = ({children,color=C.text,size=18,style={}}) => (
  <div style={{fontSize:size,fontWeight:700,color,lineHeight:1.2,...style}}>{children}</div>
);
const Spinner = ({size=15}) => (
  <div style={{width:size,height:size,border:`2px solid ${C.border}`,borderTopColor:C.green,borderRadius:"50%",animation:"spin .7s linear infinite",flexShrink:0}}/>
);
const LiveDot = ({color=C.green}) => (
  <span style={{width:7,height:7,borderRadius:"50%",background:color,animation:"pulse 2s infinite",display:"inline-block",flexShrink:0}}/>
);
const BackBtn = ({onClick}) => (
  <button onClick={onClick} style={{display:"flex",alignItems:"center",gap:6,marginBottom:22,background:"none",border:"none",color:C.sub,fontSize:13,padding:0}}>← Voltar</button>
);
const TabBar = ({tabs,active,onChange}) => (
  <div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:22}}>
    {tabs.map(t=>{
      const on=active===t.id;
      return(
        <button key={t.id} onClick={()=>onChange(t.id)} style={{
          display:"flex",alignItems:"center",gap:7,padding:"8px 16px",borderRadius:10,
          border:`1px solid ${on?(t.color||C.green):C.border}`,
          background:on?(t.color||C.green)+"18":"transparent",
          color:on?(t.color||C.green):C.sub,
          fontWeight:on?600:400,fontSize:13,
        }}>
          {t.label}
          {t.count!=null&&<span style={{background:on?(t.color||C.green):C.border,color:on?C.bg:C.muted,borderRadius:20,fontSize:10,padding:"1px 7px",fontWeight:700}}>{t.count}</span>}
        </button>
      );
    })}
  </div>
);

// Barra de progresso com % e label
const ProgressBar = ({value, max=100, color=C.green, label, showPct=true}) => {
  const pct = Math.min((value/max)*100, 100);
  return (
    <div>
      {label && <div style={{fontSize:10,color:C.muted,marginBottom:4}}>{label}</div>}
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <div style={{flex:1,height:6,background:C.border,borderRadius:3,overflow:"hidden"}}>
          <div style={{width:`${pct}%`,height:"100%",background:color,borderRadius:3,transition:"width .4s"}}/>
        </div>
        {showPct && <span style={{fontSize:11,fontWeight:700,color,minWidth:38,textAlign:"right"}}>{value.toFixed(1)}%</span>}
      </div>
    </div>
  );
};



// ─── STATUS DATA-COM ──────────────────────────────────────────────────────────
function calcStatusDataCom(dataCom) {
  // dataCom no formato "DD/MM"
  if (!dataCom) return { status: "sem_data", diasRestantes: null };
  try {
    const [dia, mes] = dataCom.split("/").map(Number);
    const ano = new Date().getFullYear();
    const dataComObj = new Date(ano, mes - 1, dia);
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    dataComObj.setHours(0, 0, 0, 0);
    const diffMs = dataComObj - hoje;
    const diffDias = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDias > 0) return { status: "bloqueado", diasRestantes: diffDias };
    if (diffDias === 0) return { status: "hoje", diasRestantes: 0 };
    if (diffDias >= -5) return { status: "janela", diasRestantes: diffDias }; // até 5 dias após
    return { status: "passou", diasRestantes: diffDias };
  } catch { return { status: "sem_data", diasRestantes: null }; }
}

// ─── CAMADA DE DADOS ──────────────────────────────────────────────────────────
const PROXY = "https://bom-dia-proxy.hmisales.workers.dev";

async function fetchProxy(path) {
  try {
    const r = await fetch(PROXY + path);
    return await r.json();
  } catch { return null; }
}

async function fetchPlayInvestAgenda(mes, ano) {
  const nomes = ["janeiro","fevereiro","marco","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  const data = await fetchProxy(`/agenda?mes=${nomes[mes]}&ano=${ano}`);
  return data?.proventos || [];
}

async function fetchPlayInvestHome() {
  const data = await fetchProxy("/anuncios");
  return data?.proventos || [];
}

async function fetchPlayInvestDividendos(ticker) {
  const data = await fetchProxy(`/dividendos?ticker=${ticker}`);
  return data?.historico || [];
}

// Movimentação de insiders (controladores e administradores) — Fundamentus, via Worker.
// Resposta esperada: {ticker, movimentacoes:[{data:"01/07/2026", qtd:-212240, valor:-9065650, preco:42.71}]}
// Cada linha é o saldo líquido do mês (qtd negativa = venda líquida).
async function fetchInsiders(ticker) {
  const data = await fetchProxy(`/insiders?ticker=${ticker}`);
  return data && Array.isArray(data.movimentacoes) ? data.movimentacoes : null;
}

const MESES_ABR = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
const numBR = v => typeof v==="number" ? v : (parseFloat(String(v??"").replace(/\./g,"").replace(",","."))||0);
const fmtQtd = n => Math.abs(n).toLocaleString("pt-BR");

// Transforma as linhas do Fundamentus no formato usado pelas telas (Dashboard, Gestores, Sugestões).
// movs: lista bruta, null se a consulta falhou, undefined se ainda carregando.
function montarGestor(ticker, movs) {
  const base = ACOES_BASE.find(a=>a.ticker===ticker);
  const g = {ticker, nome:base?.nome||ticker, payout:base?.payout||0, hoje:[], historico:[], recente:false};
  if (movs===undefined) return {...g, status:"carregando", trend:"neutro", saldo:"…", msg:"Carregando movimentos…"};
  if (movs===null)      return {...g, status:"erro",      trend:"neutro", saldo:"—", msg:"Não foi possível carregar os insiders"};
  const lista = movs.map(m=>{
    const [d,mm,y] = String(m.data||"").split("/").map(Number);
    return {dt:new Date(y,(mm||1)-1,d||1), qtd:numBR(m.qtd), valor:numBR(m.valor), preco:numBR(m.preco)};
  }).filter(m=>m.qtd!==0 && !isNaN(m.dt)).sort((a,b)=>b.dt-a.dt);

  const hoje = new Date();
  const corte3m = new Date(hoje.getFullYear(), hoje.getMonth()-3, 1);
  const inicioMesPassado = new Date(hoje.getFullYear(), hoje.getMonth()-1, 1);
  const saldo3m = lista.filter(m=>m.dt>=corte3m).reduce((t,m)=>t+m.qtd,0);
  const trend = saldo3m>0 ? "compra" : saldo3m<0 ? "venda" : "neutro";
  const historico = lista.slice(0,12).map(m=>({
    data:`${MESES_ABR[m.dt.getMonth()]}/${m.dt.getFullYear()}`,
    acao:m.qtd>0?"Compra":"Venda", vol:Math.abs(m.qtd), valor:Math.abs(m.valor), preco:Math.abs(m.preco),
    gestor:"Insiders (saldo do mês)",
  }));
  const ult = historico[0];
  return {
    ...g, status:"ok", trend, historico,
    recente: !!lista[0] && lista[0].dt>=inicioMesPassado,
    saldo: lista.length ? `${saldo3m>0?"+":saldo3m<0?"−":""}${fmtQtd(saldo3m)} (3 meses)` : "Sem mov.",
    msg: ult ? `${ult.data}: ${ult.acao==="Compra"?"compra":"venda"} líquida de ${fmtQtd(ult.vol)} ações` : "Sem movimentação de insiders",
  };
}

// Busca os insiders dos tickers (4 de cada vez) e guarda o resultado; cada ticker é pedido uma vez só.
function useInsiders(tickers) {
  const [dados,setDados] = useState({});
  const pedidos = useRef(new Set());
  const chave = tickers.join(",");
  useEffect(()=>{
    const fila = tickers.filter(t=>!pedidos.current.has(t));
    fila.forEach(t=>pedidos.current.add(t));
    const worker = async()=>{
      while(fila.length){
        const t = fila.shift();
        const r = await fetchInsiders(t);
        setDados(d=>({...d,[t]:r}));
      }
    };
    Promise.all([worker(),worker(),worker(),worker()]);
  },[chave]);
  return dados;
}

async function fetchFundamentus(ticker) {
  const data = await fetchProxy(`/fundamentus?ticker=${ticker}`);
  return data || null;
}

function useMarketData(carteira) {
  const [data, setData] = useState({
    playAguarda:[], agendaMes:[],
    dividendos:{},   // historico real por ticker (PlayInvest)
    fundamentus:{},  // dados financeiros reais por ticker
    loading:false, loadingMsg:"", ultimaAtt:null,
  });

  const carregar = useCallback(async () => {
    setData(d=>({...d,loading:true,loadingMsg:"Buscando dados do mercado..."}));
    try {
      const agora = new Date();
      const tickers = carteira.map(a=>a.ticker);

      // 1. Dados gerais (paralelo)
      setData(d=>({...d,loadingMsg:"Buscando anúncios e agenda..."}));
      const [playAguarda, agendaMes] = await Promise.all([
        fetchPlayInvestHome(),
        fetchPlayInvestAgenda(agora.getMonth(), agora.getFullYear()),
      ]);

      // 2. Dados por ticker da carteira (sequencial para não sobrecarregar)
      const dividendos = {};
      const fundamentus = {};

      for (const ticker of tickers) {
        setData(d=>({...d,loadingMsg:`Carregando ${ticker}...`}));
        const [hist, fund] = await Promise.all([
          fetchPlayInvestDividendos(ticker),
          fetchFundamentus(ticker),
        ]);
        if (hist?.length) dividendos[ticker] = hist;
        if (fund) fundamentus[ticker] = fund;
        await new Promise(r=>setTimeout(r,150)); // throttle gentil
      }

      setData({
        playAguarda, agendaMes,
        dividendos, fundamentus,
        loading:false, loadingMsg:"",
        ultimaAtt: new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}),
      });
    } catch(e) {
      console.error("useMarketData error:", e);
      setData(d=>({...d,loading:false,loadingMsg:""}));
    }
  }, [carteira]);

  useEffect(() => { carregar(); }, [carregar]);
  return {...data, recarregar:carregar};
}

// Sugerir próximo ativo para a cadeia — mensais primeiro, depois por DY x regularidade
function sugerirProximo(cadeia) {
  const usados = new Set(cadeia.map(e => e.ticker));
  return [...ACOES_BASE]
    .filter(a => !usados.has(a.ticker))
    .sort((a,b) => {
      // Mensais têm prioridade absoluta
      if (a.freq === 1 && b.freq !== 1) return -1;
      if (b.freq === 1 && a.freq !== 1) return 1;
      // Dentro da mesma frequência, ordena por DY x regularidade
      return (b.dy * b.regular/12) - (a.dy * a.regular/12);
    })
    .slice(0, 10); // mostrar 10 sugestões
}


// ─── AUTH / DRIVE ─────────────────────────────────────────────────────────────
// Escopo "drive.file": o app só enxerga arquivos e pastas que ele mesmo criou.
// A pasta fica no Drive do próprio usuário e não é compartilhada com ninguém.
const GOOGLE_SCOPES = "https://www.googleapis.com/auth/drive.file openid email profile";
const DRIVE_API  = "https://www.googleapis.com/drive/v3";
const UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";

function useGoogleAuth(config){
  const [user,setUser]           = useState(DEMO_MODE?DEMO_USER:null);
  const [token,setToken]         = useState(DEMO_MODE?"demo":null);
  const [authState,setAuthState] = useState(DEMO_MODE?"ok":"idle");
  const clientRef  = useRef(null);
  const tokenRef   = useRef({value:DEMO_MODE?"demo":null,expiresAt:0});
  const pendingRef = useRef(null); // resolve da promessa de token em andamento

  const finish = t => { if(pendingRef.current){pendingRef.current(t);pendingRef.current=null;} };

  useEffect(()=>{
    if(DEMO_MODE)return;
    const iniciar=()=>{
      clientRef.current=window.google.accounts.oauth2.initTokenClient({
        client_id:config.GOOGLE_CLIENT_ID,
        scope:GOOGLE_SCOPES,
        callback:async t=>{
          if(!t.access_token){finish(null);setAuthState(s=>s==="ok"?s:"idle");return;}
          try{
            const i=await(await fetch("https://www.googleapis.com/oauth2/v3/userinfo",{headers:{Authorization:`Bearer ${t.access_token}`}})).json();
            if(i.email!==config.ALLOWED_EMAIL){
              window.google.accounts.oauth2.revoke(t.access_token);
              tokenRef.current={value:null,expiresAt:0};
              setUser(null);setToken(null);setAuthState("denied");finish(null);return;
            }
            tokenRef.current={value:t.access_token,expiresAt:Date.now()+(Number(t.expires_in)||3600)*1000};
            setUser({name:i.name,email:i.email,picture:i.picture});
            setToken(t.access_token);setAuthState("ok");finish(t.access_token);
          }catch{setAuthState(s=>s==="ok"?s:"idle");finish(null);}
        },
        error_callback:()=>{setAuthState(s=>s==="ok"?s:"idle");finish(null);},
      });
    };
    if(window.google?.accounts){iniciar();return;}
    const s=document.createElement("script");
    s.src="https://accounts.google.com/gsi/client";s.async=true;s.onload=iniciar;
    document.head.appendChild(s);
  },[config]);

  const pedir=(prompt)=>new Promise(res=>{
    if(!clientRef.current){res(null);return;}
    pendingRef.current=res;
    clientRef.current.requestAccessToken({prompt});
  });

  const signIn=()=>{
    setAuthState("loading");
    pedir(authState==="denied"?"select_account":"");
  };
  // Devolve um token válido. Renova se estiver perto de expirar (tokens duram ~1h).
  // Fora de um clique do usuário o navegador pode bloquear a renovação; nesse caso devolve null.
  const getToken=async()=>{
    if(DEMO_MODE)return "demo";
    const t=tokenRef.current;
    if(t.value&&Date.now()<t.expiresAt-60000)return t.value;
    return pedir("");
  };
  const signOut=()=>{
    if(window.google&&tokenRef.current.value)window.google.accounts.oauth2.revoke(tokenRef.current.value);
    tokenRef.current={value:null,expiresAt:0};
    setUser(null);setToken(null);setAuthState("idle");
  };
  return{user,token,authState,signIn,signOut,getToken};
}

async function driveFetch(token,url,opts={}){
  const r=await fetch(url,{...opts,headers:{Authorization:`Bearer ${token}`,...(opts.headers||{})}});
  if(!r.ok)throw new Error("Drive "+r.status);
  return r;
}
const driveEsc=s=>s.replace(/\\/g,"\\\\").replace(/'/g,"\\'");
async function driveAchar(token,query){
  const r=await driveFetch(token,`${DRIVE_API}/files?q=${encodeURIComponent(query)}&fields=files(id)&pageSize=1`);
  return (await r.json()).files?.[0]?.id||null;
}
async function driveCriarPasta(token,nome){
  const existente=await driveAchar(token,`mimeType='application/vnd.google-apps.folder' and name='${driveEsc(nome)}' and 'root' in parents and trashed=false`);
  if(existente)return existente;
  const r=await driveFetch(token,`${DRIVE_API}/files?fields=id`,{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({name:nome,mimeType:"application/vnd.google-apps.folder"}),
  });
  return (await r.json()).id;
}

function useDrive(getToken,config){
  const [status,setStatus]=useState("idle");
  const pastaRef=useRef(null);
  const flash=(s,ms)=>{setStatus(s);if(ms)setTimeout(()=>setStatus(x=>x===s?"idle":x),ms);};

  const pasta=async token=>{
    if(!pastaRef.current)pastaRef.current=await driveCriarPasta(token,config.DRIVE_FOLDER_NAME);
    return pastaRef.current;
  };
  const arquivo=async(token,pastaId)=>
    driveAchar(token,`name='${driveEsc(config.DRIVE_FILE_NAME)}' and '${pastaId}' in parents and trashed=false`);

  // Devolve true se salvou, false se falhou.
  const save=async data=>{
    if(DEMO_MODE){flash("saved",2000);return true;}
    setStatus("saving");
    try{
      const token=await getToken();
      if(!token)throw new Error("sem token");
      const pastaId=await pasta(token);
      const body=JSON.stringify({...data,savedAt:new Date().toISOString()},null,2);
      let id=await arquivo(token,pastaId);
      if(!id){
        const r=await driveFetch(token,`${DRIVE_API}/files?fields=id`,{
          method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({name:config.DRIVE_FILE_NAME,mimeType:"application/json",parents:[pastaId]}),
        });
        id=(await r.json()).id;
      }
      await driveFetch(token,`${UPLOAD_API}/files/${id}?uploadType=media`,{
        method:"PATCH",headers:{"Content-Type":"application/json"},body,
      });
      flash("saved",3000);return true;
    }catch{flash("error",5000);return false;}
  };

  // Devolve {ok:true,data} (data = null se ainda não existe backup) ou {ok:false}.
  const load=async()=>{
    if(DEMO_MODE)return{ok:true,data:null};
    try{
      const token=await getToken();
      if(!token){flash("error",5000);return{ok:false};}
      const pastaId=await pasta(token);
      const id=await arquivo(token,pastaId);
      if(!id)return{ok:true,data:null};
      const r=await driveFetch(token,`${DRIVE_API}/files/${id}?alt=media`);
      return{ok:true,data:await r.json()};
    }catch{flash("error",5000);return{ok:false};}
  };
  return{driveStatus:status,save,load};
}

// ─── LOGIN ────────────────────────────────────────────────────────────────────
function LoginScreen({authState,signIn}){
  const denied=authState==="denied",loading=authState==="loading";
  return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:C.bg,padding:20}}>
      <div className="page" style={{width:"100%",maxWidth:360}}>
        <div style={{textAlign:"center",marginBottom:32}}>
          <div style={{fontSize:52,marginBottom:14}}>☀️</div>
          <h1 style={{fontSize:26,fontWeight:700,marginBottom:8}}>Bom Dia com Dividendos</h1>
          <p style={{fontSize:13,color:C.sub,lineHeight:1.7}}>Acompanhe dividendos de ações e monitore a movimentação dos gestores</p>
        </div>
        <Card>
          {denied?(
            <div style={{textAlign:"center",padding:"8px 0"}}>
              <div style={{fontSize:40,marginBottom:12}}>🚫</div>
              <Val size={15} color={C.red} style={{marginBottom:8}}>Acesso negado</Val>
              <div style={{fontSize:13,color:C.sub,marginBottom:18}}>Apenas a conta autorizada tem acesso.</div>
              <button onClick={signIn} style={{padding:"8px 20px",borderRadius:8,border:`1px solid ${C.border}`,background:"transparent",color:C.sub,fontSize:13}}>Tentar outra conta</button>
            </div>
          ):(
            <>
              <div style={{fontSize:13,color:C.sub,lineHeight:1.8,marginBottom:22}}>Acesse com sua conta Google. Seus dados ficam salvos no Google Drive.</div>
              <button onClick={signIn} disabled={loading} style={{
                width:"100%",display:"flex",alignItems:"center",justifyContent:"center",gap:12,
                padding:"13px",borderRadius:10,border:`1px solid ${C.border}`,
                background:C.surface,color:C.text,fontSize:14,fontWeight:600,
              }}>
                {loading?<><Spinner/> Aguardando Google...</>:"Entrar com Google"}
              </button>
              <div style={{marginTop:16,padding:"10px 14px",background:C.greenBg,borderRadius:10,border:`1px solid ${C.green}22`}}>
                <div style={{fontSize:11,color:C.green,fontWeight:600,marginBottom:2}}>🔒 Acesso restrito</div>
                <div style={{fontSize:11,color:C.sub}}>Apenas a conta configurada pode entrar neste painel.</div>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

// ─── SIDEBAR ─────────────────────────────────────────────────────────────────
// ─── CASCA DO APP (barra de cima, menu lateral) ───────────────────────────────
const NAV_GRUPOS = [
  {titulo:"Painel",     itens:[{id:"dashboard",label:"Painel",icon:"◆"}]},
  {titulo:"Ativos",     itens:[
    {id:"gestores",   label:"Gestores",   icon:"👁"},
    {id:"carteira",   label:"Carteira",   icon:"◉"},
    {id:"frequencia", label:"Frequência", icon:"📆"},
    {id:"calendario", label:"Calendário", icon:"📅"},
  ]},
  {titulo:"Ferramentas",itens:[
    {id:"bolaneve", label:"Bola de Neve", icon:"❄️"},
    {id:"config",   label:"Config",       icon:"⚙️"},
  ]},
];

function Sidebar({active,onNav,mobileOpen,onClose,user,onSignOut,driveStatus,onSave,flutuante}){
  const itens = NAV_GRUPOS.flatMap(g=>g.itens);
  return(
    <>
      {mobileOpen&&<div onClick={onClose} style={{position:"fixed",inset:0,background:"#00000080",zIndex:40}}/>}
      <div className="sidebar" style={{
        ...(flutuante
          ? {position:"fixed",top:0,left:0,height:"100vh",zIndex:50,transition:"transform .25s",background:C.surface,width:150}
          : {position:"sticky",top:0,alignSelf:"flex-start",height:"calc(100vh - 86px)",background:"transparent",width:92}),
        display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"14px 8px",flexShrink:0,
      }}>
        {itens.map(n=>{
          const on=active===n.id;
          return(
            <button key={n.id} onClick={()=>onNav(n.id)} title={n.label} style={{
              width:"100%",border:"none",background:"transparent",padding:"8px 2px 7px",
              display:"flex",flexDirection:"column",alignItems:"center",gap:6,borderRadius:14,
            }}>
              <span style={{
                width:42,height:42,borderRadius:13,display:"flex",alignItems:"center",justifyContent:"center",
                fontSize:17,
                background:on?C.blue:C.card, border:`1px solid ${on?C.blue:C.border}`,
                boxShadow:on?`0 8px 20px ${C.blue}4D`:"inset 0 1px 0 #FFFFFF0A",
                color:on?"#06121F":C.text,
              }}>{n.icon}</span>
              <span style={{fontSize:9.5,fontWeight:on?700:500,color:on?C.text:C.muted,textAlign:"center",lineHeight:1.2}}>
                {n.label}
              </span>
            </button>
          );
        })}

        <div style={{flex:1}}/>

        <button onClick={onSave} title="Salvar no Drive" style={{
          width:42,height:42,borderRadius:13,border:`1px solid ${C.border}`,background:C.card,
          color:driveStatus==="saved"?C.green:driveStatus==="error"?C.red:C.sub,fontSize:15,marginBottom:8,
        }}>{driveStatus==="saving"?<Spinner/>:driveStatus==="saved"?"✓":driveStatus==="error"?"⚠":"💾"}</button>

        {user&&(
          <button onClick={onSignOut} title={`Sair (${user.email})`} style={{
            width:42,height:42,borderRadius:"50%",border:`1px solid ${C.border}`,background:C.card,
            color:C.muted,fontSize:14,padding:0,overflow:"hidden",
          }}>
            {user.picture?<img src={user.picture} alt="" style={{width:"100%",height:"100%"}}/>:"⏻"}
          </button>
        )}
      </div>
    </>
  );
}

function TopBar({onMenu,mobile,busca,setBusca,aReceber,user}){
  return(
    <div style={{
      display:"flex",alignItems:"center",gap:14,padding:mobile?"12px 14px":"14px 20px",
      borderBottom:`1px solid ${C.border}`,
    }}>
      {mobile&&<button onClick={onMenu} style={{background:"none",border:"none",color:C.text,fontSize:20}}>☰</button>}
      <div style={{display:"flex",alignItems:"center",gap:9,flexShrink:0}}>
        <span style={{fontSize:19}}>☀️</span>
        {!mobile&&<div>
          <div style={{fontSize:14,fontWeight:800,lineHeight:1.1}}>Bom Dia</div>
          <div style={{fontSize:9,color:C.muted}}>com Dividendos · B3</div>
        </div>}
      </div>

      <div style={{flex:1,maxWidth:420,position:"relative"}}>
        <span style={{position:"absolute",left:13,top:"50%",transform:"translateY(-50%)",fontSize:12,color:C.muted}}>🔍</span>
        <input value={busca} onChange={e=>setBusca(e.target.value.toUpperCase())}
          placeholder="Buscar ativo da B3 (ex: TAEE11)"
          style={{
            width:"100%",padding:"9px 13px 9px 34px",borderRadius:20,
            border:`1px solid ${C.border}`,background:C.card,color:C.text,fontSize:12.5,
          }}/>
      </div>

      <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:10}}>
        {aReceber>0&&(
          <div style={{
            display:"flex",alignItems:"center",gap:8,padding:"6px 14px",borderRadius:20,
            background:C.greenBg,border:`1px solid ${C.green}33`,whiteSpace:"nowrap",
          }}>
            <span style={{fontSize:11,color:C.sub}}>a receber</span>
            <span style={{fontSize:13,fontWeight:700,color:C.green}}>R$ {fmt(aReceber)}</span>
          </div>
        )}
        {user&&(user.picture
          ? <img src={user.picture} alt="" style={{width:32,height:32,borderRadius:"50%"}}/>
          : <div style={{width:32,height:32,borderRadius:"50%",background:C.blue,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,color:C.bg}}>{user.name?.[0]}</div>)}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// PAINEL — próximos pagamentos reais (PlayInvest via Worker), foco em energia
// ══════════════════════════════════════════════════════════════════════════════

// Segmentos do setor elétrico. Um ativo pode estar em mais de um (empresas integradas).
const SETORES = {
  TAEE11:{nome:"Taesa",              seg:["transmissao"]},
  ISAE4: {nome:"ISA Energia (ex-CTEEP)", seg:["transmissao"]},
  ISAE3: {nome:"ISA Energia (ex-CTEEP)", seg:["transmissao"]},
  ALUP11:{nome:"Alupar",             seg:["transmissao"]},
  EQTL3: {nome:"Equatorial",         seg:["distribuicao"]},
  ENGI11:{nome:"Energisa",           seg:["distribuicao"]},
  NEOE3: {nome:"Neoenergia",         seg:["distribuicao","transmissao"]},
  CPFE3: {nome:"CPFL Energia",       seg:["distribuicao"]},
  CMIG4: {nome:"Cemig",              seg:["distribuicao","transmissao"]},
  CPLE6: {nome:"Copel",              seg:["distribuicao","transmissao"]},
  ELET3: {nome:"Eletrobras",         seg:["transmissao"]},
  EGIE3: {nome:"Engie Brasil",       seg:["geracao"]},
};
const SEG_LABEL = {transmissao:"Transmissão", distribuicao:"Distribuição", geracao:"Geração"};
const ENERGIA = Object.keys(SETORES);

const dataBR = s => {                       // "12/12/2026" -> Date (meio-dia, evita fuso)
  const [d,m,a] = String(s||"").split("/").map(Number);
  return (d&&m&&a) ? new Date(a,m-1,d,12) : null;
};
const diasAte = dt => Math.round((dt - new Date(new Date().setHours(12,0,0,0)))/86400000);

// Busca o histórico de proventos dos ativos e separa o que ainda está por vir.
// Cada item do histórico: {dataCom:"12/12/2026", valor:0.3026, pagamento:"30/12/2026", tipo:"DIV"|"JCP"}
function useAgenda(tickers){
  const [hist,setHist]   = useState({});    // ticker -> lista (null = falhou)
  const [fund,setFund]   = useState({});    // ticker -> {preco,dy,...}
  const [carregando,setCarregando] = useState(false);
  const pedidos = useRef(new Set());
  const chave = tickers.join(",");

  const buscar = useCallback(async (forcar=false)=>{
    if(forcar) pedidos.current.clear();
    const fila = tickers.filter(t=>!pedidos.current.has(t));
    if(!fila.length) return;
    fila.forEach(t=>pedidos.current.add(t));
    setCarregando(true);
    const worker = async()=>{
      while(fila.length){
        const t = fila.shift();
        const [h,f] = await Promise.all([fetchPlayInvestDividendos(t), fetchFundamentus(t)]);
        setHist(d=>({...d,[t]:h&&h.length?h:null}));
        setFund(d=>({...d,[t]:f}));
      }
    };
    await Promise.all([worker(),worker(),worker(),worker()]);
    setCarregando(false);
  },[chave]);

  useEffect(()=>{ buscar(); },[buscar]);

  // Resumo por ativo: próximo evento, recorrência e total pago nos últimos 12 meses
  const ativos = tickers.map(ticker=>{
    const h = hist[ticker];
    const info = SETORES[ticker] || {nome:ACOES_BASE.find(a=>a.ticker===ticker)?.nome||ticker, seg:[]};
    const preco = fund[ticker]?.preco ?? null;
    const dy    = fund[ticker]?.dy ?? null;
    if(h===undefined) return {ticker,...info,preco,dy,status:"carregando",eventos:[]};
    if(h===null)      return {ticker,...info,preco,dy,status:"vazio",eventos:[]};

    const eventos = h.map(p=>({
      ticker, nome:info.nome, seg:info.seg, preco:fund[ticker]?.preco ?? null,
      dataCom:p.dataCom, pagamento:p.pagamento, valor:Number(p.valor)||0, tipo:p.tipo||"DIV",
      dtCom:dataBR(p.dataCom), dtPgto:dataBR(p.pagamento),
    })).filter(e=>e.dtCom);

    const hoje = new Date(new Date().setHours(12,0,0,0));
    const umAno = new Date(hoje.getFullYear()-1, hoje.getMonth(), hoje.getDate(), 12);
    const ultimos12 = eventos.filter(e=>e.dtCom>=umAno && e.dtCom<=hoje);
    // "A caminho": data-com ainda não passou, ou já passou mas o pagamento ainda não
    const futuros = eventos
      .filter(e=> e.dtCom>=hoje || (e.dtPgto && e.dtPgto>=hoje))
      .sort((a,b)=>a.dtCom-b.dtCom);

    return {
      ticker, ...info, preco, dy, status:"ok", eventos, futuros,
      proximo: futuros[0] || null,
      ultimo: eventos.sort((a,b)=>b.dtCom-a.dtCom)[0] || null,
      recorrencia: ultimos12.length,
      pago12m: ultimos12.reduce((s,e)=>s+e.valor,0),
    };
  });

  return {ativos, carregando, recarregar:()=>buscar(true)};
}

function Chip({ativo,onClick,children}){
  return(
    <button onClick={onClick} style={{
      padding:"7px 15px",borderRadius:20,fontSize:12,fontWeight:ativo?700:500,
      border:`1px solid ${ativo?C.blue:C.border}`,
      background:ativo?C.blueBg:"transparent", color:ativo?C.blue:C.sub,
      transition:"border-color .18s,background .18s",
    }}>{children}</button>
  );
}

// ─── ILUSTRAÇÕES DOS ATIVOS ───────────────────────────────────────────────────
// Desenhos simples de energia: torre de transmissão, poste de distribuição,
// raio (geração) e moeda (os demais setores).
function Desenho({tipo,cor,tam=44}){
  const t = {stroke:cor,strokeWidth:1.6,strokeLinecap:"round",strokeLinejoin:"round",fill:"none"};
  return(
    <svg width={tam} height={tam} viewBox="0 0 48 48" style={{display:"block"}}>
      {tipo==="transmissao"&&(
        <g {...t}>
          <path d="M16 42 L22 8 M32 42 L26 8"/>
          <path d="M22 8 h4"/>
          <path d="M19.4 22 h9.2 M18 30 h12 M16.6 38 h14.8"/>
          <path d="M20.7 15 L27.3 22 M27.3 15 L20.7 22 M19.4 22 L28.6 30 M28.6 22 L19.4 30"/>
          <path d="M10 14 L21 11 M38 14 L27 11"/>
          <circle cx="10" cy="14" r="1.6" fill={cor} stroke="none"/>
          <circle cx="38" cy="14" r="1.6" fill={cor} stroke="none"/>
          <path d="M8 20 L21 16 M40 20 L27 16" opacity=".55"/>
        </g>
      )}
      {tipo==="distribuicao"&&(
        <g {...t}>
          <path d="M24 42 V12"/>
          <path d="M14 14 h20"/>
          <path d="M17 11 v6 M31 11 v6"/>
          <rect x="20.5" y="21" width="7" height="9" rx="2"/>
          <path d="M14 14 C 8 20, 6 28, 6 34 M34 14 C 40 20, 42 28, 42 34" opacity=".5"/>
          <path d="M24.6 23 L22.4 26.4 h3.2 L23.4 29.6" strokeWidth="1.3"/>
        </g>
      )}
      {tipo==="geracao"&&(
        <g>
          <path d="M27 6 L15 26 h8 L21 42 L34 20 h-8 Z" fill={cor} opacity=".85"/>
          <path d="M27 6 L15 26 h8 L21 42 L34 20 h-8 Z" stroke={cor} strokeWidth="1.4" fill="none" strokeLinejoin="round"/>
        </g>
      )}
      {tipo==="moeda"&&(
        <g {...t}>
          <ellipse cx="24" cy="18" rx="13" ry="5.4"/>
          <path d="M11 18 v10 c0 3 5.8 5.4 13 5.4 s13-2.4 13-5.4 V18"/>
          <path d="M11 24.5 c0 3 5.8 5.4 13 5.4 s13-2.4 13-5.4" opacity=".6"/>
          <path d="M21 14.6 h5 a2 2 0 0 1 0 4 h-5 m0 0 h2.4 m-2.4 0 v3.4 m0-7.4 v4" strokeWidth="1.3"/>
        </g>
      )}
    </svg>
  );
}

const tipoDesenho = seg =>
  seg?.includes("transmissao") ? "transmissao"
  : seg?.includes("distribuicao") ? "distribuicao"
  : seg?.includes("geracao") ? "geracao"
  : "moeda";

// Quadrinho com brilho atrás, como os itens da referência
function Tile({seg,cor=C.green,tam=56,style={}}){
  const d = tam*0.78;
  return(
    <div style={{
      width:tam,height:tam,borderRadius:tam*0.3,flexShrink:0,
      display:"flex",alignItems:"center",justifyContent:"center",
      background:`radial-gradient(60% 60% at 50% 40%, ${cor}2E 0%, ${C.surface} 100%)`,
      border:`1px solid ${cor}33`, boxShadow:`inset 0 1px 0 #FFFFFF0D, 0 6px 16px ${cor}1A`,
      ...style,
    }}>
      <Desenho tipo={tipoDesenho(seg)} cor={cor} tam={d}/>
    </div>
  );
}

const SegBadge = ({seg}) => seg.length===0 ? null : (
  <span style={{fontSize:10,fontWeight:600,color:C.purple,background:C.purpleBg,
    border:`1px solid ${C.purple}33`,padding:"2px 8px",borderRadius:20,whiteSpace:"nowrap"}}>
    {seg.map(s=>SEG_LABEL[s]).join(" · ")}
  </span>
);

const TipoBadge = ({tipo}) => (
  <span style={{fontSize:10,fontWeight:600,padding:"2px 7px",borderRadius:5,
    color:tipo==="JCP"?C.yellow:C.green, background:tipo==="JCP"?C.yellowBg:C.greenBg}}>{tipo}</span>
);

// Cartão de destaque: a data-com mais próxima de todas
function Destaque({ev,onNav}){
  const dias = diasAte(ev.dtCom);
  const passou = dias<0;
  const cor = passou?C.blue:dias<=5?C.green:C.purple;
  return(
    <div style={{
      borderRadius:18,padding:"22px 24px",marginBottom:18,
      background:`linear-gradient(135deg, ${cor}22 0%, ${C.card} 60%)`,
      border:`1px solid ${cor}44`,
    }}>
      <div style={{fontSize:11,fontWeight:700,color:cor,letterSpacing:.6,marginBottom:12}}>
        {passou ? "PAGAMENTO A CAMINHO" : dias===0 ? "ÚLTIMO DIA PARA COMPRAR" : "PRÓXIMA DATA-COM"}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:16}}>
        <span style={{fontSize:28,fontWeight:800}}>{ev.ticker}</span>
        <span style={{fontSize:14,color:C.sub}}>{ev.nome}</span>
        <SegBadge seg={ev.seg}/>
        <TipoBadge tipo={ev.tipo}/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:14}}>
        <div>
          <Lbl>Preço agora</Lbl>
          <Val size={22}>{ev.preco?`R$ ${fmt(ev.preco)}`:"—"}</Val>
          {ev.preco&&<div style={{fontSize:11,color:C.sub,marginTop:3}}>rende {fmt(ev.valor/ev.preco*100)}% neste provento</div>}
        </div>
        <div>
          <Lbl>Por cota</Lbl>
          <Val size={22} color={C.green}>R$ {fmt(ev.valor)}</Val>
        </div>
        <div>
          <Lbl>Data-com</Lbl>
          <Val size={16}>{ev.dataCom}</Val>
          <div style={{fontSize:11,color:cor,marginTop:3}}>
            {passou ? "já passou" : dias===0 ? "é hoje" : dias===1 ? "amanhã" : `em ${dias} dias`}
          </div>
        </div>
        <div>
          <Lbl>Pagamento</Lbl>
          <Val size={16}>{ev.pagamento||"a definir"}</Val>
          {ev.dtPgto&&<div style={{fontSize:11,color:C.sub,marginTop:3}}>em {diasAte(ev.dtPgto)} dias</div>}
        </div>
      </div>
      <div style={{fontSize:11,color:C.muted,marginTop:14,lineHeight:1.6}}>
        Para receber este provento é preciso ter a ação na carteira no fim do dia da data-com.
      </div>
      <button onClick={()=>onNav("bolaneve")} style={{
        marginTop:14,padding:"10px 22px",borderRadius:10,border:"none",
        background:cor,color:C.bg,fontWeight:700,fontSize:13,
      }}>Levar para a Bola de Neve →</button>
    </div>
  );
}

function CardAtivo({a,onClick}){
  const p = a.proximo;
  const dias = p ? diasAte(p.dtCom) : null;
  const perto = dias!==null && dias>=0 && dias<=7;
  return(
    <div onClick={onClick} style={{
      background:C.card,border:`1px solid ${perto?C.green+"55":C.border}`,borderRadius:14,
      padding:"16px 18px",cursor:"pointer",transition:"border-color .18s,background .18s",
    }}
    onMouseEnter={e=>{e.currentTarget.style.background=C.hover;}}
    onMouseLeave={e=>{e.currentTarget.style.background=C.card;}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
        <Tile seg={a.seg} cor={perto?C.green:C.blue} tam={42}/>
        <div style={{minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:7}}>
            <span style={{fontWeight:700,fontSize:15}}>{a.ticker}</span>
            {p&&<TipoBadge tipo={p.tipo}/>}
          </div>
          <div style={{fontSize:11,color:C.sub,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.nome}</div>
        </div>
      </div>
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4,flexWrap:"wrap"}}>
        {perto&&<span style={{fontSize:10,fontWeight:700,color:C.green,background:C.greenBg,padding:"2px 7px",borderRadius:5}}>
          {dias===0?"hoje":`${dias}d`}
        </span>}
      </div>
      <div style={{display:"flex",alignItems:"baseline",gap:8,marginBottom:8}}>
        <span style={{fontSize:17,fontWeight:700}}>{a.preco?`R$ ${fmt(a.preco)}`:"—"}</span>
        {a.dy!=null&&<span style={{fontSize:11,color:C.yellow}}>DY {fmt(a.dy)}%</span>}
      </div>
      <SegBadge seg={a.seg}/>

      {a.status==="carregando"&&<div style={{fontSize:12,color:C.muted,marginTop:12}}>Carregando…</div>}
      {a.status==="vazio"&&<div style={{fontSize:12,color:C.muted,marginTop:12}}>Sem dados no Fundamentus/PlayInvest</div>}

      {a.status==="ok"&&(
        <div style={{marginTop:12}}>
          {p?(
            <>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:5}}>
                <span style={{color:C.sub}}>Data-com</span><span style={{fontWeight:600}}>{p.dataCom}</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:5}}>
                <span style={{color:C.sub}}>Pagamento</span><span style={{fontWeight:600}}>{p.pagamento||"a definir"}</span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",fontSize:12}}>
                <span style={{color:C.sub}}>Por cota</span><span style={{fontWeight:700,color:C.green}}>R$ {fmt(p.valor)}</span>
              </div>
            </>
          ):(
            <div style={{fontSize:12,color:C.muted}}>
              Nenhum provento anunciado{a.ultimo?` · último: ${a.ultimo.dataCom}`:""}
            </div>
          )}
          <div style={{marginTop:12,paddingTop:10,borderTop:`1px solid ${C.border}`,fontSize:11,color:C.sub,display:"flex",justifyContent:"space-between",gap:8}}>
            <span>{a.recorrencia} pagto{a.recorrencia===1?"":"s"} em 12 meses</span>
            <span style={{color:C.text,fontWeight:600}}>R$ {fmt(a.pago12m)}/cota</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ANEL DOS PRÓXIMOS PAGAMENTOS ─────────────────────────────────────────────
const polar = (cx,cy,r,graus) => {
  const a = (graus-90)*Math.PI/180;
  return [cx+r*Math.cos(a), cy+r*Math.sin(a)];
};
// Fatia de anel (rosca) entre dois ângulos
function fatia(cx,cy,rExt,rInt,a0,a1){
  const [x0,y0]=polar(cx,cy,rExt,a0), [x1,y1]=polar(cx,cy,rExt,a1);
  const [x2,y2]=polar(cx,cy,rInt,a1), [x3,y3]=polar(cx,cy,rInt,a0);
  const grande = a1-a0>180?1:0;
  return `M${x0} ${y0} A${rExt} ${rExt} 0 ${grande} 1 ${x1} ${y1} L${x2} ${y2} A${rInt} ${rInt} 0 ${grande} 0 ${x3} ${y3} Z`;
}
const corPorPrazo = dias =>
  dias<0 ? C.blue : dias<=7 ? C.green : dias<=30 ? C.yellow : C.purple;

// ─── ARCO DOS PRÓXIMOS PAGAMENTOS ─────────────────────────────────────────────
// Meia-lua aberta embaixo: cada fatia é um provento a caminho.
const ABERTURA = 84;              // graus vazios embaixo
const ARCO_MAX = 7;               // fatias no arco

function Anel({eventos,selecionado,onSelecionar,onNav}){
  const lista = eventos.slice(0,ARCO_MAX);
  const N = lista.length;
  const L=520, A=452, cx=L/2, cy=250, rExt=228, rInt=146, rMed=(rExt+rInt)/2;
  const ev = lista[selecionado] || null;
  const dias = ev ? diasAte(ev.dtCom) : null;
  const corSel = ev ? corPorPrazo(dias) : C.blue;

  const inicio = -(360-ABERTURA)/2;
  const passo  = N ? (360-ABERTURA)/N : 0;
  // gira o arco para a fatia escolhida ficar sempre no topo
  const meioIdx = Math.floor(N/2);
  const desloc  = N ? (((selecionado-meioIdx)%N)+N)%N : 0;
  const arranjo = lista.map((_,i)=>({e:lista[(i+desloc)%N], idx:(i+desloc)%N}));

  return(
    <div style={{width:L,maxWidth:"100%",margin:"0 auto"}}>
      <svg viewBox={`0 0 ${L} ${A}`} style={{width:"100%",display:"block",overflow:"visible"}}>
        {/* trilho do arco */}
        <path d={fatia(cx,cy,rExt,rInt,inicio,inicio+(360-ABERTURA))}
          fill={C.surface} stroke={C.border} strokeWidth="1" opacity=".7"/>

        {arranjo.map(({e,idx},i)=>{
          const vao=2.2;
          const a0=inicio+i*passo+vao/2, a1=inicio+(i+1)*passo-vao/2, meio=(a0+a1)/2;
          const sel=idx===selecionado;
          const cor=corPorPrazo(diasAte(e.dtCom));
          const [dx,dy]=polar(0,0,sel?12:0,meio);   // a escolhida sobe para fora
          const flip=Math.abs(meio)>96;
          return(
            <g key={e.ticker+i} transform={`translate(${dx} ${dy})`}
               onClick={()=>onSelecionar(idx)} style={{cursor:"pointer"}}>
              {/* painel da fatia — o traço do mesmo tom arredonda os cantos */}
              <path d={fatia(cx,cy,sel?rExt+6:rExt-3,rInt+3,a0,a1)}
                fill={sel?C.hover:C.card} stroke={sel?C.hover:C.card}
                strokeWidth="9" strokeLinejoin="round"/>
              <path d={fatia(cx,cy,sel?rExt+6:rExt-3,rInt+3,a0,a1)}
                fill={cor} opacity={sel?.16:.07} stroke={cor} strokeWidth="9"
                strokeLinejoin="round" strokeOpacity={sel?.75:.16}/>

              <g transform={`translate(${cx} ${cy}) rotate(${meio}) translate(0 ${-rMed}) ${flip?"rotate(180)":""}`}
                 style={{pointerEvents:"none"}}>
                <g transform="translate(-15 -32)">
                  <Desenho tipo={tipoDesenho(e.seg)} cor={sel?cor:C.sub} tam={30}/>
                </g>
                <text y="6" textAnchor="middle" fontSize="12" fontWeight="700"
                  fill={sel?C.text:C.sub}>{e.ticker}</text>
                <text y="20" textAnchor="middle" fontSize="10" fontWeight="600" fill={cor}>
                  R$ {fmt(e.valor)}
                </text>
                <text y="33" textAnchor="middle" fontSize="8.5" fill={C.muted}>
                  {diasAte(e.dtCom)<0?"a caminho":diasAte(e.dtCom)===0?"data-com hoje":`em ${diasAte(e.dtCom)}d`}
                </text>
              </g>
            </g>
          );
        })}

        {/* miolo: pílula, ilustração e card de destaque */}
        <foreignObject x={cx-116} y={cy-138} width="232" height="312">
          <div xmlns="http://www.w3.org/1999/xhtml" style={{
            display:"flex",flexDirection:"column",alignItems:"center",
            fontFamily:C.font,color:C.text,textAlign:"center",
          }}>
            {!ev?(
              <div style={{fontSize:12,color:C.muted,marginTop:120}}>Nenhum provento a caminho</div>
            ):(
              <>
                <div style={{
                  display:"inline-flex",alignItems:"center",gap:7,padding:"6px 15px",borderRadius:20,
                  background:C.surface,border:`1px solid ${C.border}`,marginBottom:10,
                }}>
                  <span style={{
                    width:15,height:15,borderRadius:"50%",background:C.yellow,
                    display:"inline-flex",alignItems:"center",justifyContent:"center",
                    fontSize:9,fontWeight:800,color:"#06121F",
                  }}>R</span>
                  <span style={{fontSize:14,fontWeight:800,color:C.green}}>R$ {fmt(ev.valor)}</span>
                  <span style={{fontSize:10,color:C.muted}}>por cota</span>
                </div>

                <Tile seg={ev.seg} cor={corSel} tam={74} style={{marginBottom:10}}/>

                <div style={{
                  width:"100%",borderRadius:16,padding:"13px 14px",
                  background:`linear-gradient(165deg, ${corSel}14 0%, ${C.card} 60%)`,
                  border:`1px solid ${C.border}`,boxShadow:"0 14px 30px #00000055",
                }}>
                  <div style={{fontSize:18,fontWeight:800,lineHeight:1.15}}>{ev.ticker}</div>
                  <div style={{fontSize:11,color:C.sub,marginBottom:7,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{ev.nome}</div>
                  <div style={{fontSize:10.5,color:C.sub,lineHeight:1.6,marginBottom:10}}>
                    {dias<0?"Data-com já passou. O pagamento":"Para receber, tenha a ação até"}<br/>
                    <strong style={{color:corSel}}>
                      {dias<0?`cai em ${ev.pagamento||"data a definir"}`:`${ev.dataCom}${dias===0?" (hoje)":` · em ${dias} dia${dias===1?"":"s"}`}`}
                    </strong>
                  </div>
                  <button onClick={()=>onNav("bolaneve")} style={{
                    width:"100%",padding:"9px",borderRadius:11,border:"none",fontFamily:C.font,
                    background:C.blue,color:"#06121F",fontWeight:800,fontSize:11.5,cursor:"pointer",
                    boxShadow:`0 8px 20px ${C.blue}44`,
                  }}>LEVAR PARA A BOLA DE NEVE</button>
                </div>
              </>
            )}
          </div>
        </foreignObject>
      </svg>
    </div>
  );
}

// Título com linhas dos dois lados, como as faixas da referência
function Faixa({titulo,children,style={}}){
  return(
    <div style={{marginTop:14,...style}}>
      <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:12}}>
        <div style={{flex:1,height:1,background:C.border}}/>
        <div style={{fontSize:10,fontWeight:700,letterSpacing:1.2,color:C.muted}}>{titulo}</div>
        <div style={{flex:1,height:1,background:C.border}}/>
      </div>
      <div style={{display:"flex",gap:10,overflowX:"auto",paddingBottom:6,alignItems:"flex-end"}}>{children}</div>
    </div>
  );
}

// Card do item em destaque: maior e levemente inclinado, como na referência
function CardDestaque({ev,cor}){
  return(
    <div style={{
      width:150,flexShrink:0,borderRadius:18,padding:"14px 14px 15px",textAlign:"center",
      background:`linear-gradient(170deg, ${cor}1F 0%, ${C.card} 65%)`,
      border:`1px solid ${cor}66`,transform:"rotate(-4deg)",
      boxShadow:`0 16px 32px #00000066, 0 0 0 1px ${cor}22`,marginRight:6,
    }}>
      <div style={{display:"flex",justifyContent:"center",marginBottom:9}}>
        <Tile seg={ev.seg} cor={cor} tam={56}/>
      </div>
      <div style={{fontSize:13.5,fontWeight:800}}>{ev.ticker}</div>
      <div style={{fontSize:10,color:C.muted,marginBottom:9}}>data-com {ev.dataCom}</div>
      <div style={{
        fontSize:12,fontWeight:800,color:"#06121F",background:cor,
        padding:"5px 10px",borderRadius:20,
      }}>R$ {fmt(ev.valor)}</div>
    </div>
  );
}

// Cartão pequeno das faixas de baixo
function MiniCard({titulo,sub,valor,cor=C.green,ativo,onClick,seg,tam=46}){
  return(
    <div onClick={onClick} style={{
      width:124,background:C.card,
      border:`1px solid ${ativo?cor+"77":C.border}`,borderRadius:16,
      padding:"12px 11px",cursor:onClick?"pointer":"default",flexShrink:0,textAlign:"center",
    }}>
      <div style={{display:"flex",justifyContent:"center",marginBottom:8}}>
        <Tile seg={seg} cor={cor} tam={tam}/>
      </div>
      <div style={{fontSize:12.5,fontWeight:700}}>{titulo}</div>
      <div style={{fontSize:10,color:C.muted,marginBottom:8,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{sub}</div>
      <div style={{
        display:"inline-block",fontSize:11,fontWeight:700,color:cor,
        background:cor+"18",border:`1px solid ${cor}33`,padding:"3px 10px",borderRadius:20,
      }}>{valor}</div>
    </div>
  );
}

// Miniatura do feed de anúncios
function FeedItem({p}){
  const cor = p.tipo==="JCP"?C.yellow:C.green;
  return(
    <div style={{
      width:104,flexShrink:0,background:C.card,border:`1px solid ${C.border}`,
      borderRadius:13,padding:"9px 9px 8px",textAlign:"center",
    }}>
      <div style={{display:"flex",justifyContent:"center",marginBottom:7}}>
        <Tile seg={SETORES[p.ticker]?.seg} cor={cor} tam={34}/>
      </div>
      <div style={{fontSize:11,fontWeight:700}}>{p.ticker}</div>
      <div style={{
        marginTop:6,paddingTop:6,borderTop:`1px solid ${C.border}`,
        display:"flex",alignItems:"center",justifyContent:"center",gap:5,
      }}>
        <span style={{
          width:14,height:14,borderRadius:"50%",background:cor+"26",color:cor,
          fontSize:7.5,fontWeight:800,display:"inline-flex",alignItems:"center",justifyContent:"center",
        }}>{p.tipo==="JCP"?"J":"D"}</span>
        <span style={{fontSize:10,color:C.sub}}>{p.valor}</span>
      </div>
    </div>
  );
}

function Dashboard({cadeia,carteira=[],onNav,marketData,gestores={},busca="",extras=[],user,onResumo}){
  const [filtro,setFiltro] = useState("todos"); // todos|transmissao|distribuicao|carteira
  const [detalhe,setDetalhe] = useState(null);
  const [sel,setSel] = useState(0);
  const [aporte,setAporte] = useState("100");
  const [grupoAberto,setGrupoAberto] = useState(null);
  const {playAguarda,loading,recarregar:recarregarMercado} = marketData;

  const tickersCarteira = [...new Set(carteira.map(a=>a.ticker).filter(Boolean))];
  const tickers = [...new Set([...ENERGIA, ...tickersCarteira, ...cadeia.map(e=>e.ticker), ...extras])];
  const {ativos,carregando,recarregar} = useAgenda(tickers);

  const busc = busca.trim().toUpperCase();
  const visiveis = ativos.filter(a=>{
    if(busc) return a.ticker.includes(busc) || a.nome.toUpperCase().includes(busc);
    if(filtro==="carteira") return tickersCarteira.includes(a.ticker);
    if(filtro==="todos")    return true;
    return a.seg.includes(filtro);
  });

  const ordenados = [...visiveis].sort((a,b)=>{
    if(a.proximo && b.proximo) return a.proximo.dtCom - b.proximo.dtCom;
    if(a.proximo) return -1;
    if(b.proximo) return 1;
    return (b.pago12m||0)-(a.pago12m||0);
  });

  // Eventos que entram no anel: os 8 mais próximos
  const eventos = ordenados.filter(a=>a.proximo).map(a=>a.proximo).slice(0,ARCO_MAX);
  const selSeguro = Math.min(sel, Math.max(eventos.length-1,0));

  // Quanto os proventos a caminho rendem para a carteira dele
  const aReceber = ativos.reduce((t,a)=>{
    const posse = carteira.find(c=>c.ticker===a.ticker);
    return t + (posse&&a.proximo ? (Number(posse.qtd)||0)*a.proximo.valor : 0);
  },0);
  useEffect(()=>{ onResumo?.(aReceber); },[aReceber]);

  const hoje = new Date();
  const saudacao = hoje.getHours()<12 ? "Bom dia" : hoje.getHours()<18 ? "Boa tarde" : "Boa noite";
  const evSel = eventos[selSeguro] || null;
  const corDestaque = evSel ? corPorPrazo(diasAte(evSel.dtCom)) : C.blue;

  // Com R$ X, quantas cotas dá para comprar do ativo escolhido e quanto ele paga
  const ativoSel = evSel ? ativos.find(a=>a.ticker===evSel.ticker) : null;
  const simulacao = (evSel && ativoSel?.preco)
    ? (()=>{ const cotas=Math.floor((Number(aporte)||0)/ativoSel.preco);
             return cotas>0?{ticker:evSel.ticker,cotas,recebe:cotas*evSel.valor}:null; })()
    : null;

  // Os quatro grupos do painel
  const GRUPOS = [
    {id:"transmissao", titulo:"Transmissão",   seg:["transmissao"],  cor:C.blue,   filtro:a=>a.seg.includes("transmissao")},
    {id:"distribuicao",titulo:"Distribuição",  seg:["distribuicao"], cor:C.purple, filtro:a=>a.seg.includes("distribuicao")},
    {id:"geracao",     titulo:"Geração",       seg:["geracao"],      cor:C.yellow, filtro:a=>a.seg.includes("geracao")},
    {id:"carteira",    titulo:"Minha carteira",seg:[],               cor:C.green,  filtro:a=>tickersCarteira.includes(a.ticker)},
  ];
  const listaAberta = busc
    ? ordenados
    : grupoAberto ? ordenados.filter(GRUPOS.find(g=>g.id===grupoAberto).filtro) : [];
  const insidersRecentes = Object.values(gestores).filter(g=>g.recente);
  const alerta = eventos.find(e=>diasAte(e.dtCom)>=0 && diasAte(e.dtCom)<=2);

  if(detalhe){
    const a = ativos.find(x=>x.ticker===detalhe);
    if(!a) return null;
    const g = gestores[detalhe];
    return(
      <div className="page">
        <BackBtn onClick={()=>setDetalhe(null)}/>
        <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:6}}>
          <h2 style={{fontSize:24,fontWeight:800}}>{a.ticker}</h2>
          <span style={{fontSize:14,color:C.sub}}>{a.nome}</span>
          <SegBadge seg={a.seg}/>
        </div>
        <div style={{fontSize:12,color:C.muted,marginBottom:18}}>
          {a.preco?`Preço agora R$ ${fmt(a.preco)}`:"Preço indisponível"}
          {a.dy!=null?` · DY ${fmt(a.dy)}%`:""}
          {` · ${a.recorrencia} pagamentos nos últimos 12 meses · R$ ${fmt(a.pago12m)} por cota no período`}
        </div>
        {a.proximo&&<Destaque ev={a.proximo} onNav={onNav}/>}
        <Card style={{padding:18,marginBottom:16}}>
          <div style={{fontSize:13,fontWeight:700,marginBottom:4}}>Histórico de proventos</div>
          <div style={{fontSize:11,color:C.muted,marginBottom:12}}>Fonte: PlayInvest, pelo seu proxy</div>
          {(a.eventos||[]).slice(0,14).map((e,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,padding:"9px 0",borderBottom:i<13?`1px solid ${C.border}`:"none"}}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <TipoBadge tipo={e.tipo}/>
                <span style={{fontSize:12,color:C.sub}}>data-com {e.dataCom} · pgto {e.pagamento||"—"}</span>
              </div>
              <span style={{fontWeight:700,fontSize:13,color:C.green}}>R$ {fmt(e.valor)}</span>
            </div>
          ))}
          {(!a.eventos||a.eventos.length===0)&&<div style={{color:C.muted,fontSize:12,padding:"14px 0"}}>Sem histórico disponível.</div>}
        </Card>
        <Card style={{padding:18}}>
          <div style={{fontSize:13,fontWeight:700,marginBottom:10}}>👁 Insiders</div>
          {g?.status==="ok"
            ? <div style={{fontSize:12,color:trendColor(g.trend)}}>{trendIcon(g.trend)} {g.msg} · {g.saldo}</div>
            : <div style={{fontSize:12,color:C.muted}}>{g?.msg||"Sem dados de insiders para este ativo."}</div>}
          <button onClick={()=>onNav("gestores")} style={{marginTop:12,padding:"8px 16px",borderRadius:9,border:`1px solid ${C.border}`,background:"transparent",color:C.sub,fontSize:12}}>Ver todos os gestores →</button>
        </Card>
      </div>
    );
  }

  return(
    <div className="page">
      {/* faixa de anúncios, no alto */}
      <div style={{
        display:"flex",alignItems:"center",gap:10,marginBottom:14,
        padding:"8px 12px",borderRadius:14,background:C.surface,border:`1px solid ${C.border}`,
        overflowX:"auto",
      }}>
        <span style={{fontSize:10,fontWeight:700,letterSpacing:.8,color:C.muted,flexShrink:0}}>ANUNCIADOS AGORA</span>
        {loading&&<Spinner size={13}/>}
        {!loading&&playAguarda.length===0&&<span style={{fontSize:11,color:C.muted}}>nada agora</span>}
        {playAguarda.slice(0,10).map((p,i)=>(
          <span key={i} style={{
            display:"inline-flex",alignItems:"center",gap:6,flexShrink:0,
            padding:"4px 10px",borderRadius:20,background:C.card,border:`1px solid ${C.border}`,
          }}>
            <span style={{fontSize:11,fontWeight:700}}>{p.ticker}</span>
            <span style={{fontSize:10,color:p.tipo==="JCP"?C.yellow:C.green}}>{p.valor}</span>
          </span>
        ))}
      </div>

      <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,292px)",gap:18,alignItems:"start"}} className="painel">
        {/* ── centro ───────────────────────────────────────────────── */}
        <div style={{minWidth:0}}>

          {/* HERO */}
          <div style={{
            borderRadius:22,padding:"22px 24px 18px",marginBottom:16,
            background:`radial-gradient(90% 120% at 100% 0%, ${corDestaque}1A 0%, transparent 55%), linear-gradient(180deg, ${C.surface} 0%, ${C.card} 100%)`,
            border:`1px solid ${C.border}`,
          }}>
            <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,400px)",gap:16,alignItems:"center"}} className="hero">
              <div style={{minWidth:0}}>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:1,color:corDestaque,marginBottom:6}}>
                  {saudacao.toUpperCase()}{user?.name?`, ${user.name.split(" ")[0].toUpperCase()}`:""}
                </div>
                <h1 style={{fontSize:34,fontWeight:800,lineHeight:1.05,letterSpacing:-.5}}>
                  Bom dia com<br/>Dividendos
                </h1>
                <div style={{fontSize:12.5,color:C.sub,marginTop:9,lineHeight:1.6}}>
                  {eventos.length>0
                    ? <>Você tem <strong style={{color:C.text}}>{eventos.length} provento{eventos.length===1?"":"s"}</strong> a caminho,
                        somando <strong style={{color:C.green}}>R$ {fmt(eventos.reduce((t,e)=>t+e.valor,0))}</strong> por cota.</>
                    : carregando ? "Buscando os próximos pagamentos…" : "Nenhum provento anunciado para estes ativos."}
                </div>

                {/* simulador de aporte */}
                <div style={{marginTop:16,maxWidth:380}}>
                  <div style={{fontSize:11,color:C.sub,marginBottom:7}}>Simular aporte</div>
                  <div style={{display:"flex",gap:7,flexWrap:"wrap",alignItems:"center"}}>
                    <div style={{
                      display:"flex",alignItems:"center",gap:7,padding:"8px 12px",borderRadius:11,
                      background:C.bg,border:`1px solid ${C.border}`,flex:"1 1 130px",minWidth:120,
                    }}>
                      <span style={{fontSize:12,color:C.muted}}>R$</span>
                      <input value={aporte} onChange={e=>setAporte(e.target.value.replace(/[^\d]/g,""))}
                        inputMode="numeric"
                        style={{flex:1,minWidth:0,border:"none",background:"transparent",color:C.text,fontSize:14,fontWeight:700,outline:"none"}}/>
                    </div>
                    {[50,100,500].map(v=>(
                      <button key={v} onClick={()=>setAporte(String(v))} style={{
                        padding:"8px 13px",borderRadius:11,fontSize:12,fontWeight:700,
                        border:`1px solid ${String(v)===aporte?C.blue:C.border}`,
                        background:String(v)===aporte?C.blueBg:C.card,
                        color:String(v)===aporte?C.blue:C.sub,
                      }}>{v}</button>
                    ))}
                  </div>
                  <div style={{fontSize:11.5,color:C.sub,marginTop:9,lineHeight:1.6,minHeight:34}}>
                    {simulacao
                      ? <>Com R$ {fmt(Number(aporte)||0)} você compra <strong style={{color:C.text}}>{simulacao.cotas} cota{simulacao.cotas===1?"":"s"}</strong> de {simulacao.ticker} e recebe <strong style={{color:C.green}}>R$ {fmt(simulacao.recebe)}</strong> no próximo pagamento.</>
                      : <span style={{color:C.muted}}>Escolha um ativo no anel para simular.</span>}
                  </div>
                </div>
              </div>

              <div style={{minWidth:0}}>
                <Anel eventos={eventos} selecionado={selSeguro} onSelecionar={setSel} onNav={onNav}/>
              </div>
            </div>
          </div>

          {/* FAIXA DE ATIVOS, com o escolhido na moldura */}
          {eventos.length>0&&(
            <div style={{marginBottom:18}}>
              <div style={{display:"flex",gap:10,overflowX:"auto",padding:"4px 2px 14px",alignItems:"stretch"}}>
                {eventos.map((e,i)=>{
                  const sel=i===selSeguro, cor=corPorPrazo(diasAte(e.dtCom));
                  return(
                    <div key={e.ticker+i} onClick={()=>setSel(i)} style={{position:"relative",flexShrink:0,cursor:"pointer"}}>
                      <div style={{
                        width:116,borderRadius:16,padding:"11px 10px 12px",textAlign:"center",
                        background:sel?C.hover:C.card,
                        border:`1px solid ${sel?cor+"88":C.border}`,
                        boxShadow:sel?`0 0 0 3px ${cor}22, 0 12px 26px #00000055`:"none",
                      }}>
                        <div style={{display:"flex",justifyContent:"center",marginBottom:7}}>
                          <Tile seg={e.seg} cor={cor} tam={44}/>
                        </div>
                        <div style={{fontSize:12,fontWeight:700}}>{e.ticker}</div>
                        <div style={{fontSize:9.5,color:C.muted,marginBottom:7}}>{e.dataCom}</div>
                        <div style={{fontSize:11,fontWeight:700,color:cor}}>R$ {fmt(e.valor)}</div>
                      </div>
                      {sel&&(
                        <div style={{
                          position:"absolute",left:"50%",bottom:-9,transform:"translateX(-50%)",
                          width:0,height:0,borderLeft:"8px solid transparent",borderRight:"8px solid transparent",
                          borderTop:`9px solid ${cor}`,
                        }}/>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* BUSCA OU GRUPO ABERTO: lista de cards */}
          {(busc||grupoAberto)?(
            <>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
                {grupoAberto&&!busc&&(
                  <button onClick={()=>setGrupoAberto(null)} style={{
                    padding:"7px 14px",borderRadius:20,border:`1px solid ${C.border}`,
                    background:C.card,color:C.sub,fontSize:12,
                  }}>← Voltar</button>
                )}
                <span style={{fontSize:13,fontWeight:700}}>
                  {busc?`Busca por "${busc}"`:GRUPOS.find(g=>g.id===grupoAberto)?.titulo}
                </span>
                <span style={{fontSize:11,color:C.muted}}>{listaAberta.length} ativo{listaAberta.length===1?"":"s"}</span>
              </div>
              {listaAberta.length===0?(
                <Card style={{padding:30,textAlign:"center"}}>
                  <div style={{fontSize:13,color:C.sub}}>
                    {busc?`Nada encontrado para "${busc}".`:"Nenhum ativo neste grupo."}
                  </div>
                </Card>
              ):(
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(228px,1fr))",gap:12}}>
                  {listaAberta.map(a=><CardAtivo key={a.ticker} a={a} onClick={()=>setDetalhe(a.ticker)}/>)}
                </div>
              )}
            </>
          ):(
            /* QUATRO COLUNAS POR GRUPO */
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(196px,1fr))",gap:12}}>
              {GRUPOS.map(g=>{
                const doGrupo = ordenados.filter(g.filtro);
                const total12 = doGrupo.reduce((t,a)=>t+(a.pago12m||0),0);
                const corG = g.cor;
                return(
                  <div key={g.id} style={{
                    background:C.card,border:`1px solid ${C.border}`,borderRadius:18,padding:"14px 13px 12px",
                    display:"flex",flexDirection:"column",
                  }}>
                    <div style={{display:"flex",alignItems:"center",gap:9,marginBottom:11}}>
                      <Tile seg={g.seg} cor={corG} tam={38}/>
                      <div style={{minWidth:0}}>
                        <div style={{fontSize:13,fontWeight:800}}>{g.titulo}</div>
                        <div style={{fontSize:10,color:C.muted}}>{doGrupo.length} ativo{doGrupo.length===1?"":"s"}</div>
                      </div>
                    </div>

                    <button onClick={()=>setGrupoAberto(g.id)} disabled={doGrupo.length===0} style={{
                      width:"100%",padding:"9px",borderRadius:11,border:"none",marginBottom:11,
                      background:doGrupo.length?C.blue:C.border,color:doGrupo.length?"#06121F":C.muted,
                      fontWeight:800,fontSize:11.5,
                    }}>VER ATIVOS</button>

                    <div style={{
                      display:"flex",justifyContent:"space-between",fontSize:10.5,color:C.sub,
                      paddingBottom:9,marginBottom:4,borderBottom:`1px solid ${C.border}`,
                    }}>
                      <span>12 meses</span>
                      <span style={{fontWeight:700,color:C.text}}>R$ {fmt(total12)}/cota</span>
                    </div>

                    {doGrupo.length===0
                      ?<div style={{fontSize:11,color:C.muted,padding:"10px 0"}}>
                         {g.id==="carteira"?"Carteira vazia.":"Sem ativos."}
                       </div>
                      :doGrupo.slice(0,5).map((a,i)=>{
                        const p=a.proximo, cor=p?corPorPrazo(diasAte(p.dtCom)):C.muted;
                        const destaque=i===0&&!!p;
                        return(
                          <div key={a.ticker} onClick={()=>setDetalhe(a.ticker)} style={{
                            display:"flex",alignItems:"center",gap:8,padding:"7px 8px",marginTop:3,
                            borderRadius:9,cursor:"pointer",
                            background:destaque?cor+"12":"transparent",
                            borderLeft:`3px solid ${destaque?cor:"transparent"}`,
                          }}>
                            <div style={{
                              width:22,height:22,borderRadius:"50%",flexShrink:0,background:C.surface,
                              border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",
                            }}>
                              <Desenho tipo={tipoDesenho(a.seg)} cor={cor} tam={15}/>
                            </div>
                            <span style={{fontSize:11.5,fontWeight:700,flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.ticker}</span>
                            <span style={{fontSize:11,fontWeight:700,color:p?cor:C.muted}}>
                              {p?`R$ ${fmt(p.valor)}`:"—"}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── coluna da direita ────────────────────────────────────── */}
        <div style={{display:"flex",flexDirection:"column",gap:14,minWidth:0}}>
          {alerta&&(
            <div style={{
              borderRadius:16,padding:"14px 16px",
              background:`linear-gradient(135deg, ${C.blue} 0%, ${C.purple} 100%)`,
              color:"#0A1018",boxShadow:`0 10px 26px ${C.blue}33`,
            }}>
              <div style={{fontSize:12,fontWeight:800,marginBottom:4}}>
                {diasAte(alerta.dtCom)===0?"Hoje é a data-com":"Data-com chegando"}
              </div>
              <div style={{fontSize:11.5,lineHeight:1.6,opacity:.9}}>
                {alerta.ticker} paga R$ {fmt(alerta.valor)} por cota. Para receber, é preciso ter a ação no fim do dia {alerta.dataCom}.
              </div>
            </div>
          )}

          <Card style={{padding:16}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
              <div style={{fontSize:13,fontWeight:700}}>Atividade</div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <button onClick={()=>{recarregar();recarregarMercado();}} disabled={carregando||loading} title="Atualizar"
                  style={{border:"none",background:"transparent",color:C.sub,fontSize:13}}>
                  {carregando||loading?<Spinner size={13}/>:"🔄"}
                </button>
                <LiveDot/>
              </div>
            </div>

            <div style={{fontSize:10,fontWeight:700,color:C.muted,letterSpacing:.6,marginBottom:8}}>INSIDERS</div>
            {insidersRecentes.length===0
              ?<div style={{fontSize:12,color:C.muted,marginBottom:12}}>Nenhum movimento recente.</div>
              :insidersRecentes.slice(0,5).map(g=>(
                <div key={g.ticker} style={{display:"flex",alignItems:"center",gap:9,padding:"6px 0"}}>
                  <div style={{
                    width:28,height:28,borderRadius:"50%",flexShrink:0,
                    background:trendBg(g.trend),border:`1px solid ${trendColor(g.trend)}44`,
                    display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:trendColor(g.trend),
                  }}>{trendIcon(g.trend)}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:12,fontWeight:700}}>{g.ticker}</div>
                    <div style={{fontSize:10,color:C.muted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                      {g.historico[0]?.data} · {g.historico[0]?.acao.toLowerCase()}
                    </div>
                  </div>
                  <div style={{fontSize:11,fontWeight:700,color:trendColor(g.trend)}}>
                    {g.historico[0]?.vol.toLocaleString("pt-BR")}
                  </div>
                </div>
              ))}
            <button onClick={()=>onNav("gestores")} style={{marginTop:10,width:"100%",padding:"8px",borderRadius:10,border:`1px solid ${C.border}`,background:"transparent",color:C.sub,fontSize:12}}>Ver gestores →</button>
          </Card>

          <Card style={{padding:16}}>
            <div style={{fontSize:13,fontWeight:700,marginBottom:4}}>❄️ Bola de Neve</div>
            <div style={{fontSize:11,color:C.muted,marginBottom:10}}>
              {cadeia.length===0?"Sua cadeia ainda está vazia.":`${cadeia.length} elo${cadeia.length===1?"":"s"} na cadeia.`}
            </div>
            {cadeia.slice(0,4).map((e,i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"5px 0",fontSize:12}}>
                <span style={{fontWeight:700}}>{e.ticker}</span>
                <span style={{color:C.sub}}>nível {i+1}</span>
              </div>
            ))}
            <button onClick={()=>onNav("bolaneve")} style={{marginTop:10,width:"100%",padding:"9px",borderRadius:10,border:"none",background:C.green,color:C.bg,fontSize:12,fontWeight:700}}>
              {cadeia.length===0?"Começar agora":"Gerenciar cadeia"}
            </button>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// GESTORES — todos os ativos da B3 com movimentação, grid com payout + barra
// ══════════════════════════════════════════════════════════════════════════════
function Gestores({gestores={},carteira=[]}){
  const [busca,setBusca]    = useState("");
  const [filtro,setFiltro]  = useState("todos"); // todos|compra|venda|neutro
  const [detalhe,setDetalhe]= useState(null);

  // Dados reais de insiders (Fundamentus) para as ações da base e da carteira
  const todos = Object.values(gestores);
  const carregando = todos.filter(g=>g.status==="carregando").length;
  const lista = todos
    .filter(g => filtro==="todos"||g.trend===filtro)
    .filter(g => !busca || g.ticker.includes(busca.toUpperCase()) || g.nome.toLowerCase().includes(busca.toLowerCase()))
    .sort((a,b)=>{
      const ordem={compra:0,venda:1,neutro:2};
      return (ordem[a.trend]||2)-(ordem[b.trend]||2);
    });

  if(detalhe){
    const g = gestores[detalhe];
    if(!g) return null;
    const totalCompras=g.historico.filter(m=>m.acao==="Compra").reduce((s,m)=>s+m.vol,0);
    const totalVendas =g.historico.filter(m=>m.acao==="Venda").reduce((s,m)=>s+m.vol,0);
    return(
      <div className="page">
        <BackBtn onClick={()=>setDetalhe(null)}/>
        <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:24}}>
          <div style={{width:58,height:58,borderRadius:14,background:trendBg(g.trend),border:`1px solid ${trendColor(g.trend)}30`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,color:trendColor(g.trend),fontWeight:800}}>{trendIcon(g.trend)}</div>
          <div>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:5}}>
              <h2 style={{fontSize:22,fontWeight:700}}>{detalhe}</h2>
              <span style={{background:trendColor(g.trend)+"18",color:trendColor(g.trend),fontSize:11,fontWeight:600,padding:"3px 10px",borderRadius:20}}>{trendLabel(g.trend)}</span>
            </div>
            <div style={{fontSize:13,color:C.sub}}>{g.nome}</div>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:16}}>
          <Card style={{padding:14}}><Lbl>Saldo 3 meses</Lbl><Val size={16} color={trendColor(g.trend)}>{g.saldo}</Val></Card>
          <Card style={{padding:14,background:C.greenBg}}><Lbl>Comprado (12 meses)</Lbl><Val size={16} color={C.green}>+{totalCompras.toLocaleString("pt-BR")}</Val></Card>
          <Card style={{padding:14,background:C.redBg}}><Lbl>Vendido (12 meses)</Lbl><Val size={16} color={C.red}>-{totalVendas.toLocaleString("pt-BR")}</Val></Card>
        </div>
        <Card style={{padding:16,marginBottom:16}}>
          <ProgressBar value={g.payout||0} max={100} color={g.payout>=80?C.green:g.payout>=50?C.yellow:C.red} label="Payout %"/>
        </Card>
        <Card style={{padding:18}}>
          <div style={{fontSize:12,color:C.sub,fontWeight:600,marginBottom:4}}>Saldo mensal de controladores e administradores</div>
          <div style={{fontSize:11,color:C.muted,marginBottom:12}}>Fonte: Fundamentus (formulários da CVM). Cada linha é a compra ou venda líquida do mês.</div>
          {g.historico.length===0
            ?<div style={{color:C.muted,fontSize:12,textAlign:"center",padding:"16px 0"}}>{g.status==="ok"?"Sem movimentação de insiders no período.":g.msg}</div>
            :g.historico.map((m,i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"10px 0",borderBottom:i<g.historico.length-1?`1px solid ${C.border}`:"none"}}>
                <div>
                  <span style={{fontWeight:700,color:m.acao==="Compra"?C.green:C.red}}>{m.acao==="Compra"?"Comprou":"Vendeu"}</span>
                  <span style={{fontSize:13,color:C.sub,marginLeft:8}}>{m.data}{m.preco?` · preço médio R$ ${m.preco.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})}`:""}{m.valor?` · total R$ ${fmtQtd(m.valor)}`:""}</span>
                </div>
                <span style={{fontWeight:700,color:m.acao==="Compra"?C.green:C.red}}>{m.acao==="Compra"?"+":"-"}{m.vol.toLocaleString("pt-BR")}</span>
              </div>
            ))
          }
          <a href={`https://www.fundamentus.com.br/insiders.php?papel=${detalhe}&tipo=1`} target="_blank" rel="noreferrer" style={{display:"inline-block",marginTop:12,fontSize:12,color:C.blue}}>Ver no Fundamentus ↗</a>
        </Card>
      </div>
    );
  }


  return(
    <div className="page">
      <div style={{marginBottom:20}}>
        <div style={{fontSize:18,fontWeight:700,marginBottom:4}}>👁 Gestores</div>
        <div style={{fontSize:12,color:C.sub}}>Compras e vendas de controladores e administradores (dados do Fundamentus)</div>
      </div>

      {carregando>0&&<div style={{fontSize:12,color:C.muted,marginBottom:12}}>Carregando insiders de {carregando} ativos…</div>}

      {/* Busca e filtros */}
      <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap"}}>
        <input value={busca} onChange={e=>setBusca(e.target.value.toUpperCase())}
          placeholder="🔍 Buscar ticker ou empresa..."
          style={{flex:1,minWidth:180,padding:"9px 14px",borderRadius:10,border:`1px solid ${C.border}`,background:C.card,color:C.text,fontSize:13}}/>
        {["todos","compra","venda","neutro"].map(f=>(
          <button key={f} onClick={()=>setFiltro(f)} style={{
            padding:"8px 16px",borderRadius:8,fontSize:12,fontWeight:filtro===f?700:400,
            border:`1px solid ${filtro===f?(f==="compra"?C.green:f==="venda"?C.red:C.blue):C.border}`,
            background:filtro===f?(f==="compra"?C.greenBg:f==="venda"?C.redBg:C.blueBg):"transparent",
            color:filtro===f?(f==="compra"?C.green:f==="venda"?C.red:f==="neutro"?C.blue:C.text):C.sub,
          }}>{f==="todos"?"Todos":f==="compra"?"↑ Comprando":f==="venda"?"↓ Vendendo":"— Neutro"}</button>
        ))}
      </div>

      {/* Grid de cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:12}}>
        {lista.map((g,i)=>{
          return(
            <div key={i} onClick={()=>setDetalhe(g.ticker)} style={{
              background:C.card,border:`1px solid ${g.recente?trendColor(g.trend)+"44":C.border}`,
              borderRadius:12,padding:"14px 16px",cursor:"pointer",
              transition:"border-color .15s,background .15s",
            }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=trendColor(g.trend)+"66";e.currentTarget.style.background=C.hover;}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=g.recente?trendColor(g.trend)+"44":C.border;e.currentTarget.style.background=C.card;}}>
              {/* Header do card */}
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
                <span style={{fontSize:16,color:trendColor(g.trend)}}>{trendIcon(g.trend)}</span>
                <span style={{fontWeight:700,fontSize:14}}>{g.ticker}</span>
                <span style={{background:trendColor(g.trend)+"18",color:trendColor(g.trend),fontSize:10,padding:"2px 7px",borderRadius:12,fontWeight:600}}>{trendLabel(g.trend)}</span>
                {g.recente&&<span style={{background:C.yellowBg,color:C.yellow,fontSize:10,padding:"2px 7px",borderRadius:12,fontWeight:600}}>Recente</span>}
              </div>
              <div style={{fontSize:11,color:C.sub,marginBottom:10,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{g.msg}</div>
              {/* Barras */}
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                <ProgressBar value={g.payout||0} max={100} color={g.payout>=80?C.green:g.payout>=50?C.yellow:C.red} label="Payout %"/>
              </div>
              <div style={{marginTop:10,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{fontSize:12,fontWeight:700,color:trendColor(g.trend)}}>{g.saldo}</span>
                <span style={{fontSize:10,color:C.muted}}>{g.historico[0]?.data||"—"}</span>
              </div>
            </div>
          );
        })}
      </div>
      {lista.length===0&&(
        <div style={{textAlign:"center",padding:60,color:C.muted}}>
          <div style={{fontSize:32,marginBottom:12}}>🔍</div>
          <div>Nenhum resultado para "{busca}"</div>
        </div>
      )}
    </div>
  );
}


// ══════════════════════════════════════════════════════════════════════════════
// FREQUÊNCIA — por cadência + DY%, Payout%, valor do dividendo
// ══════════════════════════════════════════════════════════════════════════════
function Frequencia({carteira}){
  const [tab,setTab] = useState(1);
  const [expandido,setExpandido] = useState(null);
  const freqMap={1:"Mensal",2:"Bimestral",3:"Trimestral",6:"Semestral",12:"Anual"};

  // Todos os ativos do ACOES_BASE + CALENDARIO_B3, marcando os que estão na carteira
  const tickersCarteira = new Set(carteira.map(a=>a.ticker));
  // Mesclar ACOES_BASE com dados extras do CALENDARIO_B3
  const todosAtivos = ACOES_BASE.map(a => {
    const naCarteira = tickersCarteira.has(a.ticker);
    const dadosCarteira = naCarteira ? carteira.find(c=>c.ticker===a.ticker) : null;
    return { ...a, ...(dadosCarteira||{}), naCarteira };
  });

  const grupos = {};
  todosAtivos.forEach(a => {
    const f = a.freq||3;
    if(!grupos[f]) grupos[f]=[];
    const cal = CALENDARIO_B3.find(c=>c.ticker===a.ticker);
    const mesAtual = new Date().getMonth();
    const proximoPgto = cal?.meses.filter(m=>m.m>=mesAtual).sort((a,b)=>a.m-b.m)[0]
      || cal?.meses[0];
    grupos[f].push({...a, cal, proximoPgto, naCarteira: tickersCarteira.has(a.ticker)});
  });

  const ativos = (grupos[tab]||[]).sort((a,b)=>(b.dy||0)-(a.dy||0));

  return(
    <div className="page">
      <div style={{marginBottom:20}}>
        <div style={{fontSize:18,fontWeight:700,marginBottom:4}}>📆 Frequência de Dividendos</div>
        <div style={{fontSize:12,color:C.sub}}>Ativos agrupados por cadência de pagamento · DY%, Payout% e valor do dividendo</div>
      </div>

      {/* Tabs */}
      <div style={{display:"flex",gap:6,marginBottom:20,flexWrap:"wrap"}}>
        {[1,2,3,6,12].map(f=>{
          const count=(grupos[f]||[]).length;
          const on=tab===f;
          return(
            <button key={f} onClick={()=>{setTab(f);setExpandido(null);}} style={{
              padding:"7px 16px",borderRadius:8,border:`1px solid ${on?freqColor(f):C.border}`,
              background:on?freqColor(f)+"18":"transparent",
              color:on?freqColor(f):C.sub,fontSize:12,fontWeight:on?700:400,
            }}>
              {freqMap[f]} ({count})
            </button>
          );
        })}
      </div>

      {/* Tabela */}
      <div style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",minWidth:600}}>
          <thead>
            <tr style={{borderBottom:`1px solid ${C.border}`}}>
              {["Ativo","Preço","DY%","Payout%","Div./ação","Próx. pagamento","Valor próx."].map(h=>(
                <th key={h} style={{textAlign:"left",padding:"10px 12px",fontSize:10,color:C.muted,fontWeight:600,textTransform:"uppercase",letterSpacing:".5px",whiteSpace:"nowrap"}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ativos.map((a,i)=>(
              <tr key={i} style={{borderBottom:`1px solid ${C.border}22`,background:a.naCarteira?"#00C89606":"transparent"}}
                onMouseEnter={e=>e.currentTarget.style.background=C.hover}
                onMouseLeave={e=>e.currentTarget.style.background=a.naCarteira?"#00C89606":"transparent"}>
                <td style={{padding:"12px 12px"}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <span style={{fontWeight:700,fontSize:14}}>{a.ticker}</span>
                    {a.naCarteira&&<span style={{background:C.greenBg,color:C.green,fontSize:9,padding:"1px 5px",borderRadius:4,fontWeight:700}}>carteira</span>}
                  </div>
                  <div style={{fontSize:11,color:C.muted,marginTop:1}}>{a.nome}</div>
                </td>
                <td style={{padding:"12px 12px",fontSize:13,color:C.sub}}>R$ {fmt(a.preco)}</td>
                <td style={{padding:"12px 12px"}}>
                  <span style={{fontWeight:700,fontSize:13,color:a.dy>=10?C.green:a.dy>=6?C.yellow:C.sub}}>{a.dy?.toFixed(1)||"—"}%</span>
                </td>
                <td style={{padding:"12px 12px"}}>
                  <div style={{minWidth:80}}>
                    <div style={{fontWeight:600,fontSize:12,color:C.sub,marginBottom:3}}>{a.payout||"—"}%</div>
                    <ProgressBar value={a.payout||0} max={100} color={a.payout>=80?C.green:a.payout>=50?C.yellow:C.red} showPct={false}/>
                  </div>
                </td>
                <td style={{padding:"12px 12px",fontWeight:700,fontSize:13,color:C.green}}>R$ {fmt(a.div||0)}</td>
                <td style={{padding:"12px 12px",fontSize:12,color:C.sub}}>{a.proximoPgto?.dataCom||"—"}</td>
                <td style={{padding:"12px 12px",fontWeight:700,fontSize:13,color:C.yellow}}>
                  {a.proximoPgto?`R$ ${fmt(a.proximoPgto.val)}`:"—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {ativos.length===0&&(
        <div style={{textAlign:"center",padding:40,color:C.muted}}>Nenhum ativo nesta frequência</div>
      )}
    </div>
  );
}


// ══════════════════════════════════════════════════════════════════════════════
// BOLA DE NEVE — cadeia multinível com frações, sugestões automáticas, cronograma
// ══════════════════════════════════════════════════════════════════════════════
function BolaNeve({cadeia,setCadeia,gestores={}}){
  const [aporte,setAporte] = useState("50");
  const [busca,setBusca]   = useState("");
  const [aba,setAba]       = useState("cadeia"); // cadeia | sugestoes | cronograma

  const mesAtual = new Date().getMonth();
  const anoAtual = new Date().getFullYear();

  const sugestoes = sugerirProximo(cadeia);

  const addAtivoSugerido = (ativo) => {
    setCadeia(c=>[...c,{
      ticker:ativo.ticker, nome:ativo.nome, preco:ativo.preco,
      dy:ativo.dy, div:ativo.div, freq:ativo.freq, payout:ativo.payout,
      fracoes:0, acumulado:0,
    }]);
    setAba("cadeia");
  };

  const addAtivoManual = () => {
    const ticker = busca.trim().toUpperCase();
    if(!ticker) return;
    const base = ACOES_BASE.find(a=>a.ticker===ticker);
    const novo = base || {ticker,nome:ticker,preco:0,dy:0,div:0,freq:3,payout:0};
    setCadeia(c=>[...c,{...novo,fracoes:0,acumulado:0}]);
    setBusca("");
  };

  const remover = (i) => setCadeia(c=>c.filter((_,j)=>j!==i));

  const atualizarFracoes = (i, campo, val) => {
    setCadeia(c=>c.map((e,j)=>j===i?{...e,[campo]:parseFloat(val)||0}:e));
  };

  // Calcula cronograma: quando cada nível vai receber e quanto passa para o próximo
  const calcCronograma = () => {
    const eventos = [];
    const v = parseFloat(aporte)||0;
    if(cadeia.length===0||v===0) return eventos;

    // Nível 0: aporte inicial
    const elo0 = cadeia[0];
    const cal0 = CALENDARIO_B3.find(a=>a.ticker===elo0.ticker);
    if(!cal0) return eventos;

    let acumuladoAtual = v + (elo0.acumulado||0);
    const fracoes0 = elo0.fracoes > 0 ? elo0.fracoes : (elo0.preco>0 ? v/elo0.preco : 0);

    // Para cada nível
    cadeia.forEach((elo,nivel)=>{
      const cal = CALENDARIO_B3.find(a=>a.ticker===elo.ticker);
      if(!cal) return;

      const fracoes = nivel===0 ? fracoes0 : (elo.fracoes||0);
      const pgtos = cal.meses.sort((a,b)=>a.m-b.m);

      pgtos.forEach(pgto=>{
        const divRecebido = fracoes * pgto.val;
        eventos.push({
          nivel,
          ticker:elo.ticker,
          nome:elo.nome,
          mes:pgto.m,
          dataCom:pgto.dataCom,
          pagamento:pgto.pgto,
          divRecebido,
          passaParaProximo: nivel<cadeia.length-1 ? divRecebido : null,
          proxTicker: nivel<cadeia.length-1 ? cadeia[nivel+1].ticker : null,
        });
      });
    });

    return eventos.sort((a,b)=>a.mes!==b.mes?a.mes-b.mes:a.nivel-b.nivel);
  };

  const cronograma = calcCronograma();
  const totalAnual = cronograma.reduce((s,e)=>s+e.divRecebido,0);

  return(
    <div className="page">
      <div style={{marginBottom:20}}>
        <div style={{fontSize:18,fontWeight:700,marginBottom:4}}>❄️ Bola de Neve</div>
        <div style={{fontSize:12,color:C.sub}}>Cadeia multinível — o dividendo de cada nível alimenta o próximo automaticamente</div>
      </div>

      {/* Aporte inicial */}
      <div style={{background:C.card,border:`1px solid ${C.green}33`,borderRadius:14,padding:18,marginBottom:20}}>
        <div style={{fontSize:13,fontWeight:700,color:C.green,marginBottom:12}}>💰 Aporte inicial</div>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <span style={{color:C.sub,fontSize:14,fontWeight:600}}>R$</span>
          <input type="number" value={aporte} onChange={e=>setAporte(e.target.value)}
            style={{width:120,padding:"9px 12px",borderRadius:8,border:`1px solid ${C.border}`,background:C.bg,color:C.text,fontSize:16,fontWeight:700}}/>
          {cadeia.length>0&&(
            <div style={{fontSize:12,color:C.sub}}>
              → compra <span style={{color:C.green,fontWeight:700}}>
                {cadeia[0].preco>0?(parseFloat(aporte)/cadeia[0].preco).toFixed(4):0}
              </span> frações de <span style={{fontWeight:700}}>{cadeia[0].ticker}</span>
            </div>
          )}
        </div>
      </div>

      <TabBar tabs={[
        {id:"cadeia",label:"Minha Cadeia",count:cadeia.length},
        {id:"sugestoes",label:"Sugestões",count:sugestoes.length},
        {id:"cronograma",label:"Cronograma"},
      ]} active={aba} onChange={setAba}/>

      {/* ABA: CADEIA */}
      {aba==="cadeia"&&(
        <div>
          {cadeia.length===0?(
            <div style={{textAlign:"center",padding:"48px 0",color:C.muted}}>
              <div style={{fontSize:36,marginBottom:12}}>🌱</div>
              <div style={{fontSize:14,marginBottom:8}}>Cadeia vazia</div>
              <div style={{fontSize:12,marginBottom:20}}>Adicione o primeiro ativo pelas Sugestões ou manualmente</div>
              <button onClick={()=>setAba("sugestoes")} style={{padding:"10px 24px",borderRadius:10,border:"none",background:C.green,color:C.bg,fontWeight:700}}>
                Ver sugestões
              </button>
            </div>
          ):(
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {cadeia.map((elo,i)=>{
                const cor=[C.green,C.blue,C.yellow,C.purple,C.muted][i]||C.muted;
                const cal = CALENDARIO_B3.find(a=>a.ticker===elo.ticker);
                const proxPgto = cal?.meses.filter(m=>m.m>=mesAtual).sort((a,b)=>a.m-b.m)[0];
                return(
                  <div key={i} style={{background:C.card,border:`1px solid ${cor}33`,borderRadius:14,padding:18}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
                      <div style={{display:"flex",alignItems:"center",gap:10}}>
                        <div style={{width:28,height:28,borderRadius:7,background:cor+"20",border:`1px solid ${cor}44`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,color:cor}}>
                          #{i+1}
                        </div>
                        <div>
                          <span style={{fontWeight:700,fontSize:15,color:cor}}>{elo.ticker}</span>
                          <span style={{fontSize:12,color:C.sub,marginLeft:8}}>{elo.nome}</span>
                        </div>
                      </div>
                      <button onClick={()=>remover(i)} style={{background:"none",border:"none",color:C.muted,fontSize:16}}>✕</button>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:10,marginBottom:12}}>
                      <div>
                        <div style={{fontSize:10,color:C.muted,marginBottom:4}}>FRAÇÕES QUE TENHO</div>
                        <input type="number" step="0.0001" value={elo.fracoes||0}
                          onChange={e=>atualizarFracoes(i,"fracoes",e.target.value)}
                          style={{width:"100%",padding:"7px 10px",borderRadius:7,border:`1px solid ${C.border}`,background:C.bg,color:C.text,fontSize:13}}/>
                      </div>
                      <div>
                        <div style={{fontSize:10,color:C.muted,marginBottom:4}}>AGUARDANDO REINVESTIMENTO (R$)</div>
                        <input type="number" step="0.01" value={elo.acumulado||0}
                          onChange={e=>atualizarFracoes(i,"acumulado",e.target.value)}
                          style={{width:"100%",padding:"7px 10px",borderRadius:7,border:`1px solid ${C.border}`,background:C.bg,color:C.text,fontSize:13}}/>
                      </div>
                      <div style={{display:"flex",flexDirection:"column",justifyContent:"flex-end"}}>
                        <div style={{fontSize:10,color:C.muted,marginBottom:4}}>DIV/AÇÃO</div>
                        <div style={{fontSize:14,fontWeight:700,color:C.green}}>R$ {fmt(elo.div||0)}</div>
                      </div>
                      <div style={{display:"flex",flexDirection:"column",justifyContent:"flex-end"}}>
                        <div style={{fontSize:10,color:C.muted,marginBottom:4}}>DY%</div>
                        <div style={{fontSize:14,fontWeight:700,color:C.yellow}}>{elo.dy||0}%</div>
                      </div>
                    </div>
                    {proxPgto&&(()=>{
                      const statusDC2 = calcStatusDataCom(proxPgto.dataCom);
                      const liberado2 = statusDC2.status==="hoje"||statusDC2.status==="janela";
                      const bloqueado2 = statusDC2.status==="bloqueado";
                      return(
                        <div>
                          {liberado2&&(
                            <div style={{marginBottom:8,padding:"8px 14px",background:C.greenBg,border:`1px solid ${C.green}44`,borderRadius:8,display:"flex",alignItems:"center",gap:8}}>
                              <span style={{fontSize:14}}>✅</span>
                              <span style={{fontSize:12,fontWeight:700,color:C.green}}>
                                COMPRE AGORA — você está na janela da data-com ({proxPgto.dataCom})
                              </span>
                            </div>
                          )}
                          {bloqueado2&&(
                            <div style={{marginBottom:8,padding:"8px 14px",background:"#ffffff06",border:`1px solid ${C.border}`,borderRadius:8,display:"flex",alignItems:"center",gap:8}}>
                              <span style={{fontSize:14}}>🔒</span>
                              <span style={{fontSize:12,color:C.muted}}>
                                Aguarde — faltam <strong style={{color:C.yellow}}>{statusDC2.diasRestantes} dias</strong> para a data-com ({proxPgto.dataCom})
                              </span>
                            </div>
                          )}
                          <div style={{fontSize:11,color:C.sub,padding:"8px 12px",background:C.surface,borderRadius:8}}>
                            📅 Próximo pagamento: <span style={{color:cor,fontWeight:600}}>{proxPgto.dataCom}</span> · 
                            pgto {proxPgto.pgto} · R$ {fmt(proxPgto.val)}/ação
                            {elo.fracoes>0&&<span style={{color:C.green}}> → você recebe ≈ R$ {fmt(elo.fracoes*proxPgto.val)}</span>}
                            {i<cadeia.length-1&&<span style={{color:C.blue}}> → vai para {cadeia[i+1].ticker}</span>}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
              {/* Adicionar manual */}
              <div style={{display:"flex",gap:8,marginTop:8}}>
                <input value={busca} onChange={e=>setBusca(e.target.value.toUpperCase())}
                  placeholder="Ticker (ex: VIVT3)"
                  style={{flex:1,padding:"10px 14px",borderRadius:10,border:`1px dashed ${C.border}`,background:"transparent",color:C.text,fontSize:14}}/>
                <button onClick={addAtivoManual} style={{padding:"10px 20px",borderRadius:10,border:`1px dashed ${C.green}`,background:C.greenBg,color:C.green,fontWeight:700}}>
                  + Adicionar
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ABA: SUGESTÕES */}
      {aba==="sugestoes"&&(
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          <div style={{fontSize:12,color:C.sub,marginBottom:4}}>
            Sugestões baseadas em maior DY% × regularidade de pagamento (ações apenas)
          </div>
          {sugestoes.map((a,i)=>{
            const cal = CALENDARIO_B3.find(c=>c.ticker===a.ticker);
            const proxPgto = cal?.meses.filter(m=>m.m>=mesAtual).sort((a,b)=>a.m-b.m)[0];
            const g = gestores[a.ticker];
            return(
              <div key={i} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:18}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <div style={{width:36,height:36,borderRadius:9,background:C.greenBg,border:`1px solid ${C.green}33`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:800,color:C.green}}>#{i+1}</div>
                    <div>
                      <div style={{fontWeight:700,fontSize:15}}>{a.ticker}</div>
                      <div style={{fontSize:12,color:C.sub}}>{a.nome}</div>
                    </div>
                  </div>
                  <button onClick={()=>addAtivoSugerido(a)} style={{padding:"8px 18px",borderRadius:9,border:"none",background:C.green,color:C.bg,fontWeight:700,fontSize:13}}>
                    + Adicionar
                  </button>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:10}}>
                  <div><div style={{fontSize:9,color:C.muted,marginBottom:2}}>DY%</div><div style={{fontSize:14,fontWeight:700,color:C.yellow}}>{a.dy}%</div></div>
                  <div><div style={{fontSize:9,color:C.muted,marginBottom:2}}>DIV/AÇÃO</div><div style={{fontSize:14,fontWeight:700,color:C.green}}>R$ {fmt(a.div)}</div></div>
                  <div><div style={{fontSize:9,color:C.muted,marginBottom:2}}>PREÇO</div><div style={{fontSize:14,fontWeight:700}}>R$ {fmt(a.preco)}</div></div>
                  <div><div style={{fontSize:9,color:C.muted,marginBottom:2}}>FREQ.</div><div style={{fontSize:14,fontWeight:700,color:freqColor(a.freq)}}>{freqLabel(a.freq)}</div></div>
                </div>
                <ProgressBar value={a.payout||0} max={100} color={a.payout>=80?C.green:a.payout>=50?C.yellow:C.red} label="Payout %"/>
                {g?.status==="ok"&&<div style={{marginTop:8,fontSize:11,color:trendColor(g.trend)}}>
                  {trendIcon(g.trend)} Insiders: {trendLabel(g.trend)} · {g.saldo}
                </div>}
                {proxPgto&&(()=>{
                  const statusDC3 = calcStatusDataCom(proxPgto.dataCom);
                  const diasRestantes3 = statusDC3.diasRestantes;
                  return(
                    <div style={{marginTop:8}}>
                      <div style={{fontSize:11,color:C.sub,marginBottom:6}}>
                        📅 Próx. pagamento: {proxPgto.dataCom} · R$ {fmt(proxPgto.val)}/ação
                      </div>
                      {statusDC3.status==="bloqueado"&&(
                        <div style={{padding:"8px 12px",background:"#ffffff06",border:`1px solid ${C.border}`,borderRadius:8,fontSize:12}}>
                          🔒 Você tem <span style={{color:C.yellow,fontWeight:700}}>{diasRestantes3} dias</span> para comprar este ativo —
                          no dia {diasRestantes3+1} ele entra em data-ex e você perde o dividendo deste ciclo
                        </div>
                      )}
                      {(statusDC3.status==="hoje"||statusDC3.status==="janela")&&(
                        <div style={{padding:"8px 12px",background:C.greenBg,border:`1px solid ${C.green}44`,borderRadius:8,fontSize:12,fontWeight:700,color:C.green,animation:"pulse 1.5s infinite"}}>
                          ✅ COMPRE AGORA — você está dentro da janela da data-com!
                        </div>
                      )}
                      {statusDC3.status==="passou"&&(
                        <div style={{padding:"8px 12px",background:C.blueBg,border:`1px solid ${C.blue}33`,borderRadius:8,fontSize:12,color:C.blue}}>
                          ✓ Data-com já passou — aguarde o próximo ciclo para comprar
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      )}

      {/* ABA: CRONOGRAMA */}
      {aba==="cronograma"&&(
        <div>
          {cronograma.length===0?(
            <div style={{textAlign:"center",padding:40,color:C.muted}}>
              Configure sua cadeia e aporte para ver o cronograma
            </div>
          ):(
            <>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:20}}>
                <div style={{background:C.card,border:`1px solid ${C.green}33`,borderRadius:12,padding:16}}>
                  <div style={{fontSize:10,color:C.muted,marginBottom:4}}>TOTAL ANUAL ESTIMADO</div>
                  <div style={{fontSize:22,fontWeight:700,color:C.green}}>R$ {fmt(totalAnual)}</div>
                </div>
                <div style={{background:C.card,border:`1px solid ${C.blue}33`,borderRadius:12,padding:16}}>
                  <div style={{fontSize:10,color:C.muted,marginBottom:4}}>EVENTOS NO ANO</div>
                  <div style={{fontSize:22,fontWeight:700,color:C.blue}}>{cronograma.length}</div>
                </div>
              </div>
              {MESES.map((nomeMes,mi)=>{
                const eventosMes = cronograma.filter(e=>e.mes===mi);
                if(eventosMes.length===0) return null;
                const totalMes = eventosMes.reduce((s,e)=>s+e.divRecebido,0);
                return(
                  <div key={mi} style={{marginBottom:16}}>
                    <div style={{fontSize:12,fontWeight:700,color:C.sub,textTransform:"uppercase",letterSpacing:"1px",marginBottom:8,paddingBottom:6,borderBottom:`1px solid ${C.border}`}}>
                      {nomeMes} {anoAtual} · R$ {fmt(totalMes)} no total
                    </div>
                    {eventosMes.map((e,i)=>{
                      const cor=[C.green,C.blue,C.yellow,C.purple,C.muted][e.nivel]||C.muted;
                      return(
                        <div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 14px",background:C.card,borderRadius:10,marginBottom:6,border:`1px solid ${cor}22`}}>
                          <div style={{width:24,height:24,borderRadius:6,background:cor+"20",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:800,color:cor}}>
                            {e.nivel+1}
                          </div>
                          <div style={{flex:1}}>
                            <span style={{fontWeight:700,color:cor}}>{e.ticker}</span>
                            <span style={{fontSize:11,color:C.sub,marginLeft:6}}>data-com {e.dataCom} · pgto {e.pagamento}</span>
                          </div>
                          <div style={{textAlign:"right"}}>
                            <div style={{fontWeight:700,color:C.green,fontSize:13}}>R$ {fmt(e.divRecebido)}</div>
                            {e.passaParaProximo&&(
                              <div style={{fontSize:10,color:C.blue}}>→ {e.proxTicker}: R$ {fmt(e.passaParaProximo)}</div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// CALENDÁRIO — todos os ativos da B3 com dividendos, filtro por mês
// ══════════════════════════════════════════════════════════════════════════════
function Calendario(){
  const [mesesSel,setMesesSel] = useState(new Set([new Date().getMonth()]));
  const [busca,setBusca]       = useState("");
  const mesAtual               = new Date().getMonth();

  const toggleMes = (m) => {
    setMesesSel(prev => {
      const next = new Set(prev);
      if(next.has(m)) { if(next.size>1) next.delete(m); }
      else next.add(m);
      return next;
    });
  };

  const selecionarTodos = () => setMesesSel(new Set([0,1,2,3,4,5,6,7,8,9,10,11]));
  const limparSel = () => setMesesSel(new Set([mesAtual]));

  // Filtra ativos que pagam em algum dos meses selecionados
  const ativosFiltrados = CALENDARIO_B3
    .filter(a => !busca || a.ticker.includes(busca.toUpperCase()) || a.nome.toLowerCase().includes(busca.toLowerCase()))
    .filter(a => a.meses.some(m => mesesSel.has(m.m)))
    .sort((a,b) => b.dy - a.dy);

  return(
    <div className="page">
      <div style={{marginBottom:20}}>
        <div style={{fontSize:18,fontWeight:700,marginBottom:4}}>📅 Calendário de Dividendos</div>
        <div style={{fontSize:12,color:C.sub}}>Todos os ativos da B3 · filtre por meses para encontrar pagamentos coincidentes</div>
      </div>

      {/* Seletor de meses */}
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:16,marginBottom:16}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
          <div style={{fontSize:12,fontWeight:600,color:C.sub}}>Filtrar meses</div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={selecionarTodos} style={{fontSize:11,color:C.blue,background:"none",border:"none",cursor:"pointer"}}>Todos</button>
            <button onClick={limparSel} style={{fontSize:11,color:C.muted,background:"none",border:"none",cursor:"pointer"}}>Limpar</button>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:6}}>
          {MESES.map((m,i)=>{
            const sel = mesesSel.has(i);
            const atual = i===mesAtual;
            return(
              <button key={i} onClick={()=>toggleMes(i)} style={{
                padding:"8px 4px",borderRadius:8,border:`1px solid ${sel?C.green:atual?C.yellow+"44":C.border}`,
                background:sel?C.greenBg:atual?"#F5C84208":"transparent",
                color:sel?C.green:atual?C.yellow:C.sub,fontSize:12,fontWeight:sel?700:400,
              }}>
                {m}{atual&&" ●"}
              </button>
            );
          })}
        </div>
        {mesesSel.size>1&&(
          <div style={{marginTop:10,fontSize:11,color:C.blue}}>
            ✓ {mesesSel.size} meses selecionados · mostrando ativos que pagam em pelo menos um deles
          </div>
        )}
      </div>

      {/* Busca */}
      <input value={busca} onChange={e=>setBusca(e.target.value)}
        placeholder="🔍 Filtrar por ticker ou empresa..."
        style={{width:"100%",padding:"10px 14px",borderRadius:10,border:`1px solid ${C.border}`,background:C.card,color:C.text,fontSize:13,marginBottom:16}}/>

      {/* Resultados */}
      <div style={{fontSize:11,color:C.muted,marginBottom:12}}>
        {ativosFiltrados.length} ativo{ativosFiltrados.length!==1?"s":""} encontrado{ativosFiltrados.length!==1?"s":""}
      </div>

      <div style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",minWidth:700}}>
          <thead>
            <tr style={{borderBottom:`1px solid ${C.border}`}}>
              <th style={{textAlign:"left",padding:"10px 12px",fontSize:10,color:C.muted,fontWeight:600,textTransform:"uppercase",minWidth:100}}>Ativo</th>
              <th style={{textAlign:"center",padding:"10px 8px",fontSize:10,color:C.muted,fontWeight:600}}>DY%</th>
              <th style={{textAlign:"center",padding:"10px 8px",fontSize:10,color:C.muted,fontWeight:600}}>Payout%</th>
              {MESES.map((m,i)=>(
                <th key={i} style={{
                  textAlign:"center",padding:"10px 4px",fontSize:10,minWidth:50,
                  color:mesesSel.has(i)?C.green:i===mesAtual?C.yellow:C.muted,
                  fontWeight:mesesSel.has(i)||i===mesAtual?700:600,
                  background:mesesSel.has(i)?C.greenBg:i===mesAtual?"#F5C84208":"transparent",
                  borderRadius:4,
                }}>{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ativosFiltrados.map((a,ri)=>(
              <tr key={ri} style={{borderBottom:`1px solid ${C.border}22`}}
                onMouseEnter={e=>e.currentTarget.style.background=C.hover}
                onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                <td style={{padding:"10px 12px"}}>
                  <div style={{fontWeight:700,fontSize:13}}>{a.ticker}</div>
                  <div style={{fontSize:10,color:C.muted}}>{a.nome}</div>
                </td>
                <td style={{textAlign:"center",padding:"10px 8px"}}>
                  <span style={{fontWeight:700,fontSize:12,color:a.dy>=10?C.green:a.dy>=6?C.yellow:C.sub}}>{a.dy}%</span>
                </td>
                <td style={{textAlign:"center",padding:"10px 8px"}}>
                  <span style={{fontSize:11,color:C.sub}}>{a.payout}%</span>
                </td>
                {MESES.map((_,mi)=>{
                  const pgto = a.meses.find(m=>m.m===mi);
                  const sel = mesesSel.has(mi);
                  return(
                    <td key={mi} style={{
                      textAlign:"center",padding:"10px 4px",
                      background:pgto&&sel?C.greenBg:pgto?C.greenBg+"60":"transparent",
                      border:sel&&pgto?`1px solid ${C.green}30`:"1px solid transparent",
                      borderRadius:4,
                    }}>
                      {pgto?(
                        <div>
                          <div style={{fontSize:11,fontWeight:700,color:sel?C.green:C.sub}}>R$ {fmt(pgto.val)}</div>
                          <div style={{fontSize:9,color:C.muted}}>{pgto.dataCom}</div>
                        </div>
                      ):<span style={{color:C.muted,fontSize:12}}>—</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


// ══════════════════════════════════════════════════════════════════════════════
// CARTEIRA
// ══════════════════════════════════════════════════════════════════════════════
function Carteira({carteira,setCarteira}){
  const [editIdx,setEditIdx]=useState(null);
  const [form,setForm]=useState({});
  const [tipo,setTipo]=useState("acoes");

  const ehFII = a => a.setor==="FII"||(a.ticker&&/11$|12$|13$/.test(a.ticker));
  const acoes = carteira.filter(a=>!ehFII(a));
  const fiis  = carteira.filter(a=> ehFII(a));
  const lista = tipo==="acoes"?acoes:fiis;

  const startEdit=i=>{const real=carteira.findIndex(a=>a===lista[i]);setEditIdx(real);setForm({...lista[i]});};
  const saveEdit=()=>{
    const u=[...carteira];
    u[editIdx]={...form,qtd:+form.qtd,preco:+form.preco,precoMedio:+form.precoMedio,dy:+form.dy,div:+form.div,freq:+form.freq,payout:+form.payout};
    setCarteira(u);setEditIdx(null);
  };
  const remove=i=>{const real=carteira.findIndex(a=>a===lista[i]);setCarteira(carteira.filter((_,j)=>j!==real));};
  const addNew=()=>{
    const isFII=tipo==="fiis";
    const n={ticker:"",nome:"",qtd:0,preco:0,precoMedio:0,dy:0,div:0,setor:isFII?"FII":"Banco",freq:isFII?1:3,payout:isFII?95:0};
    setCarteira([...carteira,n]);setEditIdx(carteira.length);setForm(n);
  };
  const inp=(f,ph,type="text")=>(
    <input type={type} value={form[f]??""} placeholder={ph}
      onChange={e=>setForm(x=>({...x,[f]:e.target.value}))}
      style={{width:"100%",padding:"8px 10px",borderRadius:8,border:`1px solid ${C.border}`,background:C.bg,color:C.text,fontSize:13}}/>
  );

  const totalInv=lista.reduce((s,a)=>s+a.qtd*(a.precoMedio||a.preco||0),0);
  const divTotal=lista.reduce((s,a)=>s+a.qtd*(a.div||0),0);

  return(
    <div className="page">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20,flexWrap:"wrap",gap:12}}>
        <div>
          <h2 style={{fontSize:22,fontWeight:700,marginBottom:5}}>◉ Carteira</h2>
          <p style={{fontSize:13,color:C.sub}}>Cadastre seus ativos com ticker, quantidade e preço médio</p>
        </div>
        <button onClick={addNew} style={{padding:"10px 20px",borderRadius:10,border:"none",background:C.green,color:C.bg,fontWeight:700,fontSize:13}}>+ Adicionar</button>
      </div>

      <div style={{display:"flex",gap:6,marginBottom:16}}>
        {[{id:"acoes",label:`Ações (${acoes.length})`},{id:"fiis",label:`FIIs (${fiis.length})`}].map(t=>(
          <button key={t.id} onClick={()=>setTipo(t.id)} style={{
            padding:"8px 20px",borderRadius:8,border:`1px solid ${tipo===t.id?C.blue:C.border}`,
            background:tipo===t.id?C.blueBg:"transparent",color:tipo===t.id?C.blue:C.sub,fontSize:13,fontWeight:tipo===t.id?700:400,
          }}>{t.label}</button>
        ))}
      </div>

      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:16}}>
        <Card style={{flex:1,minWidth:140,padding:14}}><Lbl>Total investido</Lbl><Val size={19}>R$ {(totalInv/1000).toFixed(1)}k</Val></Card>
        <Card style={{flex:1,minWidth:140,padding:14}}><Lbl>Dividendos/mês</Lbl><Val size={19} color={C.green}>R$ {(divTotal).toFixed(0)}</Val></Card>
        <Card style={{flex:1,minWidth:140,padding:14}}><Lbl>Ativos</Lbl><Val size={19}>{lista.length}</Val></Card>
      </div>

      {editIdx!==null&&(
        <Card style={{marginBottom:16,border:`1px solid ${C.green}35`,padding:18}}>
          <div style={{fontSize:13,fontWeight:600,color:C.green,marginBottom:14}}>{form.ticker?"Editando "+form.ticker:"Novo ativo"}</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:8,marginBottom:14}}>
            {inp("ticker","Ticker (ex: ITUB4)")}{inp("nome","Nome")}
            {inp("qtd","Quantidade","number")}{inp("precoMedio","Preço médio (R$)","number")}
            {inp("dy","DY%","number")}{inp("div","Div./ação (R$)","number")}
            {inp("payout","Payout%","number")}{inp("setor","Setor")}
            <select value={form.freq??3} onChange={e=>setForm(f=>({...f,freq:+e.target.value}))}
              style={{padding:"8px 10px",borderRadius:8,border:`1px solid ${C.border}`,background:C.bg,color:C.text,fontSize:13}}>
              <option value={1}>Mensal</option><option value={2}>Bimestral</option>
              <option value={3}>Trimestral</option><option value={6}>Semestral</option><option value={12}>Anual</option>
            </select>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={saveEdit} style={{padding:"8px 20px",borderRadius:8,border:"none",background:C.green,color:C.bg,fontWeight:700}}>Salvar</button>
            <button onClick={()=>setEditIdx(null)} style={{padding:"8px 20px",borderRadius:8,border:`1px solid ${C.border}`,background:"transparent",color:C.sub}}>Cancelar</button>
          </div>
        </Card>
      )}

      {lista.length===0?(
        <div style={{textAlign:"center",padding:60,color:C.muted}}>
          <div style={{fontSize:32,marginBottom:12}}>{tipo==="fiis"?"🏢":"📈"}</div>
          <div style={{fontSize:14,marginBottom:6}}>Nenhum {tipo==="fiis"?"FII":"ação"} cadastrado</div>
          <div style={{fontSize:12}}>Clique em "+ Adicionar" para começar</div>
        </div>
      ):(
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",minWidth:600}}>
            <thead>
              <tr style={{borderBottom:`1px solid ${C.border}`}}>
                {["Ticker","Preço médio","DY","Payout","Div./ação","Frequência","Posição",""].map(h=>(
                  <th key={h} style={{padding:"10px 12px",textAlign:"left",fontSize:10,color:C.muted,fontWeight:600,textTransform:"uppercase",whiteSpace:"nowrap"}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lista.map((a,i)=>(
                <tr key={i} style={{borderBottom:`1px solid ${C.border}22`}}>
                  <td style={{padding:"12px 12px"}}>
                    <div style={{fontWeight:700,fontSize:14}}>{a.ticker||"—"}</div>
                    <div style={{fontSize:11,color:C.muted}}>{a.nome}</div>
                    <div style={{fontSize:10,color:C.muted}}>{a.qtd} {tipo==="fiis"?"cotas":"ações"}</div>
                  </td>
                  <td style={{padding:"12px 12px",fontSize:13,color:C.sub}}>R$ {(a.precoMedio||a.preco||0).toFixed(2)}</td>
                  <td style={{padding:"12px 12px"}}><span style={{fontWeight:700,fontSize:13,color:a.dy>=10?C.green:a.dy>=6?C.yellow:C.sub}}>{a.dy||"—"}%</span></td>
                  <td style={{padding:"12px 12px"}}>
                    <ProgressBar value={a.payout||0} max={100} color={a.payout>=80?C.green:a.payout>=50?C.yellow:C.red}/>
                  </td>
                  <td style={{padding:"12px 12px",fontWeight:700,fontSize:13,color:C.green}}>R$ {(a.div||0).toFixed(4)}</td>
                  <td style={{padding:"12px 12px"}}><span style={{background:freqColor(a.freq)+"18",color:freqColor(a.freq),fontSize:11,fontWeight:600,padding:"3px 8px",borderRadius:12}}>{freqLabel(a.freq)}</span></td>
                  <td style={{padding:"12px 12px",fontSize:13,color:C.sub}}>R$ {(a.qtd*(a.precoMedio||a.preco||0)).toLocaleString("pt-BR",{minimumFractionDigits:0})}</td>
                  <td style={{padding:"12px 12px",whiteSpace:"nowrap"}}>
                    <button onClick={()=>startEdit(i)} style={{background:"none",border:"none",color:C.sub,fontSize:15,marginRight:8}}>✎</button>
                    <button onClick={()=>remove(i)} style={{background:"none",border:"none",color:C.red,fontSize:15}}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// CONFIG
// ══════════════════════════════════════════════════════════════════════════════
function Config({config,user}){
  const linha=(rot,val)=>(
    <div style={{display:"flex",justifyContent:"space-between",gap:12,padding:"10px 0",borderBottom:`1px solid ${C.border}`,fontSize:13}}>
      <span style={{color:C.sub}}>{rot}</span><span style={{fontWeight:600,textAlign:"right",wordBreak:"break-all"}}>{val}</span>
    </div>
  );
  return(
    <div className="page">
      <div style={{fontSize:18,fontWeight:700,marginBottom:20}}>⚙️ Configurações</div>
      <Card style={{padding:20}}>
        <div style={{fontSize:14,fontWeight:700,marginBottom:8,color:C.blue}}>Google Drive</div>
        {DEMO_MODE
          ?<div style={{fontSize:13,color:C.sub,lineHeight:1.7}}>Modo demonstração: o login com Google ainda não foi configurado, então a carteira não é salva.</div>
          :<>
            {linha("Conta",user?.email||"—")}
            {linha("Pasta no Drive",config.DRIVE_FOLDER_NAME)}
            {linha("Arquivo",config.DRIVE_FILE_NAME)}
            <div style={{fontSize:12,color:C.muted,marginTop:12,lineHeight:1.6}}>A pasta é criada no seu Drive e não é compartilhada. O site só enxerga o que ele mesmo criou. A carteira é salva automaticamente alguns segundos depois de cada mudança.</div>
          </>}
      </Card>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// APP
// ══════════════════════════════════════════════════════════════════════════════
const PAGES = {dashboard:Dashboard, gestores:Gestores, frequencia:Frequencia, carteira:Carteira, bolaneve:BolaNeve, calendario:Calendario, config:Config};

export default function App(){
  const [page,setPage]         = useState("dashboard");
  const [busca,setBusca]       = useState("");
  const [mobile,setMobile]     = useState(window.innerWidth<768);
  const [menu,setMenu]         = useState(false);
  const [carteira,setCarteira] = useState(CARTEIRA_INICIAL);
  const [config,setConfig]     = useState(CONFIG_DEFAULT);
  // Estado da cadeia da Bola de Neve — salvo no Drive junto com a carteira
  const [cadeia,setCadeia]     = useState([]);
  const [pronto,setPronto]     = useState(false);

  const {user,authState,signIn,signOut,getToken} = useGoogleAuth(config);
  const {driveStatus,save,load}                  = useDrive(getToken,config);
  const carregouRef = useRef(false);   // só salva depois de ler o Drive, para não sobrescrever com dados vazios
  const ultimoRef   = useRef("");      // último conteúdo salvo/lido
  const marketData                            = useMarketData(carteira);
  const tickersInsiders = [...new Set([...ACOES_BASE.map(a=>a.ticker),...carteira.map(a=>a.ticker)])];
  const insiders  = useInsiders(authState==="ok" ? tickersInsiders : []);
  const gestores  = Object.fromEntries(tickersInsiders.map(t=>[t,montarGestor(t,insiders[t])]));

  const carregar=()=>load().then(r=>{
    if(!r.ok) return; // falhou ao ler: não ativa o salvamento automático
    const d=r.data;
    if(d?.carteira) setCarteira(d.carteira);
    if(d?.cadeia)   setCadeia(d.cadeia);
    ultimoRef.current=JSON.stringify({carteira:d?.carteira||CARTEIRA_INICIAL,cadeia:d?.cadeia||[]});
    carregouRef.current=true;
    setPronto(true);
  });

  useEffect(()=>{
    const r=()=>setMobile(window.innerWidth<768);
    window.addEventListener("resize",r);
    return()=>window.removeEventListener("resize",r);
  },[]);

  useEffect(()=>{
    if(authState==="ok"&&!DEMO_MODE) carregar();
  },[authState]);

  // Salvamento automático no Drive, 2s depois da última mudança
  useEffect(()=>{
    if(DEMO_MODE||!pronto) return;
    const conteudo=JSON.stringify({carteira,cadeia});
    if(conteudo===ultimoRef.current) return;
    const t=setTimeout(async()=>{
      if(await save({carteira,cadeia})) ultimoRef.current=conteudo;
    },2000);
    return()=>clearTimeout(t);
  },[carteira,cadeia,pronto]);

  if(authState!=="ok") return <><style>{css}</style><LoginScreen authState={authState} signIn={signIn}/></>;

  const Page = PAGES[page];

  const [aReceber,setAReceber] = useState(0);

  // se o texto buscado parece um ticker, o painel também vai buscar esse ativo
  const extras = /^[A-Z]{4}\d{1,2}$/.test(busca.trim()) ? [busca.trim()] : [];

  return(
    <>
      <style>{css}</style>
      <style>{`.sidebar{transform:${mobile?(menu?"translateX(0)":"translateX(-100%)"):"none"}}`}</style>
      <div style={{
        minHeight:"100vh",padding:mobile?0:"20px 20px 24px",
        background:`radial-gradient(90% 60% at 50% -10%, ${C.blue}1F 0%, transparent 60%), ${C.bg}`,
      }}>
        <div style={{
          maxWidth:1500,margin:"0 auto",background:C.surface,
          border:mobile?"none":`1px solid ${C.border}`,borderRadius:mobile?0:24,overflow:"hidden",
          boxShadow:mobile?"none":"0 24px 60px #00000055",
        }}>
          <TopBar mobile={mobile} onMenu={()=>setMenu(true)} busca={busca} setBusca={setBusca}
            aReceber={aReceber} user={user}/>
          <div style={{display:"flex",alignItems:"flex-start"}}>
            <Sidebar active={page} onNav={p=>{setPage(p);setMenu(false);}}
              mobileOpen={menu} onClose={()=>setMenu(false)} flutuante={mobile}
              user={user} onSignOut={signOut}
              driveStatus={driveStatus} onSave={async()=>{if(!DEMO_MODE&&!carregouRef.current){await carregar();return;} if(await save({carteira,cadeia})) ultimoRef.current=JSON.stringify({carteira,cadeia});}}/>
            <div style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",minHeight:"calc(100vh - 120px)",background:C.bg,borderLeft:mobile?"none":`1px solid ${C.border}`}}>
              <main style={{flex:1,padding:mobile?"16px 14px":"22px 24px",width:"100%",minWidth:0}}>
                <Page
                  carteira={carteira} setCarteira={setCarteira}
                  cadeia={cadeia} setCadeia={setCadeia}
                  onNav={setPage} config={config} setConfig={setConfig} user={user}
                  marketData={marketData} gestores={gestores}
                  busca={busca} extras={extras} onResumo={setAReceber}
                />
              </main>
              <footer style={{padding:"12px 24px",borderTop:`1px solid ${C.border}`,fontSize:11,color:C.muted,display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}>
                <span>Bom Dia com Dividendos · {user?.email}</span>
                <span>Fontes: PlayInvest · Fundamentus</span>
              </footer>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
