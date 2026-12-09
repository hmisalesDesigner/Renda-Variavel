// Trecho para o Cloudflare Worker "bom-dia-proxy": rota /insiders (Fundamentus).
// Ainda NÃO testado contra a página real: depois de publicar, confira com
//   https://bom-dia-proxy.hmisales.workers.dev/insiders?ticker=TAEE11
//
// Uso dentro do fetch handler do Worker:
//   if (url.pathname === "/insiders") return insidersFundamentus(url.searchParams.get("ticker"), ctx);
//
// Resposta: {ticker, movimentacoes:[{data:"01/07/2026", qtd:-212240, valor:-9065650, preco:42.71}]}
// (cada linha é o saldo líquido do mês; qtd negativa = venda líquida)

const CORS = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json; charset=utf-8" };
const num = (s) => parseFloat(String(s).replace(/\./g, "").replace(",", ".")) || 0;

export async function insidersFundamentus(ticker, ctx) {
  ticker = String(ticker || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!ticker) return new Response(JSON.stringify({ error: "ticker" }), { status: 400, headers: CORS });

  const alvo = `https://www.fundamentus.com.br/insiders.php?papel=${ticker}&tipo=1`;
  const cache = caches.default;
  const chave = new Request(alvo);
  let resp = await cache.match(chave);
  if (!resp) {
    const r = await fetch(alvo, { headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "pt-BR" } });
    if (!r.ok) return new Response(JSON.stringify({ ticker, movimentacoes: [] }), { headers: CORS });
    // A página é ISO-8859-1
    const html = new TextDecoder("iso-8859-1").decode(await r.arrayBuffer());
    const movimentacoes = [];
    for (const tr of html.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
      const cel = (tr.match(/<td[\s\S]*?<\/td>/gi) || []).map((c) => c.replace(/<[^>]+>/g, "").trim());
      if (cel.length >= 4 && /^\d{2}\/\d{2}\/\d{4}$/.test(cel[0])) {
        movimentacoes.push({ data: cel[0], qtd: num(cel[1]), valor: num(cel[2]), preco: num(cel[3]) });
      }
    }
    resp = new Response(JSON.stringify({ ticker, movimentacoes }), {
      headers: { ...CORS, "Cache-Control": "public, max-age=21600" }, // 6 horas
    });
    ctx.waitUntil(cache.put(chave, resp.clone()));
  }
  return resp;
}
