// ═══════════════════════════════════════════════════════════════════════════
// Worker "bom-dia-proxy" (Cloudflare) — ponte entre o site e os sites de dados.
//
// Para publicar: Cloudflare → Workers & Pages → bom-dia-proxy → Edit code,
// apague tudo, cole este arquivo e clique em Deploy.
//
// Rotas:
//   /dividendos?ticker=TAEE11   histórico de proventos (PlayInvest)
//   /insiders?ticker=ITUB4      saldo mensal de insiders (Fundamentus)
//   /fundamentus?ticker=TAEE11  cotação, indicadores e setor (Fundamentus)
//   /anuncios                   últimos proventos anunciados (PlayInvest)
//   /agenda?mes=dezembro&ano=2026   agenda do mês (PlayInvest)
// ═══════════════════════════════════════════════════════════════════════════

const ALLOWED_ORIGINS = [
  "https://hmisalesdesigner.github.io",
  "http://localhost:5173",
  "http://localhost:4173",
];

const CORS_HEADERS = (origin, maxAge = 0) => ({
  "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store",
});

const UA = { "User-Agent": "Mozilla/5.0", "Accept-Language": "pt-BR" };

// ─── utilidades ────────────────────────────────────────────────────────────

// O Fundamentus responde em ISO-8859-1 e o PlayInvest em UTF-8.
// Tenta UTF-8 e, se os bytes não forem UTF-8 válido, cai para ISO-8859-1.
export function decodificar(buffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder("iso-8859-1").decode(buffer);
  }
}

const semAcento = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");

// "-212.240" -> -212240 ; "42,71" -> 42.71 ; "8,1%" -> 8.1 ; "" -> null
// Sem vírgula, um ponto seguido de 3 dígitos é separador de milhar ("212.240");
// qualquer outro número de dígitos é decimal ("1.0561").
export function numeroBR(txt) {
  if (txt == null) return null;
  let s = String(txt).replace(/[R$\s%]/g, "");
  if (s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else {
    const partes = s.split(".");
    const ultima = partes.length > 1 ? partes[partes.length - 1] : "";
    s = (partes.length > 1 && ultima.length === 3) ? partes.join("") : s;
  }
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  return parseFloat(s);
}

// Transforma o HTML numa lista de textos (o que sobra entre as tags).
export function textos(html) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .split(/<[^>]*>/)
    .map((t) => t.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim())
    .filter(Boolean);
}

// Acha um rótulo na lista e devolve o texto seguinte (o valor na tabela).
export function valorDoRotulo(lista, rotulo) {
  const alvo = semAcento(rotulo).toLowerCase();
  for (let i = 0; i < lista.length - 1; i++) {
    if (semAcento(lista[i]).toLowerCase() === alvo) {
      // pula separadores como "?", "/" e "·" até o primeiro texto de verdade
      for (let j = i + 1; j < Math.min(i + 4, lista.length); j++) {
        if (/[\p{L}\p{N}]/u.test(lista[j])) return lista[j];
      }
    }
  }
  return null;
}

// Linhas de uma tabela HTML, já sem tags.
export function linhasTabela(html) {
  return (html.match(/<tr[\s\S]*?<\/tr>/gi) || []).map((tr) =>
    (tr.match(/<t[dh][\s\S]*?<\/t[dh]>/gi) || []).map((c) =>
      c.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim()
    )
  );
}

async function baixar(url) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} em ${url}`);
  return decodificar(await r.arrayBuffer());
}

// ─── parsers (exportados para teste) ───────────────────────────────────────

// Fundamentus → insiders.php. Cada linha é o saldo do mês:
// Data | Quantidade | Valor (R$) | Preço Médio | Formulário
export function parseInsiders(html) {
  const movimentacoes = [];
  for (const cel of linhasTabela(html)) {
    if (cel.length >= 4 && /^\d{2}\/\d{2}\/\d{4}$/.test(cel[0])) {
      movimentacoes.push({
        data: cel[0],
        qtd: numeroBR(cel[1]) ?? 0,
        valor: numeroBR(cel[2]) ?? 0,
        preco: numeroBR(cel[3]) ?? 0,
      });
    }
  }
  // tendência pelos 3 meses mais recentes (a página vem do mais novo para o mais antigo)
  const saldo = movimentacoes.slice(0, 3).reduce((s, m) => s + m.qtd, 0);
  return { trend: saldo > 0 ? "compra" : saldo < 0 ? "venda" : "neutro", movimentacoes };
}

// Fundamentus → detalhes.php
export function parseFundamentus(html) {
  const t = textos(html);
  const n = (rot) => numeroBR(valorDoRotulo(t, rot));
  return {
    preco: n("Cotação"),
    dy: n("Div. Yield"),
    pl: n("P/L"),
    pvp: n("P/VP"),
    lpa: n("LPA"),
    roe: n("ROE"),
    empresa: valorDoRotulo(t, "Empresa"),
    setor: valorDoRotulo(t, "Setor"),
    subsetor: valorDoRotulo(t, "Subsetor"),
  };
}

// PlayInvest → /dividendos/<ticker>
// Data-com | Valor | Pagamento | Tipo
export function parseDividendos(html) {
  const historico = [];
  for (const cel of linhasTabela(html)) {
    if (cel.length >= 4 && /^\d{2}\/\d{2}\/\d{4}$/.test(cel[0])) {
      historico.push({
        dataCom: cel[0],
        valor: numeroBR(cel[1]) ?? 0,
        pagamento: cel[2],
        tipo: cel[3],
      });
    }
  }
  return historico.slice(0, 36);
}

// PlayInvest → home
export function parseAnuncios(html) {
  const proventos = [];
  for (const tr of html.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
    const ticker = tr.match(/>([A-Z]{4}\d{1,2})</)?.[1];
    const cel = (tr.match(/<td[\s\S]*?<\/td>/gi) || []).map((c) =>
      c.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim()
    );
    if (ticker && cel.length >= 3) proventos.push({ ticker, tipo: cel[1], valor: cel[2] });
  }
  return proventos.slice(0, 15);
}

// ─── rotas ─────────────────────────────────────────────────────────────────

const ROTAS = {
  "/insiders": { precisaTicker: true, cache: 21600, async carregar(t) {
    // tipo=1: controladores, conselho de administração, diretoria e conselho fiscal
    const html = await baixar(`https://www.fundamentus.com.br/insiders.php?papel=${t}&tipo=1`);
    const { trend, movimentacoes } = parseInsiders(html);
    return { ticker: t, trend, movimentacoes: movimentacoes.slice(0, 24),
             fonte: `https://www.fundamentus.com.br/insiders.php?papel=${t}&tipo=1` };
  }},
  "/fundamentus": { precisaTicker: true, cache: 1800, async carregar(t) {
    const html = await baixar(`https://www.fundamentus.com.br/detalhes.php?papel=${t}`);
    return { ticker: t, ...parseFundamentus(html) };
  }},
  "/dividendos": { precisaTicker: true, cache: 21600, async carregar(t) {
    const html = await baixar(`https://playinvest.com.br/dividendos/${t.toLowerCase()}`);
    return { ticker: t, historico: parseDividendos(html) };
  }},
  "/anuncios": { cache: 1800, async carregar() {
    return { proventos: parseAnuncios(await baixar("https://playinvest.com.br/")) };
  }},
};

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);
    const ticker = (url.searchParams.get("ticker") || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS(origin) });
    }

    // A agenda do PlayInvest é montada por JavaScript no navegador, então não dá
    // para ler aqui. O painel usa /dividendos no lugar dela.
    if (url.pathname === "/agenda") {
      return new Response(JSON.stringify({
        mes: url.searchParams.get("mes"), ano: url.searchParams.get("ano"), proventos: [],
        aviso: "A agenda do PlayInvest só carrega no navegador. Use /dividendos?ticker=",
      }), { headers: CORS_HEADERS(origin, 3600) });
    }

    const rota = ROTAS[url.pathname];
    if (!rota) {
      return new Response(JSON.stringify({
        error: "Rota não encontrada",
        rotas: ["/dividendos?ticker=TAEE11", "/insiders?ticker=ITUB4", "/fundamentus?ticker=TAEE11", "/anuncios"],
      }), { status: 404, headers: CORS_HEADERS(origin) });
    }
    if (rota.precisaTicker && !ticker) {
      return new Response(JSON.stringify({ error: "Informe ?ticker=" }), { status: 400, headers: CORS_HEADERS(origin) });
    }

    // Cache na borda, para não bater nos sites a cada visita
    const chave = new Request(`${url.origin}${url.pathname}?ticker=${ticker}`);
    const cache = caches.default;
    const guardado = await cache.match(chave);
    if (guardado) {
      const r = new Response(guardado.body, guardado);
      for (const [k, v] of Object.entries(CORS_HEADERS(origin, rota.cache))) r.headers.set(k, v);
      return r;
    }

    try {
      const dados = await rota.carregar(ticker);
      const resposta = new Response(JSON.stringify(dados), { headers: CORS_HEADERS(origin, rota.cache) });
      ctx.waitUntil(cache.put(chave, resposta.clone()));
      return resposta;
    } catch (err) {
      // erro não entra no cache: na próxima visita tenta de novo
      return new Response(JSON.stringify({ ticker, error: String(err.message || err) }), {
        status: 502, headers: CORS_HEADERS(origin),
      });
    }
  },
};
