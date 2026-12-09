import {numeroBR,parseInsiders,parseFundamentus,parseDividendos,parseAnuncios,decodificar,valorDoRotulo,textos} from './bom-dia-proxy.js';
const eq=(a,b,m)=>{const A=JSON.stringify(a),B=JSON.stringify(b); console.log(A===B?"ok  ":"FALHA", m, A===B?"":`${A} != ${B}`);};

eq(numeroBR("-212.240"),-212240,"milhar negativo");
eq(numeroBR("42,71"),42.71,"decimal virgula");
eq(numeroBR("8,1%"),8.1,"percentual");
eq(numeroBR("1.0561"),1.0561,"decimal com ponto");
eq(numeroBR("-9.065.650"),-9065650,"milhoes");
eq(numeroBR("R$ 1.056,10"),1056.10,"reais");
eq(numeroBR("Download"),null,"texto");
eq(numeroBR("0"),0,"zero");

const ins=`<table><tr><th>Data</th><th>Quantidade</th><th>Valor (R$)</th><th>Preço Médio</th><th>Formulário</th></tr>
<tr><td>01/07/2026</td><td>-212.240</td><td>-9.065.650</td><td>42,71</td><td><a href="x">Download</a></td></tr>
<tr><td>01/06/2026</td><td>0</td><td>0</td><td>0,00</td><td>Download</td></tr>
<tr><td>01/05/2026</td><td>50.000</td><td>2.000.000</td><td>40,00</td><td>Download</td></tr></table>`;
const pi=parseInsiders(ins);
eq(pi.movimentacoes.length,3,"3 linhas de insiders");
eq(pi.movimentacoes[0],{data:"01/07/2026",qtd:-212240,valor:-9065650,preco:42.71},"linha 1");
eq(pi.trend,"venda","tendencia venda");
eq(parseInsiders("<table><tr><td>nada</td></tr></table>").movimentacoes.length,0,"tabela sem datas");

const det=`<table><tr><td class="label"><span class="help">?</span><span class="txt">Cotação</span></td>
<td class="data destaque"><span class="txt">38,60</span></td></tr>
<tr><td><span>?</span><span>Empresa</span></td><td><span>TAESA UNT</span></td>
<td><span>?</span><span>Div. Yield</span></td><td><span>8,1%</span></td></tr>
<tr><td><span>Setor</span></td><td><a href="x">Energia Elétrica</a></td>
<td><span>Subsetor</span></td><td><a href="y">Energia Elétrica</a></td></tr>
<tr><td><span>P/L</span></td><td><span>8,08</span></td><td><span>P/VP</span></td><td><span>1,62</span></td></tr>
<tr><td><span>LPA</span></td><td><span>4,78</span></td><td><span>ROE</span></td><td><span>20,0%</span></td></tr></table>`;
eq(parseFundamentus(det),{preco:38.6,dy:8.1,pl:8.08,pvp:1.62,lpa:4.78,roe:20,empresa:"TAESA UNT",setor:"Energia Elétrica",subsetor:"Energia Elétrica"},"fundamentus completo");

// mesma página em ISO-8859-1
const bytes=Uint8Array.from(Buffer.from(det,'latin1'));
eq(parseFundamentus(decodificar(bytes.buffer)).preco,38.6,"latin-1 decodificado");
eq(decodificar(Uint8Array.from(Buffer.from(det,'utf8')).buffer).includes("Cotação"),true,"utf-8 decodificado");

const div=`<table><tr><th>Data Com</th><th>Valor</th><th>Pagamento</th><th>Tipo</th></tr>
<tr><td>16/11/2026</td><td>1,0561</td><td>27/01/2027</td><td>DIV</td></tr>
<tr><td>03/05/2023</td><td>0,0756</td><td></td><td>DIV</td></tr></table>`;
eq(parseDividendos(div)[0],{dataCom:"16/11/2026",valor:1.0561,pagamento:"27/01/2027",tipo:"DIV"},"dividendos linha 1");
eq(parseDividendos(div).length,2,"dividendos 2 linhas");

const anu=`<table><tr><td><a href="/x">RADL3</a></td><td>JCP</td><td>R$ 0,0948</td></tr></table>`;
eq(parseAnuncios(anu),[{ticker:"RADL3",tipo:"JCP",valor:"R$ 0,0948"}],"anuncios");

// o rótulo e o valor podem vir separados por "/" ou outro símbolo
const sep=`<table><tr><td><span>?</span><span>Empresa</span></td><td><span>/</span><span>TAESA UNT</span></td></tr>
<tr><td><span>Cotação</span></td><td><span>38,60</span></td></tr></table>`;
eq(valorDoRotulo(textos(sep),"Empresa"),"TAESA UNT","valor depois de separador");
eq(parseFundamentus(sep).preco,38.6,"preco com separador");
