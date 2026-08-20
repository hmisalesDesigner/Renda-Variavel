import { useState, useEffect, useCallback } from "react";

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const CONFIG_DEFAULT = {
  GOOGLE_CLIENT_ID: "SEU_CLIENT_ID.apps.googleusercontent.com",
  ALLOWED_EMAIL: "seu@email.com",
  DRIVE_FILE_NAME: "bom-dia-dividendos-backup.json",
};
const DEMO_MODE = true;
const DEMO_USER = { name: "Investidor", email: "seu@email.com", picture: null };

// ─── TOKENS ───────────────────────────────────────────────────────────────────
const C = {
  bg:"#0D0F14", surface:"#13161E", card:"#191D28", border:"#252A3A", hover:"#1E2335",
  green:"#00C896", greenBg:"#00C89612", red:"#F0506E", redBg:"#F0506E12",
  yellow:"#F5C842", yellowBg:"#F5C84212", blue:"#4D9EFF", blueBg:"#4D9EFF12",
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
  .page { animation:fadeUp .28s ease both; }
  button { font-family:inherit; cursor:pointer; }
  input,select,textarea { font-family:inherit; }
  input:focus,select:focus,textarea:focus { outline:1.5px solid ${C.green}!important; }
`;

// ─── DADOS ────────────────────────────────────────────────────────────────────
const MES_ATUAL = new Date().getMonth(); // 0=Jan

const CARTEIRA_INICIAL = []; // Carteira vazia — adicione seus ativos na aba Carteira

// Calendário anual de dividendos (meses com pagamento = valor, sem pagamento = null)
const RADAR_ANUAL = [
  {ticker:"PETR4", nome:"Petrobras",      payout:60, dy:13.2, meses:[null,null,null,0.78,0.78,0.78,0.78,0.78,null,null,0.78,0.78]},
  {ticker:"ITUB4", nome:"Itaú Unibanco",  payout:72, dy:6.8,  meses:[0.44,0.44,0.44,0.44,0.44,0.44,0.47,0.47,0.47,0.47,0.47,0.47]},
  {ticker:"BBAS3", nome:"Banco do Brasil",payout:40, dy:9.1,  meses:[0.62,null,null,0.62,null,0.62,null,null,0.66,null,null,0.66]},
  {ticker:"BBDC4", nome:"Banco Bradesco", payout:68, dy:8.4,  meses:[0.38,0.38,0.38,0.38,0.38,0.38,0.38,0.38,0.38,0.38,0.38,0.38]},
  {ticker:"VALE3", nome:"Vale",           payout:55, dy:7.6,  meses:[null,null,null,1.20,null,null,null,1.20,1.20,1.20,null,1.20]},
  {ticker:"VIVT3", nome:"Vivo",           payout:88, dy:7.4,  meses:[1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00]},
  {ticker:"TAEE11",nome:"Taesa",          payout:95, dy:10.2, meses:[0.29,null,null,0.29,null,null,0.31,null,null,0.31,null,null]},
  {ticker:"EGIE3", nome:"Engie Brasil",   payout:78, dy:9.8,  meses:[null,1.15,null,1.15,null,null,null,1.18,null,null,null,1.20]},
  {ticker:"TRPL4", nome:"CTEEP",          payout:85, dy:11.3, meses:[0.64,null,null,0.64,null,null,0.68,null,null,0.68,null,null]},
  {ticker:"MXRF11",nome:"Maxi Renda FII", payout:95, dy:12.1, meses:[0.10,0.10,0.10,0.10,0.10,0.10,0.10,0.10,0.10,0.10,0.10,0.10]},
  {ticker:"HGLG11",nome:"CSHG Logística", payout:92, dy:8.6,  meses:[1.38,1.38,1.38,1.40,1.40,1.40,1.40,1.40,1.40,1.40,1.40,1.40]},
  {ticker:"XPML11",nome:"XP Malls",       payout:90, dy:9.2,  meses:[0.80,0.80,0.80,0.83,0.83,0.83,0.83,0.83,0.83,0.83,0.83,0.83]},
  {ticker:"SAPR11",nome:"Sanepar",        payout:55, dy:8.1,  meses:[0.42,null,null,0.42,null,null,0.45,null,null,0.45,null,null]},
  {ticker:"CPLE6", nome:"Copel",          payout:65, dy:8.9,  meses:[null,0.22,null,0.22,null,0.24,null,0.24,null,0.25,null,null]},
  {ticker:"TIMS3", nome:"TIM",            payout:70, dy:7.2,  meses:[null,null,0.29,null,null,0.29,null,null,0.29,null,null,0.29]},
];

const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

const GESTORES_DB = {
  MXRF11:{nome:"Maxi Renda FII", trend:"compra",saldo:"+12.500 cotas", msg:"Gestores comprando forte há 2 meses.",
    hoje:[{acao:"Compra",vol:3000,gestor:"Votorantim Asset",hora:"09:32"}],
    historico:[{data:"12/08",acao:"Compra",vol:7500,gestor:"Votorantim Asset"},{data:"05/08",acao:"Compra",vol:5000,gestor:"Votorantim Asset"}]},
  HGLG11:{nome:"CSHG Logística", trend:"venda", saldo:"−3.200 cotas",  msg:"Redução de posição pela gestora.",
    hoje:[{acao:"Venda",vol:1200,gestor:"Credit Suisse HG",hora:"10:15"}],
    historico:[{data:"10/08",acao:"Venda",vol:3200,gestor:"Credit Suisse HG"}]},
  XPML11:{nome:"XP Malls",       trend:"compra",saldo:"+8.000 cotas",  msg:"XP Gestão aumentando posição.",
    hoje:[],
    historico:[{data:"11/08",acao:"Compra",vol:8000,gestor:"XP Gestão"}]},
  VIVT3: {nome:"Vivo",           trend:"compra",saldo:"+200.000 ações",msg:"Controladora comprando. Sinal positivo.",
    hoje:[{acao:"Compra",vol:50000,gestor:"Telefônica Brasil",hora:"11:02"}],
    historico:[{data:"08/08",acao:"Compra",vol:200000,gestor:"Telefônica Brasil S.A."}]},
  ITUB4: {nome:"Itaú Unibanco",  trend:"venda", saldo:"−50.000 ações", msg:"Itaúsa reduziu posição.",
    hoje:[{acao:"Venda",vol:20000,gestor:"Itaúsa",hora:"09:48"}],
    historico:[{data:"07/08",acao:"Venda",vol:50000,gestor:"Itaúsa"}]},
  TAEE11:{nome:"Taesa",          trend:"compra",saldo:"+30.000 ações", msg:"CEMIG aumentando participação.",
    hoje:[],
    historico:[{data:"06/08",acao:"Compra",vol:30000,gestor:"CEMIG GT"}]},
  BBAS3: {nome:"Banco do Brasil",trend:"neutro",saldo:"Sem mov.",      msg:"Nenhuma movimentação relevante.",
    hoje:[],historico:[]},
  WEGE3: {nome:"WEG",            trend:"compra",saldo:"+15.000 ações", msg:"Família Perini reforça posição.",
    hoje:[],
    historico:[{data:"01/08",acao:"Compra",vol:15000,gestor:"Família Perini"}]},
  CPLE6: {nome:"Copel",          trend:"venda", saldo:"−10.000 ações", msg:"Governo do PR vendendo após privatização.",
    hoje:[{acao:"Venda",vol:5000,gestor:"Governo do Paraná",hora:"14:22"}],
    historico:[{data:"09/08",acao:"Venda",vol:10000,gestor:"Governo do Paraná"}]},
  TRPL4: {nome:"CTEEP",          trend:"compra",saldo:"+25.000 ações", msg:"ISA Capital aumentando participação.",
    hoje:[],
    historico:[{data:"03/08",acao:"Compra",vol:25000,gestor:"ISA Capital"}]},
  EGIE3: {nome:"Engie Brasil",   trend:"neutro",saldo:"Sem mov.",      msg:"Sem movimentações no período.",
    hoje:[],historico:[]},
  SAPR11:{nome:"Sanepar",        trend:"compra",saldo:"+18.000 ações", msg:"Governo do PR reforçando posição.",
    hoje:[],
    historico:[{data:"04/08",acao:"Compra",vol:18000,gestor:"Governo do Paraná"}]},
};

const BOLA_REC = [
  {ticker:"MXRF11",nome:"Maxi Renda FII",  preco:10.45, dy:12.1,div:0.10,freq:1, payout:95,motivo:"36 meses consecutivos, gestores comprando"},
  {ticker:"HGLG11",nome:"CSHG Logística",  preco:165.0, dy:8.6, div:1.40,freq:1, payout:92,motivo:"Contratos logísticos de longo prazo"},
  {ticker:"VIVT3", nome:"Vivo",            preco:54.30, dy:7.4, div:1.00,freq:1, payout:88,motivo:"Telecom dominante, DY crescente"},
  {ticker:"XPML11",nome:"XP Malls",        preco:108.0, dy:9.2, div:0.83,freq:1, payout:90,motivo:"Shoppings premium, vacância mínima"},
  {ticker:"CPLE6", nome:"Copel",           preco:10.92, dy:8.9, div:0.24,freq:2, payout:65,motivo:"Energia elétrica, receita previsível"},
  {ticker:"EGIE3", nome:"Engie Brasil",    preco:48.20, dy:9.8, div:1.18,freq:2, payout:78,motivo:"Maior geradora privada do Brasil"},
  {ticker:"TAEE11",nome:"Taesa",           preco:12.18, dy:10.2,div:0.31,freq:3, payout:95,motivo:"Contratos indexados ao IPCA"},
  {ticker:"TRPL4", nome:"CTEEP",           preco:24.10, dy:11.3,div:0.68,freq:3, payout:85,motivo:"Maior transmissora do Brasil"},
  {ticker:"BBAS3", nome:"Banco do Brasil", preco:28.90, dy:9.1, div:0.66,freq:3, payout:40,motivo:"Banco estatal sólido, DY alto"},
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

const Row = ({children,onClick,style={}}) => (
  <div onClick={onClick} style={{
    display:"flex",alignItems:"center",gap:14,padding:"14px 18px",
    background:C.card,border:`1px solid ${C.border}`,borderRadius:12,
    cursor:onClick?"pointer":undefined,transition:"border-color .18s,background .18s",
    marginBottom:8,...style,
  }}
    onMouseEnter={onClick?e=>{e.currentTarget.style.borderColor=C.green;e.currentTarget.style.background=C.hover;}:undefined}
    onMouseLeave={onClick?e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.background=C.card;}:undefined}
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

const Spinner = () => (
  <div style={{width:15,height:15,border:`2px solid ${C.border}`,borderTopColor:C.green,borderRadius:"50%",animation:"spin .7s linear infinite",flexShrink:0}}/>
);

const LiveDot = ({color=C.green}) => (
  <span style={{width:7,height:7,borderRadius:"50%",background:color,animation:"pulse 2s infinite",display:"inline-block",flexShrink:0}}/>
);

const BackBtn = ({onClick}) => (
  <button onClick={onClick} style={{display:"flex",alignItems:"center",gap:6,marginBottom:22,background:"none",border:"none",color:C.sub,fontSize:13,padding:0}}>← Voltar</button>
);

const SectionTitle = ({title,sub}) => (
  <div style={{marginBottom:24}}>
    <h2 style={{fontSize:22,fontWeight:700,marginBottom:5,color:C.text}}>{title}</h2>
    {sub&&<p style={{fontSize:13,color:C.sub,lineHeight:1.6}}>{sub}</p>}
  </div>
);

const EmptyState = ({icon="📭",msg}) => (
  <Card style={{textAlign:"center",padding:"48px 24px"}}>
    <div style={{fontSize:40,marginBottom:12}}>{icon}</div>
    <div style={{fontSize:14,color:C.muted}}>{msg}</div>
  </Card>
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
          fontWeight:on?600:400,fontSize:13,transition:"all .15s",
        }}>
          {t.label}
          {t.count!=null&&<span style={{background:on?(t.color||C.green):C.border,color:on?C.bg:C.muted,borderRadius:20,fontSize:10,padding:"1px 7px",fontWeight:700,minWidth:18,textAlign:"center"}}>{t.count}</span>}
        </button>
      );
    })}
  </div>
);

const InputField = ({label,value,onChange,type="text",placeholder=""}) => (
  <div style={{marginBottom:14}}>
    <Lbl style={{marginBottom:6}}>{label}</Lbl>
    <input type={type} value={value} onChange={onChange} placeholder={placeholder}
      style={{width:"100%",padding:"10px 14px",borderRadius:10,border:`1px solid ${C.border}`,background:C.surface,color:C.text,fontSize:14}}/>
  </div>
);

// ─── AUTH / DRIVE ─────────────────────────────────────────────────────────────

// ══════════════════════════════════════════════════════════════════════════════
// CAMADA DE DADOS REAIS
// ══════════════════════════════════════════════════════════════════════════════

// Proxy para contornar CORS quando necessário
const PROXY = "https://api.allorigins.win/get?url=";

async function fetchPlayInvest(ticker) {
  // PlayInvest não tem CORS — busca direta
  try {
    const r = await fetch(`https://playinvest.com.br/dividendos/${ticker.toLowerCase()}`);
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    // Histórico de dividendos
    const rows = doc.querySelectorAll("table tr");
    const historico = [];
    rows.forEach(tr => {
      const tds = tr.querySelectorAll("td");
      if (tds.length >= 4) {
        const dataCom = tds[0]?.textContent?.trim();
        const valor = tds[1]?.textContent?.trim();
        const pagamento = tds[2]?.textContent?.trim();
        const tipo = tds[3]?.textContent?.trim();
        if (dataCom && dataCom.match(/\d{2}\/\d{2}\/\d{4}/)) {
          historico.push({ dataCom, valor: parseFloat(valor?.replace(",", ".")) || 0, pagamento, tipo });
        }
      }
    });

    // Crescimento anual
    const anuais = {};
    doc.querySelectorAll("table").forEach(tbl => {
      const rows2 = tbl.querySelectorAll("tr");
      rows2.forEach(tr => {
        const tds = tr.querySelectorAll("td");
        if (tds.length >= 2) {
          const ano = tds[0]?.textContent?.trim();
          const val = tds[1]?.textContent?.trim()?.replace("R$","")?.replace(",",".")?.trim();
          if (ano?.match(/^20\d{2}$/) && val) anuais[ano] = parseFloat(val) || 0;
        }
      });
    });

    return { historico, anuais };
  } catch (e) {
    console.warn("PlayInvest fetch error:", ticker, e);
    return { historico: [], anuais: {} };
  }
}

async function fetchPlayInvestHome() {
  // Últimos proventos anunciados
  try {
    const r = await fetch("https://playinvest.com.br/");
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    const proventos = [];
    doc.querySelectorAll("table").forEach(tbl => {
      const rows = tbl.querySelectorAll("tr");
      rows.forEach(tr => {
        const tds = tr.querySelectorAll("td");
        if (tds.length >= 3) {
          const tickerEl = tds[0]?.querySelector("a");
          const ticker = tickerEl?.textContent?.trim();
          const tipo = tds[1]?.textContent?.trim();
          const valor = tds[2]?.textContent?.trim();
          if (ticker && valor && ticker.match(/^[A-Z]{4}\d{1,2}$/)) {
            proventos.push({ ticker, tipo, valor });
          }
        }
      });
    });
    return proventos;
  } catch (e) {
    console.warn("PlayInvest home error:", e);
    return [];
  }
}

async function fetchPlayInvestAgenda(mes, ano) {
  // Agenda mensal — ex: /agenda/agosto/2026
  const nomesMes = ["janeiro","fevereiro","marco","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  const nomeMes = nomesMes[mes];
  try {
    const r = await fetch(`https://playinvest.com.br/agenda/${nomeMes}/${ano}`);
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const proventos = [];
    doc.querySelectorAll("table tr").forEach(tr => {
      const tds = tr.querySelectorAll("td");
      if (tds.length >= 4) {
        const tickerEl = tds[0]?.querySelector("a");
        const ticker = tickerEl?.textContent?.trim();
        const tipo = tds[1]?.textContent?.trim();
        const valor = tds[2]?.textContent?.trim();
        const rendimento = tds[3]?.textContent?.trim();
        if (ticker?.match(/^[A-Z]{4}\d{1,2}$/)) {
          proventos.push({ ticker, tipo, valor: parseFloat(valor?.replace("R$","")?.replace(",",".")) || 0, rendimento });
        }
      }
    });
    return proventos;
  } catch (e) {
    console.warn("PlayInvest agenda error:", e);
    return [];
  }
}

async function fetchMeusDividendos(ticker) {
  // Meus Dividendos — payout%, score, preço justo, mapa de calor
  try {
    const r = await fetch(`https://www.meusdividendos.com/acao/${ticker}`);
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const text = doc.body?.innerText || doc.body?.textContent || "";

    // Payout%
    let payout = null;
    const payoutMatch = text.match(/Payout\s+([\d,\.]+)%/);
    if (payoutMatch) payout = parseFloat(payoutMatch[1].replace(",", "."));

    // Score
    let score = null;
    const scoreMatch = text.match(/([\d,\.]+)\/10/);
    if (scoreMatch) score = parseFloat(scoreMatch[1].replace(",", "."));

    // DY
    let dy = null;
    const dyMatch = text.match(/Dividend Yield[^\d]*([\d,\.]+)%/);
    if (dyMatch) dy = parseFloat(dyMatch[1].replace(",", "."));

    // Preço justo (consenso)
    let precoJusto = null;
    const pjMatch = text.match(/Consenso\s*R\$\s*([\d,\.]+)/);
    if (pjMatch) precoJusto = parseFloat(pjMatch[1].replace(",", "."));

    // P/L
    let pl = null;
    const plMatch = text.match(/P\/L\s+([\d,\.]+)/);
    if (plMatch) pl = parseFloat(plMatch[1].replace(",", "."));

    // Mapa de calor — tabela de DY por mês/ano
    const mapaCalor = {};
    doc.querySelectorAll("table tr").forEach(tr => {
      const tds = tr.querySelectorAll("td");
      if (tds.length >= 13) {
        const ano = tds[0]?.textContent?.trim();
        if (ano?.match(/^20\d{2}$/)) {
          mapaCalor[ano] = [];
          for (let i = 1; i <= 12; i++) {
            const val = tds[i]?.textContent?.trim()?.replace("%","")?.replace(",",".");
            mapaCalor[ano].push(parseFloat(val) || 0);
          }
        }
      }
    });

    return { payout, score, dy, precoJusto, pl, mapaCalor };
  } catch (e) {
    console.warn("MeusDividendos error:", ticker, e);
    return { payout: null, score: null, dy: null, precoJusto: null, pl: null, mapaCalor: {} };
  }
}



async function fetchGuiaAgenda() {
  // Guia do Investidor — agenda completa atualizada a cada 15 min
  try {
    const r = await fetch("https://data.guiadoinvestidor.com.br/agenda-dividendos");
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const proventos = [];
    doc.querySelectorAll("table tr").forEach(tr => {
      const tds = tr.querySelectorAll("td");
      if (tds.length >= 4) {
        const ticker = tds[0]?.textContent?.trim();
        const dataCom = tds[1]?.textContent?.trim();
        const pagamento = tds[2]?.textContent?.trim();
        const valor = tds[3]?.textContent?.trim();
        const dy = tds[4]?.textContent?.trim();
        if (ticker?.match(/^[A-Z]{4}\d{1,2}$/)) {
          proventos.push({ ticker, dataCom, pagamento, valor: parseFloat(valor?.replace("R$","")?.replace(",",".")) || 0, dy });
        }
      }
    });
    return proventos;
  } catch (e) {
    console.warn("Guia agenda error:", e);
    return [];
  }
}

async function fetchGuiaRadar() {
  // Guia do Investidor — radar histórico (previsão por mês)
  try {
    const r = await fetch("https://data.guiadoinvestidor.com.br/radar-dividendos?tipo_data=date_position");
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const radar = {};
    doc.querySelectorAll("table tr").forEach(tr => {
      const tds = tr.querySelectorAll("td");
      if (tds.length >= 13) {
        const ticker = tds[0]?.textContent?.trim();
        if (ticker?.match(/^[A-Z]{4}\d{1,2}$/)) {
          radar[ticker] = [];
          for (let i = 1; i <= 12; i++) {
            const cell = tds[i]?.textContent?.trim();
            radar[ticker].push(cell ? parseFloat(cell.replace("R$","").replace(",",".")) || null : null);
          }
        }
      }
    });
    return radar;
  } catch (e) {
    console.warn("Guia radar error:", e);
    return {};
  }
}

// Hook central de dados de mercado
function useMarketData(carteira) {
  const [data, setData] = useState({
    playHistorico: {},   // PlayInvest: histórico por ticker
    playAguarda: [],     // PlayInvest home: últimos anúncios
    agendaMes: [],       // PlayInvest: agenda do mês atual
    guiaAgenda: [],      // Guia do Investidor: agenda completa
    guiaRadar: {},       // Guia do Investidor: radar previsão mensal
    meusDados: {},       // Meus Dividendos: payout%, score, etc por ticker
    loading: true,
    loadingMsg: "Carregando dados do mercado...",
    erro: null,
    ultimaAtt: null,
  });

  const carregar = useCallback(async () => {
    if (!carteira?.length) return;
    setData(d => ({ ...d, loading: true, loadingMsg: "Buscando cotações..." }));

    try {
      const tickers = carteira.map(a => a.ticker);
      const agora = new Date();

      // 1. Agenda do mês atual (PlayInvest)
      setData(d => ({ ...d, loadingMsg: "Buscando agenda do mês..." }));
      const agendaMes = await fetchPlayInvestAgenda(agora.getMonth(), agora.getFullYear());

      // 3. Últimos anúncios (PlayInvest home)
      setData(d => ({ ...d, loadingMsg: "Buscando últimos anúncios..." }));
      const playAguarda = await fetchPlayInvestHome();

      // 4. Agenda geral (Guia do Investidor)
      setData(d => ({ ...d, loadingMsg: "Buscando agenda de dividendos..." }));
      const guiaAgenda = await fetchGuiaAgenda();

      // 5. Radar (Guia do Investidor)
      setData(d => ({ ...d, loadingMsg: "Buscando radar histórico..." }));
      const guiaRadar = await fetchGuiaRadar();

      // 6. Dados por ticker (PlayInvest + Meus Dividendos) — sequencial para não sobrecarregar
      const playHistorico = {};
      const meusDados = {};
      for (const ticker of tickers) {
        setData(d => ({ ...d, loadingMsg: `Carregando ${ticker}...` }));
        playHistorico[ticker] = await fetchPlayInvest(ticker);
        meusDados[ticker] = await fetchMeusDividendos(ticker);
        await new Promise(r => setTimeout(r, 200)); // throttle gentil
      }

      setData({
        playHistorico, playAguarda,
        agendaMes, guiaAgenda, guiaRadar, meusDados,
        loading: false, loadingMsg: "", erro: null,
        ultimaAtt: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      });
    } catch (e) {
      setData(d => ({ ...d, loading: false, erro: "Erro ao carregar dados. Verifique a conexão." }));
    }
  }, [carteira]);

  useEffect(() => { carregar(); }, [carregar]);

  return { ...data, recarregar: carregar };
}

function useGoogleAuth(config){
  const [user,setUser]           = useState(DEMO_MODE?DEMO_USER:null);
  const [token,setToken]         = useState(DEMO_MODE?"demo":null);
  const [authState,setAuthState] = useState(DEMO_MODE?"ok":"idle");

  const handleCred=useCallback(r=>{
    try{
      const p=JSON.parse(atob(r.credential.split(".")[1]));
      if(p.email!==config.ALLOWED_EMAIL){setAuthState("denied");return;}
      setUser({name:p.name,email:p.email,picture:p.picture});
      window.google.accounts.oauth2.initTokenClient({
        client_id:config.GOOGLE_CLIENT_ID,scope:"https://www.googleapis.com/auth/drive.file profile email",
        callback:t=>{if(t.access_token){setToken(t.access_token);setAuthState("ok");}},
      }).requestAccessToken({prompt:""});
    }catch{setAuthState("idle");}
  },[config]);

  const signIn=()=>{
    setAuthState("loading");
    if(!window.google)return;
    window.google.accounts.id.prompt(n=>{
      if(n.isNotDisplayed()||n.isSkippedMoment()){
        window.google.accounts.oauth2.initTokenClient({
          client_id:config.GOOGLE_CLIENT_ID,scope:"https://www.googleapis.com/auth/drive.file profile email",
          callback:t=>{
            if(!t.access_token)return;
            fetch("https://www.googleapis.com/oauth2/v3/userinfo",{headers:{Authorization:`Bearer ${t.access_token}`}})
              .then(r=>r.json()).then(i=>{
                if(i.email!==config.ALLOWED_EMAIL){setAuthState("denied");return;}
                setUser({name:i.name,email:i.email,picture:i.picture});
                setToken(t.access_token);setAuthState("ok");
              });
          },
        }).requestAccessToken();
      }
    });
  };
  const signOut=()=>{
    if(window.google&&token)window.google.accounts.oauth2.revoke(token);
    setUser(null);setToken(null);setAuthState("idle");
  };
  useEffect(()=>{
    if(DEMO_MODE)return;
    const s=document.createElement("script");
    s.src="https://accounts.google.com/gsi/client";s.async=true;
    s.onload=()=>window.google.accounts.id.initialize({client_id:config.GOOGLE_CLIENT_ID,callback:handleCred,auto_select:true});
    document.head.appendChild(s);
    return()=>document.head.removeChild(s);
  },[handleCred,config]);
  return{user,token,authState,signIn,signOut};
}

function useDrive(token,config){
  const [status,setStatus]=useState("idle");
  const save=async data=>{
    if(!token||token==="demo"){setStatus("saved");setTimeout(()=>setStatus("idle"),2000);return;}
    setStatus("saving");
    try{
      const body=JSON.stringify({...data,savedAt:new Date().toISOString()},null,2);
      const sr=await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${config.DRIVE_FILE_NAME}'`,{headers:{Authorization:`Bearer ${token}`}});
      const sd=await sr.json();const eid=sd.files?.[0]?.id;
      const meta=JSON.stringify({name:config.DRIVE_FILE_NAME,mimeType:"application/json"});
      const form=new FormData();
      form.append("metadata",new Blob([meta],{type:"application/json"}));
      form.append("file",new Blob([body],{type:"application/json"}));
      await fetch(eid?`https://www.googleapis.com/upload/drive/v3/files/${eid}?uploadType=multipart`:"https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
        {method:eid?"PATCH":"POST",headers:{Authorization:`Bearer ${token}`},body:form});
      setStatus("saved");setTimeout(()=>setStatus("idle"),3000);
    }catch{setStatus("error");setTimeout(()=>setStatus("idle"),3000);}
  };
  const load=async()=>{
    if(!token||token==="demo")return null;
    try{
      const sr=await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${config.DRIVE_FILE_NAME}'`,{headers:{Authorization:`Bearer ${token}`}});
      const sd=await sr.json();const id=sd.files?.[0]?.id;if(!id)return null;
      return await(await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`,{headers:{Authorization:`Bearer ${token}`}})).json();
    }catch{return null;}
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
          <p style={{fontSize:13,color:C.sub,lineHeight:1.7}}>Acompanhe dividendos de ações e FIIs da B3 e monitore a movimentação dos gestores</p>
        </div>
        <Card>
          {denied?(
            <div style={{textAlign:"center",padding:"8px 0"}}>
              <div style={{fontSize:40,marginBottom:12}}>🚫</div>
              <Val size={15} color={C.red} style={{marginBottom:8}}>Acesso negado</Val>
              <div style={{fontSize:13,color:C.sub,marginBottom:18,lineHeight:1.7}}>Apenas a conta autorizada tem acesso.</div>
              <button onClick={signIn} style={{padding:"8px 20px",borderRadius:8,border:`1px solid ${C.border}`,background:"transparent",color:C.sub,fontSize:13}}>Tentar outra conta</button>
            </div>
          ):(
            <>
              <div style={{fontSize:13,color:C.sub,lineHeight:1.8,marginBottom:22}}>Acesse com sua conta Google. Seus dados ficam salvos no Google Drive.</div>
              <button onClick={signIn} disabled={loading} style={{
                width:"100%",display:"flex",alignItems:"center",justifyContent:"center",gap:12,
                padding:"13px",borderRadius:10,border:`1px solid ${C.border}`,
                background:C.surface,color:C.text,fontSize:14,fontWeight:600,transition:"border-color .2s",
              }}
                onMouseEnter={e=>!loading&&(e.currentTarget.style.borderColor=C.green)}
                onMouseLeave={e=>(e.currentTarget.style.borderColor=C.border)}
              >
                {loading?<Spinner/>:(
                  <svg width="18" height="18" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                  </svg>
                )}
                {loading?"Aguardando Google...":"Entrar com Google"}
              </button>
              <div style={{marginTop:16,padding:"10px 14px",background:C.greenBg,borderRadius:10,border:`1px solid ${C.green}22`}}>
                <div style={{fontSize:11,color:C.green,fontWeight:600,marginBottom:3}}>🔒 Acesso restrito</div>
                <div style={{fontSize:11,color:C.sub}}>Apenas a conta configurada pode entrar neste painel.</div>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
const NAV=[
  {id:"dashboard", icon:"◈",  label:"Dashboard"},
  {id:"gestores",  icon:"👁",  label:"Gestores"},
  {id:"frequencia",icon:"📅", label:"Frequência"},
  {id:"carteira",  icon:"◉",  label:"Carteira"},
  {id:"bolaneve",  icon:"❄️", label:"Bola de Neve"},
  {id:"radar",     icon:"◎",  label:"Radar"},
  {id:"config",    icon:"⚙️", label:"Configurações"},
];

function Sidebar({active,onNav,mobileOpen,onClose,user,onSignOut,driveStatus,onSave}){
  const dc=driveStatus==="saved"?C.green:driveStatus==="error"?C.red:C.muted;
  const dl={idle:"Salvar no Drive",saving:"Salvando...",saved:"Salvo ✓",error:"Erro"}[driveStatus];
  const vendasHoje=Object.values(GESTORES_DB).some(g=>g.hoje?.some(m=>m.acao==="Venda"));

  return(
    <>
      {mobileOpen&&<div onClick={onClose} style={{position:"fixed",inset:0,background:"#00000095",zIndex:40}}/>}
      <aside className="sidebar" style={{position:"fixed",top:0,left:0,height:"100vh",width:215,background:C.surface,borderRight:`1px solid ${C.border}`,display:"flex",flexDirection:"column",zIndex:50,transition:"transform .25s ease"}}>
        <div style={{padding:"20px 16px 16px",borderBottom:`1px solid ${C.border}`}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:24}}>☀️</span>
            <div>
              <div style={{fontSize:13,fontWeight:700,color:C.green,lineHeight:1.1}}>Bom Dia</div>
              <div style={{fontSize:10,color:C.muted}}>com Dividendos · B3</div>
            </div>
          </div>
        </div>
        <nav style={{flex:1,padding:"10px 8px",display:"flex",flexDirection:"column",gap:2,overflowY:"auto"}}>
          {NAV.map(item=>{
            const on=active===item.id;
            return(
              <button key={item.id} onClick={()=>{onNav(item.id);onClose();}} style={{
                width:"100%",display:"flex",alignItems:"center",gap:10,
                padding:"10px 12px",borderRadius:10,border:"none",
                background:on?C.greenBg:"transparent",
                color:on?C.green:C.sub,fontWeight:on?600:400,fontSize:13,transition:"all .15s",
              }}>
                <span style={{fontSize:15,width:20,textAlign:"center"}}>{item.icon}</span>
                {item.label}
                {item.id==="radar"&&<span style={{marginLeft:"auto"}}><LiveDot/></span>}
                {item.id==="gestores"&&vendasHoje&&<span style={{marginLeft:"auto"}}><LiveDot color={C.red}/></span>}
              </button>
            );
          })}
        </nav>
        <div style={{padding:"8px",borderTop:`1px solid ${C.border}`}}>
          <button onClick={onSave} disabled={driveStatus==="saving"} style={{
            width:"100%",display:"flex",alignItems:"center",gap:8,
            padding:"9px 12px",borderRadius:10,border:`1px solid ${dc}28`,
            background:"transparent",color:dc,fontSize:12,fontWeight:500,transition:"all .2s",
          }}>
            {driveStatus==="saving"?<Spinner/>:<span style={{fontSize:14}}>💾</span>}
            {dl}
          </button>
        </div>
        <div style={{padding:"12px 14px",borderTop:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:9}}>
          <div style={{width:30,height:30,borderRadius:"50%",background:C.greenBg,border:`1px solid ${C.green}28`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:C.green,fontWeight:700,flexShrink:0,overflow:"hidden"}}>
            {user?.picture?<img src={user.picture} alt="" style={{width:30,height:30}}/>:(user?.name?.[0]||"U")}
          </div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:11,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{user?.name}</div>
            <div style={{fontSize:10,color:C.muted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{user?.email}</div>
          </div>
          <button onClick={onSignOut} title="Sair" style={{background:"none",border:"none",color:C.muted,fontSize:15,padding:2}}>⏏</button>
        </div>
      </aside>
    </>
  );
}

function Topbar({onMenu}){
  return(
    <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 18px",background:C.surface,borderBottom:`1px solid ${C.border}`,position:"sticky",top:0,zIndex:30}}>
      <button onClick={onMenu} style={{background:"none",border:"none",color:C.text,fontSize:20,lineHeight:1}}>☰</button>
      <div style={{display:"flex",alignItems:"center",gap:8,fontWeight:700,fontSize:14}}>
        <span>☀️</span> Bom Dia com Dividendos
      </div>
      <div style={{width:28}}/>
    </header>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 1. DASHBOARD
// ══════════════════════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════════════
// 1. DASHBOARD — filtro de frequência + mapa de calor DY
// ══════════════════════════════════════════════════════════════════════════════
function Dashboard({ carteira, onNav, marketData }) {
  const { agendaMes, guiaAgenda, playAguarda, meusDados, playHistorico, loading, loadingMsg, ultimaAtt, recarregar } = marketData;
  const [filtroFreq, setFiltroFreq] = useState(0); // 0 = todos

  const MESES_LABEL = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  const mesAtual = new Date().getMonth();

  // Detecta frequência real de cada ativo pelo histórico
  function freqReal(ticker) {
    const hist = playHistorico?.[ticker]?.historico || [];
    const dozeM = hist.filter(h => {
      if (!h.dataCom) return false;
      const [,m,y] = h.dataCom.split("/");
      return (new Date() - new Date(y, m-1, 1)) < 365*24*60*60*1000;
    });
    const c = dozeM.length;
    if (c >= 10) return 1;
    if (c >= 5)  return 2;
    if (c >= 3)  return 3;
    if (c >= 2)  return 6;
    if (c >= 1)  return 12;
    return null;
  }

  const freqOpcoes = [
    { val: 0,  label: "Todos" },
    { val: 1,  label: "Mensal" },
    { val: 3,  label: "Trimestral" },
    { val: 6,  label: "Semestral" },
    { val: 12, label: "Anual" },
  ];

  // Carteira filtrada por frequência
  const carteiraFiltrada = filtroFreq === 0
    ? carteira
    : carteira.filter(a => (freqReal(a.ticker) || a.freq) === filtroFreq);

  const totalInvestido = carteiraFiltrada.reduce((s, a) => s + a.preco * a.qtd, 0);

  const divMensal = carteiraFiltrada.reduce((s, a) => {
    const hist = playHistorico?.[a.ticker]?.historico || [];
    if (hist.length > 0) {
      const dozeM = hist.filter(h => {
        if (!h.dataCom) return false;
        const [,m,y] = h.dataCom.split("/");
        return (new Date() - new Date(y, m-1, 1)) < 365*24*60*60*1000;
      });
      return s + (dozeM.reduce((acc, h) => acc + h.valor, 0) / 12) * a.qtd;
    }
    return s + (a.div || 0) * a.qtd;
  }, 0);

  const dyMedio = totalInvestido > 0 ? ((divMensal * 12) / totalInvestido * 100).toFixed(1) : "0.0";

  const tickersCarteira = new Set(carteiraFiltrada.map(a => a.ticker));
  const proximosPgtos = guiaAgenda.filter(p => tickersCarteira.has(p.ticker)).slice(0, 5);
  const pgtosMes = agendaMes.filter(p => tickersCarteira.has(p.ticker));
  const anunciosCarteira = playAguarda.filter(p => tickersCarteira.has(p.ticker));
  const anunciosMostrar = anunciosCarteira.length > 0 ? anunciosCarteira : playAguarda.slice(0, 5);

  const rankingDY = carteiraFiltrada
    .map(a => ({
      ...a,
      dyReal: meusDados[a.ticker]?.dy || a.dy,
      payoutReal: meusDados[a.ticker]?.payout || a.payout,
    }))
    .sort((a, b) => b.dyReal - a.dyReal)
    .slice(0, 5);

  // Mapa de calor: DY% + valor dividendo por mês, ordenado do maior dividendo para menor
  const mapaCalorLinhas = carteiraFiltrada.map(a => {
    const mapa = meusDados[a.ticker]?.mapaCalor || {};
    // Pega o ano mais recente disponível
    const anos = Object.keys(mapa).sort().reverse();
    const dyPorMes = anos.length > 0 ? mapa[anos[0]] : Array(12).fill(0);
    return { ticker: a.ticker, dyPorMes };
  });

  // Ordenar do maior dividendo médio para menor
  mapaCalorLinhas.sort((a,b)=>{
    const avgA = a.dyPorMes.filter(Boolean).reduce((s,v)=>s+v,0)/(a.dyPorMes.filter(Boolean).length||1);
    const avgB = b.dyPorMes.filter(Boolean).reduce((s,v)=>s+v,0)/(b.dyPorMes.filter(Boolean).length||1);
    return avgB - avgA;
  });

  // Intensidade máxima para normalizar cores
  const maxDY = Math.max(...mapaCalorLinhas.flatMap(l => l.dyPorMes.filter(Boolean)), 0.01);

  function dyColor(val) {
    if (!val || val === 0) return "transparent";
    const intensity = Math.min(val / maxDY, 1);
    const alpha = Math.round(intensity * 200).toString(16).padStart(2, "0");
    return `#00C896${alpha}`;
  }

  const kpi = (label, val, sub, color = C.green, onClick) => (
    <div onClick={onClick} style={{
      background: C.card, borderRadius: 14, padding: "18px 20px",
      border: `1px solid ${C.border}`, cursor: onClick ? "pointer" : "default",
    }}>
      <div style={{ fontSize: 11, color: C.sub, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color }}>{val}</div>
      {sub && <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>{sub}</div>}
    </div>
  );

  if (loading) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 300, gap: 16 }}>
      <Spinner size={32} />
      <div style={{ color: C.sub, fontSize: 13 }}>{loadingMsg}</div>
    </div>
  );

  return (
    <div className="page">
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>☀️ Bom Dia</div>
          <div style={{ fontSize: 12, color: C.sub }}>
            {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
            {ultimaAtt && <span style={{ marginLeft: 8, color: C.muted }}>· {ultimaAtt}</span>}
          </div>
        </div>
        <button onClick={recarregar} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, padding: "7px 14px", color: C.sub, fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
          🔄 Atualizar
        </button>
      </div>

      {/* Filtro de frequência */}
      <div style={{ display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
        {freqOpcoes.map(op => {
          const count = op.val === 0 ? carteira.length : carteira.filter(a => (freqReal(a.ticker) || a.freq) === op.val).length;
          const ativo = filtroFreq === op.val;
          return (
            <button key={op.val} onClick={() => setFiltroFreq(op.val)} style={{
              padding: "6px 14px", borderRadius: 8,
              border: `1px solid ${ativo ? C.green : C.border}`,
              background: ativo ? C.greenBg : "transparent",
              color: ativo ? C.green : C.sub, fontSize: 12, fontWeight: ativo ? 700 : 400,
              opacity: count === 0 && op.val !== 0 ? 0.35 : 1,
            }}>
              {op.label} {count > 0 && op.val !== 0 ? `(${count})` : ""}
            </button>
          );
        })}
        {filtroFreq !== 0 && (
          <span style={{ fontSize: 11, color: C.muted, alignSelf: "center", marginLeft: 4 }}>
            {carteiraFiltrada.length} ativo{carteiraFiltrada.length !== 1 ? "s" : ""} filtrado{carteiraFiltrada.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(155px,1fr))", gap: 12, marginBottom: 20 }}>
        {kpi("Total investido", `R$ ${(totalInvestido/1000).toFixed(1)}k`, `${carteiraFiltrada.length} ativos`, C.text, () => onNav("carteira"))}
        {kpi("Dividendos/mês", `R$ ${divMensal.toFixed(0)}`, "estimado", C.green, () => onNav("frequencia"))}
        {kpi("DY médio", `${dyMedio}%`, "últimos 12 meses", C.yellow, () => onNav("radar"))}
        {kpi("Renda anual", `R$ ${(divMensal*12).toFixed(0)}`, "projeção", C.blue, () => onNav("bolaneve"))}
      </div>

      {/* Mapa de calor de DY por mês */}
      <Card style={{ padding: 18, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>🌡️ Mapa de Calor · DY% por mês</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: C.muted }}>
            <span>menor</span>
            {[0.15, 0.4, 0.65, 0.9].map(i => (
              <div key={i} style={{ width: 14, height: 14, borderRadius: 3, background: `#00C896${Math.round(i*200).toString(16).padStart(2,"0")}` }} />
            ))}
            <span>maior</span>
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: "4px 8px", color: C.sub, fontWeight: 600, minWidth: 80 }}>Ativo</th>
                {MESES_LABEL.map((m, i) => (
                  <th key={i} style={{
                    textAlign: "center", padding: "4px 3px", minWidth: 38,
                    color: i === mesAtual ? C.green : C.sub, fontWeight: i === mesAtual ? 700 : 500,
                  }}>{m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mapaCalorLinhas.map((l, ri) => (
                <tr key={l.ticker}>
                  <td style={{ padding: "5px 8px", fontWeight: 700, fontSize: 12 }}>{l.ticker}</td>
                  {l.dyPorMes.map((val, mi) => {
                    const bg = dyColor(val);
                    const isAtual = mi === mesAtual;
                    return (
                      <td key={mi} style={{
                        textAlign: "center", padding: "5px 3px",
                        background: bg,
                        border: isAtual ? `1px solid ${C.green}50` : "1px solid transparent",
                        borderRadius: 4,
                      }}>
                        {val > 0
                          ? <span style={{ color: val > maxDY * 0.6 ? "#fff" : C.text, fontWeight: 600 }}>{val.toFixed(1)}%</span>
                          : <span style={{ color: C.muted }}>—</span>
                        }
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 8, fontSize: 10, color: C.muted }}>Fonte: Meus Dividendos · ano mais recente disponível</div>
      </Card>

      {/* Grid: próximos pagamentos + ranking DY */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <Card style={{ padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>📅 Próximos pagamentos</div>
            <LiveDot />
          </div>
          {proximosPgtos.length === 0 && pgtosMes.length === 0 ? (
            <div style={{ color: C.muted, fontSize: 12, textAlign: "center", padding: 20 }}>Nenhum pagamento próximo</div>
          ) : (
            (proximosPgtos.length > 0 ? proximosPgtos : pgtosMes).map((p, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: i < 4 ? `1px solid ${C.border}` : "none" }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{p.ticker}</span>
                  <span style={{ fontSize: 11, color: C.muted, marginLeft: 6 }}>{p.tipo || "DIV"}</span>
                  <div style={{ fontSize: 11, color: C.sub }}>pgto {p.pagamento || "—"}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: C.green, fontWeight: 700, fontSize: 13 }}>R$ {typeof p.valor === "number" ? p.valor.toFixed(4) : p.valor}</div>
                  {p.dy && <div style={{ fontSize: 10, color: C.muted }}>{p.dy}</div>}
                </div>
              </div>
            ))
          )}
        </Card>

        <Card style={{ padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>🏆 Maiores DY</div>
          {rankingDY.map((a, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: i < 4 ? `1px solid ${C.border}` : "none" }}>
              <span style={{ fontSize: 11, color: C.muted, width: 16, textAlign: "right" }}>#{i+1}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{a.ticker}</div>
                <div style={{ fontSize: 11, color: C.sub }}>payout {a.payoutReal ? `${a.payoutReal}%` : "—"}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ color: C.yellow, fontWeight: 700, fontSize: 13 }}>{a.dyReal?.toFixed(1)}%</div>
                <div style={{ fontSize: 11, color: C.muted }}>R$ {a.preco?.toFixed(2)}</div>
              </div>
            </div>
          ))}
        </Card>
      </div>

      {/* Anúncios + Agenda do mês */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card style={{ padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>📢 Últimos anúncios</div>
            {anunciosCarteira.length > 0 && <span style={{ fontSize: 10, background: C.greenBg, color: C.green, padding: "2px 6px", borderRadius: 4 }}>da carteira</span>}
          </div>
          {anunciosMostrar.length === 0 ? (
            <div style={{ color: C.muted, fontSize: 12, textAlign: "center", padding: 20 }}>Nenhum anúncio recente</div>
          ) : (
            anunciosMostrar.slice(0, 5).map((p, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderBottom: i < 4 ? `1px solid ${C.border}` : "none" }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{p.ticker}</span>
                  <span style={{ fontSize: 11, color: p.tipo === "JCP" ? C.yellow : C.green, marginLeft: 6, background: p.tipo === "JCP" ? C.yellowBg : C.greenBg, padding: "1px 5px", borderRadius: 4 }}>{p.tipo}</span>
                </div>
                <div style={{ color: C.green, fontWeight: 700, fontSize: 13 }}>{p.valor}</div>
              </div>
            ))
          )}
          <div style={{ marginTop: 10, fontSize: 10, color: C.muted }}>Fonte: PlayInvest</div>
        </Card>

        <Card style={{ padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>
            🗓️ {new Date().toLocaleString("pt-BR", { month: "long" })} · pagamentos
          </div>
          {pgtosMes.length === 0 ? (
            <div style={{ color: C.muted, fontSize: 12, textAlign: "center", padding: 20 }}>Nenhum pagamento este mês</div>
          ) : (
            pgtosMes.slice(0, 5).map((p, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderBottom: i < pgtosMes.length - 1 ? `1px solid ${C.border}` : "none" }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{p.ticker}</span>
                  <span style={{ fontSize: 11, color: C.muted, marginLeft: 6 }}>{p.tipo}</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: C.green, fontWeight: 700, fontSize: 13 }}>R$ {p.valor?.toFixed(4)}</div>
                  <div style={{ fontSize: 10, color: C.muted }}>{p.rendimento}</div>
                </div>
              </div>
            ))
          )}
          <div style={{ marginTop: 10, fontSize: 10, color: C.muted }}>Fonte: PlayInvest</div>
        </Card>
      </div>
    </div>
  );
}


// ══════════════════════════════════════════════════════════════════════════════
// RADAR ANUAL — dados reais do Guia do Investidor + PlayInvest
// ══════════════════════════════════════════════════════════════════════════════
function Radar({ carteira, marketData }) {
  const { guiaRadar, playHistorico, meusDados, loading } = marketData;
  const [busca, setBusca] = useState("");
  const MESES_LABEL = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  const mesAtual = new Date().getMonth();

  // Monta tabela combinando guia + playinvest + carteira
  const linhas = carteira
    .filter(a => !busca || a.ticker.includes(busca.toUpperCase()) || a.nome?.toLowerCase().includes(busca.toLowerCase()))
    .map(a => {
      const ticker = a.ticker;
      const dyReal = meusDados[ticker]?.dy || a.dy;
      const payoutReal = meusDados[ticker]?.payout || a.payout;

      // Tenta radar do Guia, senão usa histórico PlayInvest
      let meses = guiaRadar[ticker] || null;
      if (!meses && playHistorico[ticker]?.historico?.length > 0) {
        // Calcula média por mês dos últimos 3 anos
        const hist = playHistorico[ticker].historico;
        const porMes = Array(12).fill(null).map(() => []);
        hist.forEach(h => {
          const [, m, y] = h.dataCom.split("/");
          const ano = parseInt(y);
          const anoAtual = new Date().getFullYear();
          if (anoAtual - ano <= 3 && ano < anoAtual) {
            porMes[parseInt(m) - 1].push(h.valor);
          }
        });
        meses = porMes.map(vals => vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null);
      }
      if (!meses) {
        // Fallback: dados estáticos
        meses = Array(12).fill(null);
      }

      return { ticker, nome: a.nome, dy: dyReal, payout: payoutReal, meses };
    });

  if (loading) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 300, gap: 16 }}>
      <Spinner size={32} />
      <div style={{ color: C.sub, fontSize: 13 }}>Carregando radar histórico...</div>
    </div>
  );

  return (
    <div className="page">
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>📊 Radar de Dividendos</div>
        <div style={{ fontSize: 12, color: C.sub }}>Média histórica dos últimos 3 anos por mês · Guia do Investidor + PlayInvest</div>
      </div>

      <input
        value={busca} onChange={e => setBusca(e.target.value)}
        placeholder="🔍 Filtrar por ticker ou nome..."
        style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: `1px solid ${C.border}`, background: C.surface, color: C.text, fontSize: 13, marginBottom: 16 }}
      />

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${C.border}` }}>
              <th style={{ textAlign: "left", padding: "8px 10px", color: C.sub, fontWeight: 600, minWidth: 90 }}>Ativo</th>
              <th style={{ textAlign: "center", padding: "8px 6px", color: C.sub, fontWeight: 600, minWidth: 54 }}>DY%</th>
              <th style={{ textAlign: "center", padding: "8px 6px", color: C.sub, fontWeight: 600, minWidth: 54 }}>Payout%</th>
              {MESES_LABEL.map((m, i) => (
                <th key={i} style={{
                  textAlign: "center", padding: "8px 4px", minWidth: 48,
                  color: i === mesAtual ? C.green : C.sub, fontWeight: i === mesAtual ? 700 : 600,
                  background: i === mesAtual ? C.greenBg : "transparent",
                  borderRadius: i === mesAtual ? 6 : 0,
                }}>{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((l, ri) => (
              <tr key={l.ticker} style={{ borderBottom: `1px solid ${C.border}22`, background: ri % 2 === 0 ? "transparent" : "#ffffff04" }}>
                <td style={{ padding: "9px 10px" }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{l.ticker}</div>
                  <div style={{ fontSize: 10, color: C.muted }}>{l.nome}</div>
                </td>
                <td style={{ textAlign: "center", padding: "9px 6px", color: C.yellow, fontWeight: 600 }}>
                  {l.dy ? `${l.dy.toFixed(1)}%` : "—"}
                </td>
                <td style={{ textAlign: "center", padding: "9px 6px", color: C.sub }}>
                  {l.payout ? `${l.payout}%` : "—"}
                </td>
                {l.meses.map((val, mi) => {
                  const isAtual = mi === mesAtual;
                  const hasVal = val !== null && val > 0;
                  return (
                    <td key={mi} style={{
                      textAlign: "center", padding: "9px 4px",
                      background: isAtual ? C.greenBg : hasVal ? "#00C89608" : "transparent",
                      border: isAtual ? `1px solid ${C.green}30` : "none",
                    }}>
                      {hasVal ? (
                        <span style={{ color: isAtual ? C.green : C.text, fontWeight: isAtual ? 700 : 400 }}>
                          {val.toFixed(2)}
                        </span>
                      ) : (
                        <span style={{ color: C.muted }}>—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 12, fontSize: 10, color: C.muted }}>
        Valores em R$/ação · média histórica 3 anos · Fonte: Guia do Investidor + PlayInvest
      </div>
    </div>
  );
}


// ══════════════════════════════════════════════════════════════════════════════
// FREQUÊNCIA — dados reais do PlayInvest
// ══════════════════════════════════════════════════════════════════════════════
function Frequencia({ carteira, marketData }) {
  const { playHistorico, meusDados, loading } = marketData;
  const [tab, setTab] = useState(1);
  const [expandido, setExpandido] = useState(null);

  const freqMap = { 1: "Mensal", 2: "Bimestral", 3: "Trimestral", 6: "Semestral", 12: "Anual" };

  // Calcula frequência real a partir do histórico PlayInvest
  function calcularFrequencia(ticker) {
    const hist = playHistorico[ticker]?.historico || [];
    if (hist.length < 3) return null;
    // Conta pagamentos nos últimos 12 meses
    const dozeM = hist.filter(h => {
      if (!h.dataCom) return false;
      const [d, m, y] = h.dataCom.split("/");
      const data = new Date(y, m - 1, d);
      return (new Date() - data) < 365 * 24 * 60 * 60 * 1000;
    });
    const count = dozeM.length;
    if (count >= 10) return 1;
    if (count >= 5) return 2;
    if (count >= 3) return 3;
    if (count >= 2) return 6;
    return 12;
  }

  // Agrupa por frequência real
  const grupos = {};
  carteira.forEach(a => {
    const freqReal = calcularFrequencia(a.ticker) || a.freq || 3;
    if (!grupos[freqReal]) grupos[freqReal] = [];
    const hist = playHistorico[a.ticker]?.historico || [];
    const dozeM = hist.filter(h => {
      if (!h.dataCom) return false;
      const [d, m, y] = h.dataCom.split("/");
      const data = new Date(y, m - 1, d);
      return (new Date() - data) < 365 * 24 * 60 * 60 * 1000;
    });
    const totalAno = dozeM.reduce((s, h) => s + h.valor, 0);
    const dyReal = meusDados[a.ticker]?.dy || a.dy;
    const payoutReal = meusDados[a.ticker]?.payout || a.payout;
    const ultimo = hist[0];
    grupos[freqReal].push({
      ...a,
      freqReal,
      dyReal,
      payoutReal,
      totalAno: totalAno || null,
      ultimoPgto: ultimo,
      hist: hist.slice(0, 8),
    });
  });

  const tabs = [1, 2, 3, 6, 12].filter(f => grupos[f]);
  const ativos = grupos[tab] || [];

  if (loading) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 300, gap: 16 }}>
      <Spinner size={32} />
      <div style={{ color: C.sub, fontSize: 13 }}>Carregando histórico de dividendos...</div>
    </div>
  );

  return (
    <div className="page">
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>📆 Frequência de Dividendos</div>
        <div style={{ fontSize: 12, color: C.sub }}>Frequência calculada a partir do histórico real · Fonte: PlayInvest</div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
        {[1, 2, 3, 6, 12].map(f => {
          const count = (grupos[f] || []).length;
          return (
            <button key={f} onClick={() => { setTab(f); setExpandido(null); }} style={{
              padding: "7px 16px", borderRadius: 8, border: `1px solid ${tab === f ? C.green : C.border}`,
              background: tab === f ? C.greenBg : "transparent",
              color: tab === f ? C.green : C.sub, fontSize: 12, fontWeight: 600,
              opacity: count === 0 ? 0.3 : 1,
            }}>
              {freqMap[f]} {count > 0 && `(${count})`}
            </button>
          );
        })}
      </div>

      {/* Lista */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {ativos.length === 0 ? (
          <div style={{ color: C.muted, fontSize: 13, textAlign: "center", padding: 40 }}>
            Nenhum ativo nesta frequência
          </div>
        ) : ativos.map(a => {
          const open = expandido === a.ticker;
          return (
            <Card key={a.ticker} style={{ padding: 0, overflow: "hidden" }}>
              {/* Linha principal */}
              <div
                onClick={() => setExpandido(open ? null : a.ticker)}
                style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", cursor: "pointer" }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{a.ticker}</span>
                    <span style={{ fontSize: 11, color: C.muted }}>{a.nome}</span>
                  </div>
                  {a.ultimoPgto && (
                    <div style={{ fontSize: 11, color: C.sub, marginTop: 2 }}>
                      Último: R$ {a.ultimoPgto.valor?.toFixed(4)} · {a.ultimoPgto.dataCom}
                    </div>
                  )}
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ color: C.yellow, fontWeight: 700, fontSize: 13 }}>{a.dyReal?.toFixed(1)}% DY</div>
                  <div style={{ fontSize: 11, color: C.sub }}>payout {a.payoutReal ? `${a.payoutReal}%` : "—"}</div>
                </div>
                {a.totalAno && (
                  <div style={{ textAlign: "right", flexShrink: 0, minWidth: 70 }}>
                    <div style={{ color: C.green, fontWeight: 700, fontSize: 13 }}>R$ {a.totalAno.toFixed(2)}</div>
                    <div style={{ fontSize: 10, color: C.muted }}>último ano</div>
                  </div>
                )}
                <span style={{ color: C.muted, fontSize: 12, flexShrink: 0 }}>{open ? "▲" : "▼"}</span>
              </div>

              {/* Drill-down */}
              {open && (
                <div style={{ borderTop: `1px solid ${C.border}`, padding: "14px 16px", background: C.surface }}>
                  <div style={{ fontSize: 12, color: C.sub, marginBottom: 10, fontWeight: 600 }}>Histórico de pagamentos (PlayInvest)</div>
                  {a.hist.length === 0 ? (
                    <div style={{ color: C.muted, fontSize: 12 }}>Nenhum histórico disponível</div>
                  ) : (
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead>
                        <tr>
                          {["Data-com", "Valor", "Pagamento", "Tipo"].map(h => (
                            <th key={h} style={{ textAlign: "left", padding: "5px 8px", color: C.muted, fontWeight: 600, borderBottom: `1px solid ${C.border}` }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {a.hist.map((h, i) => (
                          <tr key={i} style={{ borderBottom: `1px solid ${C.border}22` }}>
                            <td style={{ padding: "7px 8px", color: C.sub }}>{h.dataCom}</td>
                            <td style={{ padding: "7px 8px", color: C.green, fontWeight: 600 }}>R$ {h.valor?.toFixed(4)}</td>
                            <td style={{ padding: "7px 8px", color: C.sub }}>{h.pagamento}</td>
                            <td style={{ padding: "7px 8px" }}>
                              <span style={{ fontSize: 10, background: h.tipo === "JCP" ? C.yellowBg : C.greenBg, color: h.tipo === "JCP" ? C.yellow : C.green, padding: "2px 6px", borderRadius: 4 }}>{h.tipo}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Gestores({carteira}){
  const [aba,setAba]        = useState("carteira");
  const [tipo,setTipo]      = useState("todos");
  const [busca,setBusca]    = useState("");
  const [res,setRes]        = useState(null);
  const [loading,setLoading]= useState(false);
  const [detalhe,setDetalhe]= useState(null);

  const ehFII = a => a.setor==="FII" || (a.ticker && /11$|12$|13$/.test(a.ticker));

  const vendasHoje = Object.entries(GESTORES_DB)
    .filter(([,g])=>g.hoje?.some(m=>m.acao==="Venda"))
    .map(([ticker,g])=>({ticker,g}));

  const buscar=()=>{
    const t=busca.toUpperCase().trim();if(!t)return;
    setLoading(true);
    setTimeout(()=>{
      setRes(GESTORES_DB[t]||{nome:t,trend:"neutro",saldo:"Sem dados",msg:"Nenhuma movimentação encontrada nos últimos 30 dias.",hoje:[],historico:[],semDados:true});
      setLoading(false);
    },800);
  };

  const carteiraFiltrada = carteira.filter(a => {
    if(tipo==="acoes") return !ehFII(a);
    if(tipo==="fiis")  return  ehFII(a);
    return true;
  });

  const porSegmento = {};
  carteiraFiltrada.forEach(a => {
    const seg = a.setor || "Outros";
    if(!porSegmento[seg]) porSegmento[seg]=[];
    porSegmento[seg].push(a);
  });

  const GestorCard=({ticker,g,onClick})=>(
    <div onClick={onClick} style={{
      background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:"14px 16px",
      cursor:"pointer",
    }}>
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
        <span style={{fontSize:18,color:trendColor(g.trend)}}>{trendIcon(g.trend)}</span>
        <span style={{fontWeight:700,fontSize:14}}>{ticker}</span>
        <Pill color={trendColor(g.trend)}>{trendLabel(g.trend)}</Pill>
        {g.hoje?.length>0&&<Pill color={C.yellow}>Hoje</Pill>}
      </div>
      <div style={{fontSize:11,color:C.sub,marginBottom:8,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{g.msg}</div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span style={{fontSize:12,fontWeight:700,color:trendColor(g.trend)}}>{g.saldo}</span>
        <span style={{fontSize:10,color:C.muted}}>{g.historico[0]?.data||"—"}</span>
      </div>
    </div>
  );

  if(detalhe){
    const ticker=detalhe;
    const g=aba==="busca"&&res?res:GESTORES_DB[ticker];
    if(!g)return null;
    const totalCompras=g.historico.filter(m=>m.acao==="Compra").reduce((s,m)=>s+m.vol,0);
    const totalVendas =g.historico.filter(m=>m.acao==="Venda").reduce((s,m)=>s+m.vol,0);
    return(
      <div className="page">
        <BackBtn onClick={()=>setDetalhe(null)}/>
        <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:24}}>
          <div style={{width:58,height:58,borderRadius:14,background:trendBg(g.trend),border:`1px solid ${trendColor(g.trend)}30`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,color:trendColor(g.trend),fontWeight:800,flexShrink:0}}>{trendIcon(g.trend)}</div>
          <div>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:5}}>
              <h2 style={{fontSize:22,fontWeight:700}}>{ticker}</h2>
              <Pill color={trendColor(g.trend)}>{trendLabel(g.trend)}</Pill>
            </div>
            <div style={{fontSize:13,color:C.sub}}>{g.nome}</div>
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:14}}>
          <Card style={{padding:14}}><Lbl>Saldo do período</Lbl><Val size={18} color={trendColor(g.trend)}>{g.saldo}</Val></Card>
          <Card style={{padding:14,background:C.greenBg,border:`1px solid ${C.green}22`}}><Lbl>Total comprado</Lbl><Val size={18} color={C.green}>+{totalCompras.toLocaleString("pt-BR")}</Val></Card>
          <Card style={{padding:14,background:C.redBg,border:`1px solid ${C.red}22`}}><Lbl>Total vendido</Lbl><Val size={18} color={C.red}>-{totalVendas.toLocaleString("pt-BR")}</Val></Card>
        </div>
        {g.hoje?.length>0&&(
          <Card style={{marginBottom:14,padding:18,background:"#F5C84208",border:`1px solid ${C.yellow}33`}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14}}>
              <Lbl style={{marginBottom:0}}>Movimentações de hoje</Lbl><LiveDot color={C.yellow}/>
            </div>
            {g.hoje.map((m,i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:i<g.hoje.length-1?`1px solid ${C.border}`:"none"}}>
                <div>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:3}}>
                    <span style={{fontWeight:700,color:m.acao==="Compra"?C.green:C.red}}>{m.acao}</span>
                    <span style={{fontSize:13}}>{m.gestor}</span>
                  </div>
                  <div style={{fontSize:11,color:C.muted}}>Hoje às {m.hora}</div>
                </div>
                <Val size={16} color={m.acao==="Compra"?C.green:C.red}>{m.acao==="Compra"?"+":"-"}{m.vol.toLocaleString("pt-BR")}</Val>
              </div>
            ))}
          </Card>
        )}
        <Card style={{padding:18}}>
          <Lbl style={{marginBottom:14}}>Histórico do mês</Lbl>
          {g.historico.length===0
            ?<div style={{fontSize:13,color:C.muted,textAlign:"center",padding:"16px 0"}}>Nenhuma transação no período.</div>
            :g.historico.map((m,i)=>(
              <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 0",borderBottom:i<g.historico.length-1?`1px solid ${C.border}`:"none"}}>
                <div>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:3}}>
                    <span style={{fontWeight:700,color:m.acao==="Compra"?C.green:C.red}}>{m.acao}</span>
                    <span style={{fontSize:13}}>{m.gestor}</span>
                  </div>
                  <div style={{fontSize:11,color:C.muted}}>{m.data}</div>
                </div>
                <Val size={16} color={m.acao==="Compra"?C.green:C.red}>{m.acao==="Compra"?"+":"-"}{m.vol.toLocaleString("pt-BR")}</Val>
              </div>
            ))
          }
        </Card>
      </div>
    );
  }

  return(
    <div className="page">
      <SectionTitle title="Gestores" sub="Monitore o que controladores e gestores estão comprando ou vendendo na B3"/>

      {vendasHoje.length>0&&(
        <div style={{marginBottom:18,padding:"14px 18px",background:C.redBg,border:`1px solid ${C.red}44`,borderRadius:12,animation:"flashRed 3s ease infinite"}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
            <span style={{fontWeight:700,color:C.red,fontSize:14}}>Vendas registradas hoje</span>
            <LiveDot color={C.red}/>
          </div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {vendasHoje.map(({ticker,g})=>
              g.hoje.filter(m=>m.acao==="Venda").map((m,i)=>(
                <div key={`${ticker}-${i}`} style={{background:C.redBg,border:`1px solid ${C.red}33`,borderRadius:8,padding:"6px 12px"}}>
                  <span style={{fontWeight:700,color:C.red}}>{ticker}</span>
                  <span style={{fontSize:12,color:C.sub,marginLeft:8}}>{m.gestor} · {m.vol.toLocaleString("pt-BR")} unid. · {m.hora}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <TabBar tabs={[{id:"carteira",label:"Minha Carteira"},{id:"busca",label:"Buscar Ticker"}]} active={aba} onChange={a=>{setAba(a);setRes(null);}}/>

      {aba==="carteira"&&(
        <div style={{display:"flex",gap:6,marginBottom:20}}>
          {[{id:"todos",label:"Todos"},{id:"acoes",label:"Acoes"},{id:"fiis",label:"FIIs"}].map(t=>(
            <button key={t.id} onClick={()=>setTipo(t.id)} style={{
              padding:"6px 16px",borderRadius:8,border:`1px solid ${tipo===t.id?C.blue:C.border}`,
              background:tipo===t.id?C.blueBg:"transparent",color:tipo===t.id?C.blue:C.sub,fontSize:12,fontWeight:tipo===t.id?700:400,
            }}>{t.label}</button>
          ))}
        </div>
      )}

      {aba==="carteira"&&(
        <div>
          {Object.entries(porSegmento).map(([seg,ativos])=>(
            <div key={seg} style={{marginBottom:28}}>
              <div style={{fontSize:11,fontWeight:700,color:C.muted,textTransform:"uppercase",letterSpacing:"1px",marginBottom:12,paddingBottom:6,borderBottom:`1px solid ${C.border}`}}>
                {seg} · {ativos.length} ativo{ativos.length>1?"s":""}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:10}}>
                {ativos.map((a,i)=>{
                  const g=GESTORES_DB[a.ticker];
                  if(!g) return(
                    <div key={i} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 16px",opacity:.45}}>
                      <div style={{fontWeight:700,fontSize:14,marginBottom:4}}>{a.ticker}</div>
                      <div style={{fontSize:11,color:C.muted}}>Sem dados de movimentacao</div>
                    </div>
                  );
                  return <GestorCard key={i} ticker={a.ticker} g={g} onClick={()=>setDetalhe(a.ticker)}/>;
                })}
              </div>
            </div>
          ))}
          {carteiraFiltrada.length===0&&(
            <div style={{textAlign:"center",padding:60,color:C.muted}}>
              <div style={{fontSize:32,marginBottom:12}}>📭</div>
              <div>Nenhum ativo na carteira. Adicione na aba Carteira.</div>
            </div>
          )}
        </div>
      )}

      {aba==="busca"&&(
        <div>
          <div style={{display:"flex",gap:8,marginBottom:10}}>
            <input value={busca} onChange={e=>setBusca(e.target.value.toUpperCase())} onKeyDown={e=>e.key==="Enter"&&buscar()}
              placeholder="Digite o ticker... ex: PETR4, VALE3, MXRF11"
              style={{flex:1,padding:"12px 16px",borderRadius:10,border:`1px solid ${C.border}`,background:C.card,color:C.text,fontSize:15,fontWeight:600}}/>
            <button onClick={buscar} disabled={loading} style={{padding:"12px 22px",borderRadius:10,border:"none",background:C.green,color:C.bg,fontWeight:700,fontSize:14,display:"flex",alignItems:"center",gap:8}}>
              {loading?<Spinner/>:"Buscar"}
            </button>
          </div>
          {res&&(
            <div className="page">
              {res.semDados
                ?<EmptyState icon="🔍" msg={`Nenhuma movimentacao encontrada para ${busca} nos ultimos 30 dias.`}/>
                :<GestorCard ticker={busca} g={res} onClick={()=>setDetalhe(busca)}/>
              }
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 3. FREQUÊNCIA

// ══════════════════════════════════════════════════════════════════════════════
function Carteira({carteira,setCarteira}){
  const [editIdx,setEditIdx]=useState(null);
  const [form,setForm]=useState({});
  const [filtro,setFiltro]=useState("todos");
  const [tipo,setTipo]=useState("acoes");

  const ehFII = a => a.setor==="FII" || (a.ticker && /11$|12$|13$/.test(a.ticker));
  const acoes = carteira.filter(a => !ehFII(a));
  const fiis  = carteira.filter(a =>  ehFII(a));
  const listaBase = tipo==="acoes" ? acoes : fiis;
  const setores=[...new Set(listaBase.map(a=>a.setor))];
  const lista=filtro==="todos"?listaBase:listaBase.filter(a=>a.setor===filtro);

  const startEdit=i=>{
    const real=carteira.findIndex(a=>a===lista[i]);
    setEditIdx(real);setForm({...lista[i]});
  };
  const saveEdit=()=>{
    const u=[...carteira];
    u[editIdx]={...form,qtd:+form.qtd,preco:+form.preco,precoMedio:+form.precoMedio,dy:+form.dy,div:+form.div,freq:+form.freq,payout:+form.payout};
    setCarteira(u);setEditIdx(null);
  };
  const remove=i=>{
    const real=carteira.findIndex(a=>a===lista[i]);
    setCarteira(carteira.filter((_,j)=>j!==real));
  };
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
          <h2 style={{fontSize:22,fontWeight:700,marginBottom:5}}>Carteira</h2>
          <p style={{fontSize:13,color:C.sub}}>Adicione seus ativos com ticker, quantidade e preco medio de compra</p>
        </div>
        <button onClick={addNew} style={{padding:"10px 20px",borderRadius:10,border:"none",background:C.green,color:C.bg,fontWeight:700,fontSize:13}}>+ Adicionar ativo</button>
      </div>

      <div style={{display:"flex",gap:6,marginBottom:16}}>
        {[{id:"acoes",label:`Acoes (${acoes.length})`},{id:"fiis",label:`FIIs (${fiis.length})`}].map(t=>(
          <button key={t.id} onClick={()=>{setTipo(t.id);setFiltro("todos");}} style={{
            padding:"8px 20px",borderRadius:8,border:`1px solid ${tipo===t.id?C.blue:C.border}`,
            background:tipo===t.id?C.blueBg:"transparent",color:tipo===t.id?C.blue:C.sub,fontSize:13,fontWeight:tipo===t.id?700:400,
          }}>{t.label}</button>
        ))}
      </div>

      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:16}}>
        <Card style={{flex:1,minWidth:140,padding:14}}><Lbl>Total investido</Lbl><Val size={19}>R$ {fmtN(totalInv)}</Val></Card>
        <Card style={{flex:1,minWidth:140,padding:14}}><Lbl>Dividendos/mes</Lbl><Val size={19} color={C.green}>R$ {fmt(divTotal)}</Val></Card>
        <Card style={{flex:1,minWidth:140,padding:14}}><Lbl>Ativos</Lbl><Val size={19}>{lista.length}</Val></Card>
      </div>

      {editIdx!==null&&(
        <Card style={{marginBottom:16,border:`1px solid ${C.green}35`,padding:18}}>
          <div style={{fontSize:13,fontWeight:600,color:C.green,marginBottom:14}}>{form.ticker?"Editando "+form.ticker:"Novo ativo"}</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:8,marginBottom:14}}>
            {inp("ticker","Ticker (ex: ITUB4)")}{inp("nome","Nome da empresa")}
            {inp("qtd","Quantidade","number")}
            {inp("precoMedio","Preco medio pago (R$)","number")}
            {inp("dy","DY % atual","number")}
            {inp("div","Dividendo/cota (R$)","number")}
            {inp("payout","Payout %","number")}
            {inp("setor","Setor")}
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

      <div style={{display:"flex",gap:4,flexWrap:"wrap",marginBottom:14}}>
        {["todos",...setores].map(s=>(
          <button key={s} onClick={()=>setFiltro(s)} style={{padding:"5px 12px",borderRadius:8,border:`1px solid ${filtro===s?C.green:C.border}`,background:filtro===s?C.greenBg:"transparent",color:filtro===s?C.green:C.sub,fontSize:12,fontWeight:filtro===s?600:400}}>
            {s==="todos"?"Todos":s}
          </button>
        ))}
      </div>

      {lista.length===0?(
        <div style={{textAlign:"center",padding:60,color:C.muted}}>
          <div style={{fontSize:32,marginBottom:12}}>{tipo==="fiis"?"🏢":"📈"}</div>
          <div style={{fontSize:15,marginBottom:6}}>Nenhum {tipo==="fiis"?"FII":"acao"} cadastrado</div>
          <div style={{fontSize:12}}>Clique em "+ Adicionar ativo" para comecar</div>
        </div>
      ):(
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse",minWidth:680}}>
            <thead>
              <tr style={{borderBottom:`1px solid ${C.border}`}}>
                {["Ticker","Preco medio","DY","Payout","Div./cota","Frequencia","Posicao total",""].map(h=>(
                  <th key={h} style={{padding:"10px 12px",textAlign:"left",fontSize:10,color:C.muted,fontWeight:600,textTransform:"uppercase",letterSpacing:".5px",whiteSpace:"nowrap"}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lista.map((a,i)=>(
                <tr key={i} style={{borderBottom:`1px solid ${C.border}`}}>
                  <td style={{padding:"13px 12px"}}>
                    <div style={{fontWeight:700,fontSize:14}}>{a.ticker||"—"}</div>
                    <div style={{fontSize:11,color:C.muted,marginTop:2}}>{a.nome}</div>
                    <div style={{fontSize:10,color:C.muted,marginTop:1}}>{a.qtd} {tipo==="fiis"?"cotas":"acoes"}</div>
                  </td>
                  <td style={{padding:"13px 12px",fontSize:13,color:C.sub}}>R$ {fmt(a.precoMedio||a.preco||0)}</td>
                  <td style={{padding:"13px 12px"}}><span style={{fontWeight:700,fontSize:13,color:a.dy>=10?C.green:a.dy>=6?C.yellow:C.sub}}>{a.dy||"—"}%</span></td>
                  <td style={{padding:"13px 12px"}}><span style={{fontWeight:600,fontSize:13,color:a.payout>=80?C.green:a.payout>=50?C.yellow:C.sub}}>{a.payout||"—"}%</span></td>
                  <td style={{padding:"13px 12px",fontWeight:700,fontSize:13,color:C.green}}>R$ {fmt(a.div||0)}</td>
                  <td style={{padding:"13px 12px"}}><Pill color={freqColor(a.freq)}>{freqLabel(a.freq)}</Pill></td>
                  <td style={{padding:"13px 12px",fontSize:13,color:C.sub}}>R$ {fmtN(a.qtd*(a.precoMedio||a.preco||0))}</td>
                  <td style={{padding:"13px 12px",whiteSpace:"nowrap"}}>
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
// 5. BOLA DE NEVE─────────────────────────────────────────
const CONFIG_DEFAULT = {
  GOOGLE_CLIENT_ID: "SEU_CLIENT_ID.apps.googleusercontent.com",
  ALLOWED_EMAIL: "seu@email.com",
  DRIVE_FILE_NAME: "bom-dia-dividendos-backup.json",
};
const DEMO_MODE = true;
const DEMO_USER = { name: "Investidor", email: "seu@email.com", picture: null };

// ─── TOKENS ───────────────────────────────────────────────────────────────────
const C = {
  bg:"#0D0F14", surface:"#13161E", card:"#191D28", border:"#252A3A", hover:"#1E2335",
  green:"#00C896", greenBg:"#00C89612", red:"#F0506E", redBg:"#F0506E12",
  yellow:"#F5C842", yellowBg:"#F5C84212", blue:"#4D9EFF", blueBg:"#4D9EFF12",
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
  .page { animation:fadeUp .28s ease both; }
  button { font-family:inherit; cursor:pointer; }
  input,select,textarea { font-family:inherit; }
  input:focus,select:focus,textarea:focus { outline:1.5px solid ${C.green}!important; }
`;

// ─── DADOS ────────────────────────────────────────────────────────────────────
const MES_ATUAL = new Date().getMonth(); // 0=Jan

const CARTEIRA_INICIAL = []; // Carteira vazia — adicione seus ativos na aba Carteira

// Calendário anual de dividendos (meses com pagamento = valor, sem pagamento = null)
const RADAR_ANUAL = [
  {ticker:"PETR4", nome:"Petrobras",      payout:60, dy:13.2, meses:[null,null,null,0.78,0.78,0.78,0.78,0.78,null,null,0.78,0.78]},
  {ticker:"ITUB4", nome:"Itaú Unibanco",  payout:72, dy:6.8,  meses:[0.44,0.44,0.44,0.44,0.44,0.44,0.47,0.47,0.47,0.47,0.47,0.47]},
  {ticker:"BBAS3", nome:"Banco do Brasil",payout:40, dy:9.1,  meses:[0.62,null,null,0.62,null,0.62,null,null,0.66,null,null,0.66]},
  {ticker:"BBDC4", nome:"Banco Bradesco", payout:68, dy:8.4,  meses:[0.38,0.38,0.38,0.38,0.38,0.38,0.38,0.38,0.38,0.38,0.38,0.38]},
  {ticker:"VALE3", nome:"Vale",           payout:55, dy:7.6,  meses:[null,null,null,1.20,null,null,null,1.20,1.20,1.20,null,1.20]},
  {ticker:"VIVT3", nome:"Vivo",           payout:88, dy:7.4,  meses:[1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00,1.00]},
  {ticker:"TAEE11",nome:"Taesa",          payout:95, dy:10.2, meses:[0.29,null,null,0.29,null,null,0.31,null,null,0.31,null,null]},
  {ticker:"EGIE3", nome:"Engie Brasil",   payout:78, dy:9.8,  meses:[null,1.15,null,1.15,null,null,null,1.18,null,null,null,1.20]},
  {ticker:"TRPL4", nome:"CTEEP",          payout:85, dy:11.3, meses:[0.64,null,null,0.64,null,null,0.68,null,null,0.68,null,null]},
  {ticker:"MXRF11",nome:"Maxi Renda FII", payout:95, dy:12.1, meses:[0.10,0.10,0.10,0.10,0.10,0.10,0.10,0.10,0.10,0.10,0.10,0.10]},
  {ticker:"HGLG11",nome:"CSHG Logística", payout:92, dy:8.6,  meses:[1.38,1.38,1.38,1.40,1.40,1.40,1.40,1.40,1.40,1.40,1.40,1.40]},
  {ticker:"XPML11",nome:"XP Malls",       payout:90, dy:9.2,  meses:[0.80,0.80,0.80,0.83,0.83,0.83,0.83,0.83,0.83,0.83,0.83,0.83]},
  {ticker:"SAPR11",nome:"Sanepar",        payout:55, dy:8.1,  meses:[0.42,null,null,0.42,null,null,0.45,null,null,0.45,null,null]},
  {ticker:"CPLE6", nome:"Copel",          payout:65, dy:8.9,  meses:[null,0.22,null,0.22,null,0.24,null,0.24,null,0.25,null,null]},
  {ticker:"TIMS3", nome:"TIM",            payout:70, dy:7.2,  meses:[null,null,0.29,null,null,0.29,null,null,0.29,null,null,0.29]},
];

const MESES = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

const GESTORES_DB = {
  MXRF11:{nome:"Maxi Renda FII", trend:"compra",saldo:"+12.500 cotas", msg:"Gestores comprando forte há 2 meses.",
    hoje:[{acao:"Compra",vol:3000,gestor:"Votorantim Asset",hora:"09:32"}],
    historico:[{data:"12/08",acao:"Compra",vol:7500,gestor:"Votorantim Asset"},{data:"05/08",acao:"Compra",vol:5000,gestor:"Votorantim Asset"}]},
  HGLG11:{nome:"CSHG Logística", trend:"venda", saldo:"−3.200 cotas",  msg:"Redução de posição pela gestora.",
    hoje:[{acao:"Venda",vol:1200,gestor:"Credit Suisse HG",hora:"10:15"}],
    historico:[{data:"10/08",acao:"Venda",vol:3200,gestor:"Credit Suisse HG"}]},
  XPML11:{nome:"XP Malls",       trend:"compra",saldo:"+8.000 cotas",  msg:"XP Gestão aumentando posição.",
    hoje:[],
    historico:[{data:"11/08",acao:"Compra",vol:8000,gestor:"XP Gestão"}]},
  VIVT3: {nome:"Vivo",           trend:"compra",saldo:"+200.000 ações",msg:"Controladora comprando. Sinal positivo.",
    hoje:[{acao:"Compra",vol:50000,gestor:"Telefônica Brasil",hora:"11:02"}],
    historico:[{data:"08/08",acao:"Compra",vol:200000,gestor:"Telefônica Brasil S.A."}]},
  ITUB4: {nome:"Itaú Unibanco",  trend:"venda", saldo:"−50.000 ações", msg:"Itaúsa reduziu posição.",
    hoje:[{acao:"Venda",vol:20000,gestor:"Itaúsa",hora:"09:48"}],
    historico:[{data:"07/08",acao:"Venda",vol:50000,gestor:"Itaúsa"}]},
  TAEE11:{nome:"Taesa",          trend:"compra",saldo:"+30.000 ações", msg:"CEMIG aumentando participação.",
    hoje:[],
    historico:[{data:"06/08",acao:"Compra",vol:30000,gestor:"CEMIG GT"}]},
  BBAS3: {nome:"Banco do Brasil",trend:"neutro",saldo:"Sem mov.",      msg:"Nenhuma movimentação relevante.",
    hoje:[],historico:[]},
  WEGE3: {nome:"WEG",            trend:"compra",saldo:"+15.000 ações", msg:"Família Perini reforça posição.",
    hoje:[],
    historico:[{data:"01/08",acao:"Compra",vol:15000,gestor:"Família Perini"}]},
  CPLE6: {nome:"Copel",          trend:"venda", saldo:"−10.000 ações", msg:"Governo do PR vendendo após privatização.",
    hoje:[{acao:"Venda",vol:5000,gestor:"Governo do Paraná",hora:"14:22"}],
    historico:[{data:"09/08",acao:"Venda",vol:10000,gestor:"Governo do Paraná"}]},
  TRPL4: {nome:"CTEEP",          trend:"compra",saldo:"+25.000 ações", msg:"ISA Capital aumentando participação.",
    hoje:[],
    historico:[{data:"03/08",acao:"Compra",vol:25000,gestor:"ISA Capital"}]},
  EGIE3: {nome:"Engie Brasil",   trend:"neutro",saldo:"Sem mov.",      msg:"Sem movimentações no período.",
    hoje:[],historico:[]},
  SAPR11:{nome:"Sanepar",        trend:"compra",saldo:"+18.000 ações", msg:"Governo do PR reforçando posição.",
    hoje:[],
    historico:[{data:"04/08",acao:"Compra",vol:18000,gestor:"Governo do Paraná"}]},
};

const BOLA_REC = [
  {ticker:"MXRF11",nome:"Maxi Renda FII",  preco:10.45, dy:12.1,div:0.10,freq:1, payout:95,motivo:"36 meses consecutivos, gestores comprando"},
  {ticker:"HGLG11",nome:"CSHG Logística",  preco:165.0, dy:8.6, div:1.40,freq:1, payout:92,motivo:"Contratos logísticos de longo prazo"},
  {ticker:"VIVT3", nome:"Vivo",            preco:54.30, dy:7.4, div:1.00,freq:1, payout:88,motivo:"Telecom dominante, DY crescente"},
  {ticker:"XPML11",nome:"XP Malls",        preco:108.0, dy:9.2, div:0.83,freq:1, payout:90,motivo:"Shoppings premium, vacância mínima"},
  {ticker:"CPLE6", nome:"Copel",           preco:10.92, dy:8.9, div:0.24,freq:2, payout:65,motivo:"Energia elétrica, receita previsível"},
  {ticker:"EGIE3", nome:"Engie Brasil",    preco:48.20, dy:9.8, div:1.18,freq:2, payout:78,motivo:"Maior geradora privada do Brasil"},
  {ticker:"TAEE11",nome:"Taesa",           preco:12.18, dy:10.2,div:0.31,freq:3, payout:95,motivo:"Contratos indexados ao IPCA"},
  {ticker:"TRPL4", nome:"CTEEP",           preco:24.10, dy:11.3,div:0.68,freq:3, payout:85,motivo:"Maior transmissora do Brasil"},
  {ticker:"BBAS3", nome:"Banco do Brasil", preco:28.90, dy:9.1, div:0.66,freq:3, payout:40,motivo:"Banco estatal sólido, DY alto"},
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

const Row = ({children,onClick,style={}}) => (
  <div onClick={onClick} style={{
    display:"flex",alignItems:"center",gap:14,padding:"14px 18px",
    background:C.card,border:`1px solid ${C.border}`,borderRadius:12,
    cursor:onClick?"pointer":undefined,transition:"border-color .18s,background .18s",
    marginBottom:8,...style,
  }}
    onMouseEnter={onClick?e=>{e.currentTarget.style.borderColor=C.green;e.currentTarget.style.background=C.hover;}:undefined}
    onMouseLeave={onClick?e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.background=C.card;}:undefined}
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

const Spinner = () => (
  <div style={{width:15,height:15,border:`2px solid ${C.border}`,borderTopColor:C.green,borderRadius:"50%",animation:"spin .7s linear infinite",flexShrink:0}}/>
);

const LiveDot = ({color=C.green}) => (
  <span style={{width:7,height:7,borderRadius:"50%",background:color,animation:"pulse 2s infinite",display:"inline-block",flexShrink:0}}/>
);

const BackBtn = ({onClick}) => (
  <button onClick={onClick} style={{display:"flex",alignItems:"center",gap:6,marginBottom:22,background:"none",border:"none",color:C.sub,fontSize:13,padding:0}}>← Voltar</button>
);

const SectionTitle = ({title,sub}) => (
  <div style={{marginBottom:24}}>
    <h2 style={{fontSize:22,fontWeight:700,marginBottom:5,color:C.text}}>{title}</h2>
    {sub&&<p style={{fontSize:13,color:C.sub,lineHeight:1.6}}>{sub}</p>}
  </div>
);

const EmptyState = ({icon="📭",msg}) => (
  <Card style={{textAlign:"center",padding:"48px 24px"}}>
    <div style={{fontSize:40,marginBottom:12}}>{icon}</div>
    <div style={{fontSize:14,color:C.muted}}>{msg}</div>
  </Card>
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
          fontWeight:on?600:400,fontSize:13,transition:"all .15s",
        }}>
          {t.label}
          {t.count!=null&&<span style={{background:on?(t.color||C.green):C.border,color:on?C.bg:C.muted,borderRadius:20,fontSize:10,padding:"1px 7px",fontWeight:700,minWidth:18,textAlign:"center"}}>{t.count}</span>}
        </button>
      );
    })}
  </div>
);

const InputField = ({label,value,onChange,type="text",placeholder=""}) => (
  <div style={{marginBottom:14}}>
    <Lbl style={{marginBottom:6}}>{label}</Lbl>
    <input type={type} value={value} onChange={onChange} placeholder={placeholder}
      style={{width:"100%",padding:"10px 14px",borderRadius:10,border:`1px solid ${C.border}`,background:C.surface,color:C.text,fontSize:14}}/>
  </div>
);

// ─── AUTH / DRIVE ─────────────────────────────────────────────────────────────

// ══════════════════════════════════════════════════════════════════════════════
// CAMADA DE DADOS REAIS
// ══════════════════════════════════════════════════════════════════════════════

// Proxy para contornar CORS quando necessário
const PROXY = "https://api.allorigins.win/get?url=";

async function fetchPlayInvest(ticker) {
  // PlayInvest não tem CORS — busca direta
  try {
    const r = await fetch(`https://playinvest.com.br/dividendos/${ticker.toLowerCase()}`);
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    // Histórico de dividendos
    const rows = doc.querySelectorAll("table tr");
    const historico = [];
    rows.forEach(tr => {
      const tds = tr.querySelectorAll("td");
      if (tds.length >= 4) {
        const dataCom = tds[0]?.textContent?.trim();
        const valor = tds[1]?.textContent?.trim();
        const pagamento = tds[2]?.textContent?.trim();
        const tipo = tds[3]?.textContent?.trim();
        if (dataCom && dataCom.match(/\d{2}\/\d{2}\/\d{4}/)) {
          historico.push({ dataCom, valor: parseFloat(valor?.replace(",", ".")) || 0, pagamento, tipo });
        }
      }
    });

    // Crescimento anual
    const anuais = {};
    doc.querySelectorAll("table").forEach(tbl => {
      const rows2 = tbl.querySelectorAll("tr");
      rows2.forEach(tr => {
        const tds = tr.querySelectorAll("td");
        if (tds.length >= 2) {
          const ano = tds[0]?.textContent?.trim();
          const val = tds[1]?.textContent?.trim()?.replace("R$","")?.replace(",",".")?.trim();
          if (ano?.match(/^20\d{2}$/) && val) anuais[ano] = parseFloat(val) || 0;
        }
      });
    });

    return { historico, anuais };
  } catch (e) {
    console.warn("PlayInvest fetch error:", ticker, e);
    return { historico: [], anuais: {} };
  }
}

async function fetchPlayInvestHome() {
  // Últimos proventos anunciados
  try {
    const r = await fetch("https://playinvest.com.br/");
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    const proventos = [];
    doc.querySelectorAll("table").forEach(tbl => {
      const rows = tbl.querySelectorAll("tr");
      rows.forEach(tr => {
        const tds = tr.querySelectorAll("td");
        if (tds.length >= 3) {
          const tickerEl = tds[0]?.querySelector("a");
          const ticker = tickerEl?.textContent?.trim();
          const tipo = tds[1]?.textContent?.trim();
          const valor = tds[2]?.textContent?.trim();
          if (ticker && valor && ticker.match(/^[A-Z]{4}\d{1,2}$/)) {
            proventos.push({ ticker, tipo, valor });
          }
        }
      });
    });
    return proventos;
  } catch (e) {
    console.warn("PlayInvest home error:", e);
    return [];
  }
}

async function fetchPlayInvestAgenda(mes, ano) {
  // Agenda mensal — ex: /agenda/agosto/2026
  const nomesMes = ["janeiro","fevereiro","marco","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  const nomeMes = nomesMes[mes];
  try {
    const r = await fetch(`https://playinvest.com.br/agenda/${nomeMes}/${ano}`);
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const proventos = [];
    doc.querySelectorAll("table tr").forEach(tr => {
      const tds = tr.querySelectorAll("td");
      if (tds.length >= 4) {
        const tickerEl = tds[0]?.querySelector("a");
        const ticker = tickerEl?.textContent?.trim();
        const tipo = tds[1]?.textContent?.trim();
        const valor = tds[2]?.textContent?.trim();
        const rendimento = tds[3]?.textContent?.trim();
        if (ticker?.match(/^[A-Z]{4}\d{1,2}$/)) {
          proventos.push({ ticker, tipo, valor: parseFloat(valor?.replace("R$","")?.replace(",",".")) || 0, rendimento });
        }
      }
    });
    return proventos;
  } catch (e) {
    console.warn("PlayInvest agenda error:", e);
    return [];
  }
}

async function fetchMeusDividendos(ticker) {
  // Meus Dividendos — payout%, score, preço justo, mapa de calor
  try {
    const r = await fetch(`https://www.meusdividendos.com/acao/${ticker}`);
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const text = doc.body?.innerText || doc.body?.textContent || "";

    // Payout%
    let payout = null;
    const payoutMatch = text.match(/Payout\s+([\d,\.]+)%/);
    if (payoutMatch) payout = parseFloat(payoutMatch[1].replace(",", "."));

    // Score
    let score = null;
    const scoreMatch = text.match(/([\d,\.]+)\/10/);
    if (scoreMatch) score = parseFloat(scoreMatch[1].replace(",", "."));

    // DY
    let dy = null;
    const dyMatch = text.match(/Dividend Yield[^\d]*([\d,\.]+)%/);
    if (dyMatch) dy = parseFloat(dyMatch[1].replace(",", "."));

    // Preço justo (consenso)
    let precoJusto = null;
    const pjMatch = text.match(/Consenso\s*R\$\s*([\d,\.]+)/);
    if (pjMatch) precoJusto = parseFloat(pjMatch[1].replace(",", "."));

    // P/L
    let pl = null;
    const plMatch = text.match(/P\/L\s+([\d,\.]+)/);
    if (plMatch) pl = parseFloat(plMatch[1].replace(",", "."));

    // Mapa de calor — tabela de DY por mês/ano
    const mapaCalor = {};
    doc.querySelectorAll("table tr").forEach(tr => {
      const tds = tr.querySelectorAll("td");
      if (tds.length >= 13) {
        const ano = tds[0]?.textContent?.trim();
        if (ano?.match(/^20\d{2}$/)) {
          mapaCalor[ano] = [];
          for (let i = 1; i <= 12; i++) {
            const val = tds[i]?.textContent?.trim()?.replace("%","")?.replace(",",".");
            mapaCalor[ano].push(parseFloat(val) || 0);
          }
        }
      }
    });

    return { payout, score, dy, precoJusto, pl, mapaCalor };
  } catch (e) {
    console.warn("MeusDividendos error:", ticker, e);
    return { payout: null, score: null, dy: null, precoJusto: null, pl: null, mapaCalor: {} };
  }
}



async function fetchGuiaAgenda() {
  // Guia do Investidor — agenda completa atualizada a cada 15 min
  try {
    const r = await fetch("https://data.guiadoinvestidor.com.br/agenda-dividendos");
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const proventos = [];
    doc.querySelectorAll("table tr").forEach(tr => {
      const tds = tr.querySelectorAll("td");
      if (tds.length >= 4) {
        const ticker = tds[0]?.textContent?.trim();
        const dataCom = tds[1]?.textContent?.trim();
        const pagamento = tds[2]?.textContent?.trim();
        const valor = tds[3]?.textContent?.trim();
        const dy = tds[4]?.textContent?.trim();
        if (ticker?.match(/^[A-Z]{4}\d{1,2}$/)) {
          proventos.push({ ticker, dataCom, pagamento, valor: parseFloat(valor?.replace("R$","")?.replace(",",".")) || 0, dy });
        }
      }
    });
    return proventos;
  } catch (e) {
    console.warn("Guia agenda error:", e);
    return [];
  }
}

async function fetchGuiaRadar() {
  // Guia do Investidor — radar histórico (previsão por mês)
  try {
    const r = await fetch("https://data.guiadoinvestidor.com.br/radar-dividendos?tipo_data=date_position");
    const html = await r.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const radar = {};
    doc.querySelectorAll("table tr").forEach(tr => {
      const tds = tr.querySelectorAll("td");
      if (tds.length >= 13) {
        const ticker = tds[0]?.textContent?.trim();
        if (ticker?.match(/^[A-Z]{4}\d{1,2}$/)) {
          radar[ticker] = [];
          for (let i = 1; i <= 12; i++) {
            const cell = tds[i]?.textContent?.trim();
            radar[ticker].push(cell ? parseFloat(cell.replace("R$","").replace(",",".")) || null : null);
          }
        }
      }
    });
    return radar;
  } catch (e) {
    console.warn("Guia radar error:", e);
    return {};
  }
}

// Hook central de dados de mercado
function useMarketData(carteira) {
  const [data, setData] = useState({
    playHistorico: {},   // PlayInvest: histórico por ticker
    playAguarda: [],     // PlayInvest home: últimos anúncios
    agendaMes: [],       // PlayInvest: agenda do mês atual
    guiaAgenda: [],      // Guia do Investidor: agenda completa
    guiaRadar: {},       // Guia do Investidor: radar previsão mensal
    meusDados: {},       // Meus Dividendos: payout%, score, etc por ticker
    loading: true,
    loadingMsg: "Carregando dados do mercado...",
    erro: null,
    ultimaAtt: null,
  });

  const carregar = useCallback(async () => {
    if (!carteira?.length) return;
    setData(d => ({ ...d, loading: true, loadingMsg: "Buscando cotações..." }));

    try {
      const tickers = carteira.map(a => a.ticker);
      const agora = new Date();

      // 1. Agenda do mês atual (PlayInvest)
      setData(d => ({ ...d, loadingMsg: "Buscando agenda do mês..." }));
      const agendaMes = await fetchPlayInvestAgenda(agora.getMonth(), agora.getFullYear());

      // 3. Últimos anúncios (PlayInvest home)
      setData(d => ({ ...d, loadingMsg: "Buscando últimos anúncios..." }));
      const playAguarda = await fetchPlayInvestHome();

      // 4. Agenda geral (Guia do Investidor)
      setData(d => ({ ...d, loadingMsg: "Buscando agenda de dividendos..." }));
      const guiaAgenda = await fetchGuiaAgenda();

      // 5. Radar (Guia do Investidor)
      setData(d => ({ ...d, loadingMsg: "Buscando radar histórico..." }));
      const guiaRadar = await fetchGuiaRadar();

      // 6. Dados por ticker (PlayInvest + Meus Dividendos) — sequencial para não sobrecarregar
      const playHistorico = {};
      const meusDados = {};
      for (const ticker of tickers) {
        setData(d => ({ ...d, loadingMsg: `Carregando ${ticker}...` }));
        playHistorico[ticker] = await fetchPlayInvest(ticker);
        meusDados[ticker] = await fetchMeusDividendos(ticker);
        await new Promise(r => setTimeout(r, 200)); // throttle gentil
      }

      setData({
        playHistorico, playAguarda,
        agendaMes, guiaAgenda, guiaRadar, meusDados,
        loading: false, loadingMsg: "", erro: null,
        ultimaAtt: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      });
    } catch (e) {
      setData(d => ({ ...d, loading: false, erro: "Erro ao carregar dados. Verifique a conexão." }));
    }
  }, [carteira]);

  useEffect(() => { carregar(); }, [carregar]);

  return { ...data, recarregar: carregar };
}

function useGoogleAuth(config){
  const [user,setUser]           = useState(DEMO_MODE?DEMO_USER:null);
  const [token,setToken]         = useState(DEMO_MODE?"demo":null);
  const [authState,setAuthState] = useState(DEMO_MODE?"ok":"idle");

  const handleCred=useCallback(r=>{
    try{
      const p=JSON.parse(atob(r.credential.split(".")[1]));
      if(p.email!==config.ALLOWED_EMAIL){setAuthState("denied");return;}
      setUser({name:p.name,email:p.email,picture:p.picture});
      window.google.accounts.oauth2.initTokenClient({
        client_id:config.GOOGLE_CLIENT_ID,scope:"https://www.googleapis.com/auth/drive.file profile email",
        callback:t=>{if(t.access_token){setToken(t.access_token);setAuthState("ok");}},
      }).requestAccessToken({prompt:""});
    }catch{setAuthState("idle");}
  },[config]);

  const signIn=()=>{
    setAuthState("loading");
    if(!window.google)return;
    window.google.accounts.id.prompt(n=>{
      if(n.isNotDisplayed()||n.isSkippedMoment()){
        window.google.accounts.oauth2.initTokenClient({
          client_id:config.GOOGLE_CLIENT_ID,scope:"https://www.googleapis.com/auth/drive.file profile email",
          callback:t=>{
            if(!t.access_token)return;
            fetch("https://www.googleapis.com/oauth2/v3/userinfo",{headers:{Authorization:`Bearer ${t.access_token}`}})
              .then(r=>r.json()).then(i=>{
                if(i.email!==config.ALLOWED_EMAIL){setAuthState("denied");return;}
                setUser({name:i.name,email:i.email,picture:i.picture});
                setToken(t.access_token);setAuthState("ok");
              });
          },
        }).requestAccessToken();
      }
    });
  };
  const signOut=()=>{
    if(window.google&&token)window.google.accounts.oauth2.revoke(token);
    setUser(null);setToken(null);setAuthState("idle");
  };
  useEffect(()=>{
    if(DEMO_MODE)return;
    const s=document.createElement("script");
    s.src="https://accounts.google.com/gsi/client";s.async=true;
    s.onload=()=>window.google.accounts.id.initialize({client_id:config.GOOGLE_CLIENT_ID,callback:handleCred,auto_select:true});
    document.head.appendChild(s);
    return()=>document.head.removeChild(s);
  },[handleCred,config]);
  return{user,token,authState,signIn,signOut};
}

function useDrive(token,config){
  const [status,setStatus]=useState("idle");
  const save=async data=>{
    if(!token||token==="demo"){setStatus("saved");setTimeout(()=>setStatus("idle"),2000);return;}
    setStatus("saving");
    try{
      const body=JSON.stringify({...data,savedAt:new Date().toISOString()},null,2);
      const sr=await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${config.DRIVE_FILE_NAME}'`,{headers:{Authorization:`Bearer ${token}`}});
      const sd=await sr.json();const eid=sd.files?.[0]?.id;
      const meta=JSON.stringify({name:config.DRIVE_FILE_NAME,mimeType:"application/json"});
      const form=new FormData();
      form.append("metadata",new Blob([meta],{type:"application/json"}));
      form.append("file",new Blob([body],{type:"application/json"}));
      await fetch(eid?`https://www.googleapis.com/upload/drive/v3/files/${eid}?uploadType=multipart`:"https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
        {method:eid?"PATCH":"POST",headers:{Authorization:`Bearer ${token}`},body:form});
      setStatus("saved");setTimeout(()=>setStatus("idle"),3000);
    }catch{setStatus("error");setTimeout(()=>setStatus("idle"),3000);}
  };
  const load=async()=>{
    if(!token||token==="demo")return null;
    try{
      const sr=await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${config.DRIVE_FILE_NAME}'`,{headers:{Authorization:`Bearer ${token}`}});
      const sd=await sr.json();const id=sd.files?.[0]?.id;if(!id)return null;
      return await(await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`,{headers:{Authorization:`Bearer ${token}`}})).json();
    }catch{return null;}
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
          <p style={{fontSize:13,color:C.sub,lineHeight:1.7}}>Acompanhe dividendos de ações e FIIs da B3 e monitore a movimentação dos gestores</p>
        </div>
        <Card>
          {denied?(
            <div style={{textAlign:"center",padding:"8px 0"}}>
              <div style={{fontSize:40,marginBottom:12}}>🚫</div>
              <Val size={15} color={C.red} style={{marginBottom:8}}>Acesso negado</Val>
              <div style={{fontSize:13,color:C.sub,marginBottom:18,lineHeight:1.7}}>Apenas a conta autorizada tem acesso.</div>
              <button onClick={signIn} style={{padding:"8px 20px",borderRadius:8,border:`1px solid ${C.border}`,background:"transparent",color:C.sub,fontSize:13}}>Tentar outra conta</button>
            </div>
          ):(
            <>
              <div style={{fontSize:13,color:C.sub,lineHeight:1.8,marginBottom:22}}>Acesse com sua conta Google. Seus dados ficam salvos no Google Drive.</div>
              <button onClick={signIn} disabled={loading} style={{
                width:"100%",display:"flex",alignItems:"center",justifyContent:"center",gap:12,
                padding:"13px",borderRadius:10,border:`1px solid ${C.border}`,
                background:C.surface,color:C.text,fontSize:14,fontWeight:600,transition:"border-color .2s",
              }}
                onMouseEnter={e=>!loading&&(e.currentTarget.style.borderColor=C.green)}
                onMouseLeave={e=>(e.currentTarget.style.borderColor=C.border)}
              >
                {loading?<Spinner/>:(
                  <svg width="18" height="18" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                  </svg>
                )}
                {loading?"Aguardando Google...":"Entrar com Google"}
              </button>
              <div style={{marginTop:16,padding:"10px 14px",background:C.greenBg,borderRadius:10,border:`1px solid ${C.green}22`}}>
                <div style={{fontSize:11,color:C.green,fontWeight:600,marginBottom:3}}>🔒 Acesso restrito</div>
                <div style={{fontSize:11,color:C.sub}}>Apenas a conta configurada pode entrar neste painel.</div>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
const NAV=[
  {id:"dashboard", icon:"◈",  label:"Dashboard"},
  {id:"gestores",  icon:"👁",  label:"Gestores"},
  {id:"frequencia",icon:"📅", label:"Frequência"},
  {id:"carteira",  icon:"◉",  label:"Carteira"},
  {id:"bolaneve",  icon:"❄️", label:"Bola de Neve"},
  {id:"radar",     icon:"◎",  label:"Radar"},
  {id:"config",    icon:"⚙️", label:"Configurações"},
];

function Sidebar({active,onNav,mobileOpen,onClose,user,onSignOut,driveStatus,onSave}){
  const dc=driveStatus==="saved"?C.green:driveStatus==="error"?C.red:C.muted;
  const dl={idle:"Salvar no Drive",saving:"Salvando...",saved:"Salvo ✓",error:"Erro"}[driveStatus];
  const vendasHoje=Object.values(GESTORES_DB).some(g=>g.hoje?.some(m=>m.acao==="Venda"));

  return(
    <>
      {mobileOpen&&<div onClick={onClose} style={{position:"fixed",inset:0,background:"#00000095",zIndex:40}}/>}
      <aside className="sidebar" style={{position:"fixed",top:0,left:0,height:"100vh",width:215,background:C.surface,borderRight:`1px solid ${C.border}`,display:"flex",flexDirection:"column",zIndex:50,transition:"transform .25s ease"}}>
        <div style={{padding:"20px 16px 16px",borderBottom:`1px solid ${C.border}`}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:24}}>☀️</span>
            <div>
              <div style={{fontSize:13,fontWeight:700,color:C.green,lineHeight:1.1}}>Bom Dia</div>
              <div style={{fontSize:10,color:C.muted}}>com Dividendos · B3</div>
            </div>
          </div>
        </div>
        <nav style={{flex:1,padding:"10px 8px",display:"flex",flexDirection:"column",gap:2,overflowY:"auto"}}>
          {NAV.map(item=>{
            const on=active===item.id;
            return(
              <button key={item.id} onClick={()=>{onNav(item.id);onClose();}} style={{
                width:"100%",display:"flex",alignItems:"center",gap:10,
                padding:"10px 12px",borderRadius:10,border:"none",
                background:on?C.greenBg:"transparent",
                color:on?C.green:C.sub,fontWeight:on?600:400,fontSize:13,transition:"all .15s",
              }}>
                <span style={{fontSize:15,width:20,textAlign:"center"}}>{item.icon}</span>
                {item.label}
                {item.id==="radar"&&<span style={{marginLeft:"auto"}}><LiveDot/></span>}
                {item.id==="gestores"&&vendasHoje&&<span style={{marginLeft:"auto"}}><LiveDot color={C.red}/></span>}
              </button>
            );
          })}
        </nav>
        <div style={{padding:"8px",borderTop:`1px solid ${C.border}`}}>
          <button onClick={onSave} disabled={driveStatus==="saving"} style={{
            width:"100%",display:"flex",alignItems:"center",gap:8,
            padding:"9px 12px",borderRadius:10,border:`1px solid ${dc}28`,
            background:"transparent",color:dc,fontSize:12,fontWeight:500,transition:"all .2s",
          }}>
            {driveStatus==="saving"?<Spinner/>:<span style={{fontSize:14}}>💾</span>}
            {dl}
          </button>
        </div>
        <div style={{padding:"12px 14px",borderTop:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:9}}>
          <div style={{width:30,height:30,borderRadius:"50%",background:C.greenBg,border:`1px solid ${C.green}28`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:C.green,fontWeight:700,flexShrink:0,overflow:"hidden"}}>
            {user?.picture?<img src={user.picture} alt="" style={{width:30,height:30}}/>:(user?.name?.[0]||"U")}
          </div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:11,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{user?.name}</div>
            <div style={{fontSize:10,color:C.muted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{user?.email}</div>
          </div>
          <button onClick={onSignOut} title="Sair" style={{background:"none",border:"none",color:C.muted,fontSize:15,padding:2}}>⏏</button>
        </div>
      </aside>
    </>
  );
}

function Topbar({onMenu}){
  return(
    <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 18px",background:C.surface,borderBottom:`1px solid ${C.border}`,position:"sticky",top:0,zIndex:30}}>
      <button onClick={onMenu} style={{background:"none",border:"none",color:C.text,fontSize:20,lineHeight:1}}>☰</button>
      <div style={{display:"flex",alignItems:"center",gap:8,fontWeight:700,fontSize:14}}>
        <span>☀️</span> Bom Dia com Dividendos
      </div>
      <div style={{width:28}}/>
    </header>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// 1. DASHBOARD
// ══════════════════════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════════════
// 1. DASHBOARD — filtro de frequência + mapa de calor DY
// ══════════════════════════════════════════════════════════════════════════════
function Dashboard({ carteira, onNav, marketData }) {
  const { agendaMes, guiaAgenda, playAguarda, meusDados, playHistorico, loading, loadingMsg, ultimaAtt, recarregar } = marketData;
  const [filtroFreq, setFiltroFreq] = useState(0); // 0 = todos

  const MESES_LABEL = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  const mesAtual = new Date().getMonth();

  // Detecta frequência real de cada ativo pelo histórico
  function freqReal(ticker) {
    const hist = playHistorico?.[ticker]?.historico || [];
    const dozeM = hist.filter(h => {
      if (!h.dataCom) return false;
      const [,m,y] = h.dataCom.split("/");
      return (new Date() - new Date(y, m-1, 1)) < 365*24*60*60*1000;
    });
    const c = dozeM.length;
    if (c >= 10) return 1;
    if (c >= 5)  return 2;
    if (c >= 3)  return 3;
    if (c >= 2)  return 6;
    if (c >= 1)  return 12;
    return null;
  }

  const freqOpcoes = [
    { val: 0,  label: "Todos" },
    { val: 1,  label: "Mensal" },
    { val: 3,  label: "Trimestral" },
    { val: 6,  label: "Semestral" },
    { val: 12, label: "Anual" },
  ];

  // Carteira filtrada por frequência
  const carteiraFiltrada = filtroFreq === 0
    ? carteira
    : carteira.filter(a => (freqReal(a.ticker) || a.freq) === filtroFreq);

  const totalInvestido = carteiraFiltrada.reduce((s, a) => s + a.preco * a.qtd, 0);

  const divMensal = carteiraFiltrada.reduce((s, a) => {
    const hist = playHistorico?.[a.ticker]?.historico || [];
    if (hist.length > 0) {
      const dozeM = hist.filter(h => {
        if (!h.dataCom) return false;
        const [,m,y] = h.dataCom.split("/");
        return (new Date() - new Date(y, m-1, 1)) < 365*24*60*60*1000;
      });
      return s + (dozeM.reduce((acc, h) => acc + h.valor, 0) / 12) * a.qtd;
    }
    return s + (a.div || 0) * a.qtd;
  }, 0);

  const dyMedio = totalInvestido > 0 ? ((divMensal * 12) / totalInvestido * 100).toFixed(1) : "0.0";

  const tickersCarteira = new Set(carteiraFiltrada.map(a => a.ticker));
  const proximosPgtos = guiaAgenda.filter(p => tickersCarteira.has(p.ticker)).slice(0, 5);
  const pgtosMes = agendaMes.filter(p => tickersCarteira.has(p.ticker));
  const anunciosCarteira = playAguarda.filter(p => tickersCarteira.has(p.ticker));
  const anunciosMostrar = anunciosCarteira.length > 0 ? anunciosCarteira : playAguarda.slice(0, 5);

  const rankingDY = carteiraFiltrada
    .map(a => ({
      ...a,
      dyReal: meusDados[a.ticker]?.dy || a.dy,
      payoutReal: meusDados[a.ticker]?.payout || a.payout,
    }))
    .sort((a, b) => b.dyReal - a.dyReal)
    .slice(0, 5);

  // Mapa de calor: DY% + valor dividendo por mês, ordenado do maior dividendo para menor
  const mapaCalorLinhas = carteiraFiltrada.map(a => {
    const mapa = meusDados[a.ticker]?.mapaCalor || {};
    // Pega o ano mais recente disponível
    const anos = Object.keys(mapa).sort().reverse();
    const dyPorMes = anos.length > 0 ? mapa[anos[0]] : Array(12).fill(0);
    return { ticker: a.ticker, dyPorMes };
  });

  // Ordenar do maior dividendo médio para menor
  mapaCalorLinhas.sort((a,b)=>{
    const avgA = a.dyPorMes.filter(Boolean).reduce((s,v)=>s+v,0)/(a.dyPorMes.filter(Boolean).length||1);
    const avgB = b.dyPorMes.filter(Boolean).reduce((s,v)=>s+v,0)/(b.dyPorMes.filter(Boolean).length||1);
    return avgB - avgA;
  });

  // Intensidade máxima para normalizar cores
  const maxDY = Math.max(...mapaCalorLinhas.flatMap(l => l.dyPorMes.filter(Boolean)), 0.01);

  function dyColor(val) {
    if (!val || val === 0) return "transparent";
    const intensity = Math.min(val / maxDY, 1);
    const alpha = Math.round(intensity * 200).toString(16).padStart(2, "0");
    return `#00C896${alpha}`;
  }

  const kpi = (label, val, sub, color = C.green, onClick) => (
    <div onClick={onClick} style={{
      background: C.card, borderRadius: 14, padding: "18px 20px",
      border: `1px solid ${C.border}`, cursor: onClick ? "pointer" : "default",
    }}>
      <div style={{ fontSize: 11, color: C.sub, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color }}>{val}</div>
      {sub && <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>{sub}</div>}
    </div>
  );

  if (loading) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 300, gap: 16 }}>
      <Spinner size={32} />
      <div style={{ color: C.sub, fontSize: 13 }}>{loadingMsg}</div>
    </div>
  );

  return (
    <div className="page">
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>☀️ Bom Dia</div>
          <div style={{ fontSize: 12, color: C.sub }}>
            {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}
            {ultimaAtt && <span style={{ marginLeft: 8, color: C.muted }}>· {ultimaAtt}</span>}
          </div>
        </div>
        <button onClick={recarregar} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, padding: "7px 14px", color: C.sub, fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
          🔄 Atualizar
        </button>
      </div>

      {/* Filtro de frequência */}
      <div style={{ display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" }}>
        {freqOpcoes.map(op => {
          const count = op.val === 0 ? carteira.length : carteira.filter(a => (freqReal(a.ticker) || a.freq) === op.val).length;
          const ativo = filtroFreq === op.val;
          return (
            <button key={op.val} onClick={() => setFiltroFreq(op.val)} style={{
              padding: "6px 14px", borderRadius: 8,
              border: `1px solid ${ativo ? C.green : C.border}`,
              background: ativo ? C.greenBg : "transparent",
              color: ativo ? C.green : C.sub, fontSize: 12, fontWeight: ativo ? 700 : 400,
              opacity: count === 0 && op.val !== 0 ? 0.35 : 1,
            }}>
              {op.label} {count > 0 && op.val !== 0 ? `(${count})` : ""}
            </button>
          );
        })}
        {filtroFreq !== 0 && (
          <span style={{ fontSize: 11, color: C.muted, alignSelf: "center", marginLeft: 4 }}>
            {carteiraFiltrada.length} ativo{carteiraFiltrada.length !== 1 ? "s" : ""} filtrado{carteiraFiltrada.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(155px,1fr))", gap: 12, marginBottom: 20 }}>
        {kpi("Total investido", `R$ ${(totalInvestido/1000).toFixed(1)}k`, `${carteiraFiltrada.length} ativos`, C.text, () => onNav("carteira"))}
        {kpi("Dividendos/mês", `R$ ${divMensal.toFixed(0)}`, "estimado", C.green, () => onNav("frequencia"))}
        {kpi("DY médio", `${dyMedio}%`, "últimos 12 meses", C.yellow, () => onNav("radar"))}
        {kpi("Renda anual", `R$ ${(divMensal*12).toFixed(0)}`, "projeção", C.blue, () => onNav("bolaneve"))}
      </div>

      {/* Mapa de calor de DY por mês */}
      <Card style={{ padding: 18, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>🌡️ Mapa de Calor · DY% por mês</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: C.muted }}>
            <span>menor</span>
            {[0.15, 0.4, 0.65, 0.9].map(i => (
              <div key={i} style={{ width: 14, height: 14, borderRadius: 3, background: `#00C896${Math.round(i*200).toString(16).padStart(2,"0")}` }} />
            ))}
            <span>maior</span>
          </div>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", padding: "4px 8px", color: C.sub, fontWeight: 600, minWidth: 80 }}>Ativo</th>
                {MESES_LABEL.map((m, i) => (
                  <th key={i} style={{
                    textAlign: "center", padding: "4px 3px", minWidth: 38,
                    color: i === mesAtual ? C.green : C.sub, fontWeight: i === mesAtual ? 700 : 500,
                  }}>{m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mapaCalorLinhas.map((l, ri) => (
                <tr key={l.ticker}>
                  <td style={{ padding: "5px 8px", fontWeight: 700, fontSize: 12 }}>{l.ticker}</td>
                  {l.dyPorMes.map((val, mi) => {
                    const bg = dyColor(val);
                    const isAtual = mi === mesAtual;
                    return (
                      <td key={mi} style={{
                        textAlign: "center", padding: "5px 3px",
                        background: bg,
                        border: isAtual ? `1px solid ${C.green}50` : "1px solid transparent",
                        borderRadius: 4,
                      }}>
                        {val > 0
                          ? <span style={{ color: val > maxDY * 0.6 ? "#fff" : C.text, fontWeight: 600 }}>{val.toFixed(1)}%</span>
                          : <span style={{ color: C.muted }}>—</span>
                        }
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 8, fontSize: 10, color: C.muted }}>Fonte: Meus Dividendos · ano mais recente disponível</div>
      </Card>

      {/* Grid: próximos pagamentos + ranking DY */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <Card style={{ padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>📅 Próximos pagamentos</div>
            <LiveDot />
          </div>
          {proximosPgtos.length === 0 && pgtosMes.length === 0 ? (
            <div style={{ color: C.muted, fontSize: 12, textAlign: "center", padding: 20 }}>Nenhum pagamento próximo</div>
          ) : (
            (proximosPgtos.length > 0 ? proximosPgtos : pgtosMes).map((p, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: i < 4 ? `1px solid ${C.border}` : "none" }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{p.ticker}</span>
                  <span style={{ fontSize: 11, color: C.muted, marginLeft: 6 }}>{p.tipo || "DIV"}</span>
                  <div style={{ fontSize: 11, color: C.sub }}>pgto {p.pagamento || "—"}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: C.green, fontWeight: 700, fontSize: 13 }}>R$ {typeof p.valor === "number" ? p.valor.toFixed(4) : p.valor}</div>
                  {p.dy && <div style={{ fontSize: 10, color: C.muted }}>{p.dy}</div>}
                </div>
              </div>
            ))
          )}
        </Card>

        <Card style={{ padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>🏆 Maiores DY</div>
          {rankingDY.map((a, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 0", borderBottom: i < 4 ? `1px solid ${C.border}` : "none" }}>
              <span style={{ fontSize: 11, color: C.muted, width: 16, textAlign: "right" }}>#{i+1}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{a.ticker}</div>
                <div style={{ fontSize: 11, color: C.sub }}>payout {a.payoutReal ? `${a.payoutReal}%` : "—"}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ color: C.yellow, fontWeight: 700, fontSize: 13 }}>{a.dyReal?.toFixed(1)}%</div>
                <div style={{ fontSize: 11, color: C.muted }}>R$ {a.preco?.toFixed(2)}</div>
              </div>
            </div>
          ))}
        </Card>
      </div>

      {/* Anúncios + Agenda do mês */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Card style={{ padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>📢 Últimos anúncios</div>
            {anunciosCarteira.length > 0 && <span style={{ fontSize: 10, background: C.greenBg, color: C.green, padding: "2px 6px", borderRadius: 4 }}>da carteira</span>}
          </div>
          {anunciosMostrar.length === 0 ? (
            <div style={{ color: C.muted, fontSize: 12, textAlign: "center", padding: 20 }}>Nenhum anúncio recente</div>
          ) : (
            anunciosMostrar.slice(0, 5).map((p, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderBottom: i < 4 ? `1px solid ${C.border}` : "none" }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{p.ticker}</span>
                  <span style={{ fontSize: 11, color: p.tipo === "JCP" ? C.yellow : C.green, marginLeft: 6, background: p.tipo === "JCP" ? C.yellowBg : C.greenBg, padding: "1px 5px", borderRadius: 4 }}>{p.tipo}</span>
                </div>
                <div style={{ color: C.green, fontWeight: 700, fontSize: 13 }}>{p.valor}</div>
              </div>
            ))
          )}
          <div style={{ marginTop: 10, fontSize: 10, color: C.muted }}>Fonte: PlayInvest</div>
        </Card>

        <Card style={{ padding: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>
            🗓️ {new Date().toLocaleString("pt-BR", { month: "long" })} · pagamentos
          </div>
          {pgtosMes.length === 0 ? (
            <div style={{ color: C.muted, fontSize: 12, textAlign: "center", padding: 20 }}>Nenhum pagamento este mês</div>
          ) : (
            pgtosMes.slice(0, 5).map((p, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 0", borderBottom: i < pgtosMes.length - 1 ? `1px solid ${C.border}` : "none" }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{p.ticker}</span>
                  <span style={{ fontSize: 11, color: C.muted, marginLeft: 6 }}>{p.tipo}</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: C.green, fontWeight: 700, fontSize: 13 }}>R$ {p.valor?.toFixed(4)}</div>
                  <div style={{ fontSize: 10, color: C.muted }}>{p.rendimento}</div>
                </div>
              </div>
            ))
          )}
          <div style={{ marginTop: 10, fontSize: 10, color: C.muted }}>Fonte: PlayInvest</div>
        </Card>
      </div>
    </div>
  );
}


// ══════════════════════════════════════════════════════════════════════════════
// RADAR ANUAL — dados reais do Guia do Investidor + PlayInvest
// ══════════════════════════════════════════════════════════════════════════════
function Radar({ carteira, marketData }) {
  const { guiaRadar, playHistorico, meusDados, loading } = marketData;
  const [busca, setBusca] = useState("");
  const MESES_LABEL = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  const mesAtual = new Date().getMonth();

  // Monta tabela combinando guia + playinvest + carteira
  const linhas = carteira
    .filter(a => !busca || a.ticker.includes(busca.toUpperCase()) || a.nome?.toLowerCase().includes(busca.toLowerCase()))
    .map(a => {
      const ticker = a.ticker;
      const dyReal = meusDados[ticker]?.dy || a.dy;
      const payoutReal = meusDados[ticker]?.payout || a.payout;

      // Tenta radar do Guia, senão usa histórico PlayInvest
      let meses = guiaRadar[ticker] || null;
      if (!meses && playHistorico[ticker]?.historico?.length > 0) {
        // Calcula média por mês dos últimos 3 anos
        const hist = playHistorico[ticker].historico;
        const porMes = Array(12).fill(null).map(() => []);
        hist.forEach(h => {
          const [, m, y] = h.dataCom.split("/");
          const ano = parseInt(y);
          const anoAtual = new Date().getFullYear();
          if (anoAtual - ano <= 3 && ano < anoAtual) {
            porMes[parseInt(m) - 1].push(h.valor);
          }
        });
        meses = porMes.map(vals => vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null);
      }
      if (!meses) {
        // Fallback: dados estáticos
        meses = Array(12).fill(null);
      }

      return { ticker, nome: a.nome, dy: dyReal, payout: payoutReal, meses };
    });

  if (loading) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 300, gap: 16 }}>
      <Spinner size={32} />
      <div style={{ color: C.sub, fontSize: 13 }}>Carregando radar histórico...</div>
    </div>
  );

  return (
    <div className="page">
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>📊 Radar de Dividendos</div>
        <div style={{ fontSize: 12, color: C.sub }}>Média histórica dos últimos 3 anos por mês · Guia do Investidor + PlayInvest</div>
      </div>

      <input
        value={busca} onChange={e => setBusca(e.target.value)}
        placeholder="🔍 Filtrar por ticker ou nome..."
        style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: `1px solid ${C.border}`, background: C.surface, color: C.text, fontSize: 13, marginBottom: 16 }}
      />

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${C.border}` }}>
              <th style={{ textAlign: "left", padding: "8px 10px", color: C.sub, fontWeight: 600, minWidth: 90 }}>Ativo</th>
              <th style={{ textAlign: "center", padding: "8px 6px", color: C.sub, fontWeight: 600, minWidth: 54 }}>DY%</th>
              <th style={{ textAlign: "center", padding: "8px 6px", color: C.sub, fontWeight: 600, minWidth: 54 }}>Payout%</th>
              {MESES_LABEL.map((m, i) => (
                <th key={i} style={{
                  textAlign: "center", padding: "8px 4px", minWidth: 48,
                  color: i === mesAtual ? C.green : C.sub, fontWeight: i === mesAtual ? 700 : 600,
                  background: i === mesAtual ? C.greenBg : "transparent",
                  borderRadius: i === mesAtual ? 6 : 0,
                }}>{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((l, ri) => (
              <tr key={l.ticker} style={{ borderBottom: `1px solid ${C.border}22`, background: ri % 2 === 0 ? "transparent" : "#ffffff04" }}>
                <td style={{ padding: "9px 10px" }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{l.ticker}</div>
                  <div style={{ fontSize: 10, color: C.muted }}>{l.nome}</div>
                </td>
                <td style={{ textAlign: "center", padding: "9px 6px", color: C.yellow, fontWeight: 600 }}>
                  {l.dy ? `${l.dy.toFixed(1)}%` : "—"}
                </td>
                <td style={{ textAlign: "center", padding: "9px 6px", color: C.sub }}>
                  {l.payout ? `${l.payout}%` : "—"}
                </td>
                {l.meses.map((val, mi) => {
                  const isAtual = mi === mesAtual;
                  const hasVal = val !== null && val > 0;
                  return (
                    <td key={mi} style={{
                      textAlign: "center", padding: "9px 4px",
                      background: isAtual ? C.greenBg : hasVal ? "#00C89608" : "transparent",
                      border: isAtual ? `1px solid ${C.green}30` : "none",
                    }}>
                      {hasVal ? (
                        <span style={{ color: isAtual ? C.green : C.text, fontWeight: isAtual ? 700 : 400 }}>
                          {val.toFixed(2)}
                        </span>
                      ) : (
                        <span style={{ color: C.muted }}>—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 12, fontSize: 10, color: C.muted }}>
        Valores em R$/ação · média histórica 3 anos · Fonte: Guia do Investidor + PlayInvest
      </div>
    </div>
  );
}


// ══════════════════════════════════════════════════════════════════════════════
// FREQUÊNCIA — dados reais do PlayInvest
// ══════════════════════════════════════════════════════════════════════════════
function Config({ config, setConfig }) {
  const [form, setForm] = useState(config);
  const [saved, setSaved] = useState(false);
  const save = () => { setConfig(form); setSaved(true); setTimeout(() => setSaved(false), 2000); };
  const inp = (f, ph) => (
    <input value={form[f]||""} onChange={e=>setForm(x=>({...x,[f]:e.target.value}))} placeholder={ph}
      style={{width:"100%",padding:"9px 12px",borderRadius:8,border:`1px solid ${C.border}`,background:C.bg,color:C.text,fontSize:13,marginTop:6}}/>
  );
  return (
    <div className="page">
      <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Configuracoes</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Card style={{ padding: 20 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: C.green }}>Google OAuth</div>
          <div style={{ fontSize: 12, color: C.sub, marginBottom: 4 }}>Google Client ID</div>
          {inp("GOOGLE_CLIENT_ID","xxxxx.apps.googleusercontent.com")}
          <div style={{ fontSize: 12, color: C.sub, marginBottom: 4, marginTop: 12 }}>E-mail autorizado</div>
          {inp("ALLOWED_EMAIL","seu@email.com")}
        </Card>
        <Card style={{ padding: 20 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: C.blue }}>Google Drive</div>
          <div style={{ fontSize: 12, color: C.sub, marginBottom: 4 }}>Nome do arquivo de backup</div>
          {inp("DRIVE_FILE_NAME","bom-dia-dividendos-backup.json")}
        </Card>
        <Card style={{ padding: 20 }}>
          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, color: C.yellow }}>Instrucoes</div>
          {["1. Acesse console.cloud.google.com","2. Crie ou selecione um projeto","3. Ative as APIs: Google Identity e Google Drive","4. Em Credenciais → OAuth 2.0, adicione sua URL do GitHub Pages","5. Copie o Client ID gerado e cole acima","6. Mude DEMO_MODE = false no codigo antes de publicar"].map((s,i)=>(
            <div key={i} style={{fontSize:12,color:C.sub,lineHeight:1.6,padding:"8px 12px",background:C.surface,borderRadius:8,marginBottom:4}}>{s}</div>
          ))}
        </Card>
      </div>
      <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={save} style={{ padding: "11px 28px", borderRadius: 10, border: "none", background: C.green, color: C.bg, fontWeight: 700, fontSize: 14 }}>Salvar configuracoes</button>
        {saved && <span style={{ color: C.green, fontSize: 13, fontWeight: 600 }}>Salvo!</span>}
      </div>
    </div>
  );
}

const PAGES = { dashboard: Dashboard, gestores: Gestores, frequencia: Frequencia, carteira: Carteira, bolaneve: BolaNeve, radar: Radar, config: Config };

export default function App() {
  const [page, setPage]         = useState("dashboard");
  const [mobile, setMobile]     = useState(window.innerWidth < 768);
  const [menu, setMenu]         = useState(false);
  const [carteira, setCarteira] = useState(CARTEIRA_INICIAL);
  const [config, setConfig]     = useState(CONFIG_DEFAULT);

  const { user, token, authState, signIn, signOut } = useGoogleAuth(config);
  const { driveStatus, save, load }                 = useDrive(token, config);
  const marketData = useMarketData(carteira);

  useEffect(() => {
    const r = () => setMobile(window.innerWidth < 768);
    window.addEventListener("resize", r);
    return () => window.removeEventListener("resize", r);
  }, []);

  useEffect(() => {
    if (authState === "ok") load().then(d => {
      if (d?.carteira) setCarteira(d.carteira);
      if (d?.config)   setConfig(d.config);
    });
  }, [authState]);

  if (authState !== "ok") return <><style>{css}</style><LoginScreen authState={authState} signIn={signIn} /></>;

  const Page = PAGES[page];

  return (
    <>
      <style>{css}</style>
      <style>{`.sidebar{transform:${mobile?(menu?"translateX(0)":"translateX(-100%)"):"translateX(0)"}}`}</style>
      <Sidebar
        active={page} onNav={p=>{setPage(p);setMenu(false);}}
        mobileOpen={menu} onClose={()=>setMenu(false)}
        user={user} onSignOut={signOut}
        driveStatus={driveStatus} onSave={()=>save({carteira,config})}
      />
      <div style={{ marginLeft: mobile?0:215, minHeight:"100vh", display:"flex", flexDirection:"column" }}>
        {mobile && <Topbar onMenu={()=>setMenu(true)}/>}
        <main style={{ flex:1, padding: mobile?"18px 16px":"32px 30px", width:"100%" }}>
          <Page carteira={carteira} setCarteira={setCarteira} onNav={setPage} config={config} setConfig={setConfig} marketData={marketData}/>
        </main>
        <footer style={{ padding:"14px 30px", borderTop:`1px solid ${C.border}`, fontSize:11, color:C.muted, display:"flex", justifyContent:"space-between" }}>
          <span>Bom Dia com Dividendos · B3 · {user?.email}</span>
          <span>Fontes: PlayInvest · Meus Dividendos · Guia do Investidor</span>
        </footer>
      </div>
    </>
  );
}
