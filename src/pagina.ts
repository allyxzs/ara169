// pagina.ts — a sala da equipe do ARA 169: escuro verde-azulado,
// vidro fosco, neon ciano. O herói é o quadro kanban da equipe em
// colunas de vidro; abaixo, a matriz RACI clicável (clique numa célula
// para girar — → R → A → C → I → R+A) com validação ao vivo, e o
// gerador de acordo de equipe. Sem CDN, sem fonte externa, sem rede:
// tudo nesta página, servida só em 127.0.0.1.

import type { ResultadoDemo } from "./demo.ts";

function esc(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function paginaHtml(demo: ResultadoDemo): string {
  const { equipe, analise } = demo;
  const p = analise.placar;
  const jsonSeguro = JSON.stringify(equipe).replaceAll("</", "<\\/");

  const colunasHtml = analise.quadro.colunas
    .map((coluna) => {
      const cartoes = coluna.cartoes
        .map(
          (c) => `<article class="cartao${c.atrasado ? " atrasado" : ""}">
            <div class="cartao-topo"><span class="prioridade ${c.prioridade}">${c.prioridade}</span>${
              c.atrasado ? `<span class="selo-atraso">${c.diasAtraso}d de atraso</span>` : ""
            }</div>
            <h4>${esc(c.titulo)}</h4>
            <p><span class="avatar">${esc(c.responsavelNome.slice(0, 1))}</span> ${esc(c.responsavelNome)}${
              c.prazo ? ` · prazo ${esc(c.prazo)}` : ""
            }</p>
          </article>`,
        )
        .join("");
      const wip =
        coluna.wip === null
          ? `<span class="wip ok">sem limite</span>`
          : `<span class="wip${coluna.excedeWip ? " estourou" : " ok"}">WIP ${coluna.total}/${coluna.wip}</span>`;
      return `<section class="coluna${coluna.excedeWip ? " estourou" : ""}">
        <header><h3>${esc(coluna.nome)}</h3>${wip}</header>
        ${cartoes || '<p class="vazia">nenhum cartão</p>'}
      </section>`;
    })
    .join("");

  const cabecalhoRaci = equipe.pessoas
    .map((pessoa) => `<th>${esc(pessoa.nome)}<small>${esc(pessoa.funcao)}</small></th>`)
    .join("");
  const linhasRaci = equipe.tarefas
    .map((tarefa) => {
      const celulas = equipe.pessoas
        .map((pessoa) => {
          const papeis = (tarefa.atribuicoes[pessoa.id] ?? []).join("");
          return `<td><button type="button" class="celula papel-${papeis || "vazio"}" data-tarefa="${esc(tarefa.id)}" data-pessoa="${esc(pessoa.id)}" data-valor="${esc(papeis)}" title="clique para girar o papel">${esc(papeis || "—")}</button></td>`;
        })
        .join("");
      return `<tr><th class="tarefa">${esc(tarefa.titulo)}</th>${celulas}</tr>`;
    })
    .join("");

  const cargaHtml = analise.raci.carga
    .map(
      (c) => `<div class="carga${c.sobrecarregada ? " sobre" : ""}">
        <span class="carga-nome">${esc(c.nome)}</span>
        <span class="carga-barra"><i style="width:${Math.min(100, c.carga * 18)}%"></i></span>
        <strong>${c.carga}</strong><small>R+A${c.sobrecarregada ? " · sobrecarregada" : ""}</small>
      </div>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 169 · Trabalho em Equipe</title>
<style>
  :root{--fundo:#02161c;--vidro:rgba(255,255,255,.055);--borda:rgba(34,211,238,.28);
    --ciano:#22d3ee;--ciano-claro:#a5f3fc;--texto:#ecfeff;--suave:#8fd8e8;
    --rosa:#fb7185;--amarelo:#facc15;--verde:#34d399}
  *{box-sizing:border-box}
  body{margin:0;font-family:Verdana,Geneva,sans-serif;color:var(--texto);
    background:radial-gradient(900px 500px at 12% -10%,rgba(34,211,238,.22),transparent 60%),
      radial-gradient(800px 480px at 95% 0%,rgba(45,212,191,.16),transparent 55%),
      linear-gradient(150deg,#04222b,#06303a 55%,var(--fundo));min-height:100vh}
  .wrap{max-width:1240px;margin:0 auto;padding:26px 22px 56px}
  header.topo{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between}
  .marca{display:flex;gap:14px;align-items:center}
  .logo{width:54px;height:54px;border-radius:16px;display:grid;place-items:center;font-weight:bold;
    background:linear-gradient(140deg,#0e7490,var(--ciano));color:#04222b;font-size:19px;
    box-shadow:0 0 26px rgba(34,211,238,.45)}
  h1{font-size:27px;margin:0} h1 small{display:block;font-size:13px;color:var(--suave);font-weight:normal;margin-top:3px}
  nav.pilulas{display:flex;gap:8px;flex-wrap:wrap}
  nav.pilulas a{color:var(--ciano-claro);text-decoration:none;border:1px solid var(--borda);
    padding:8px 16px;border-radius:999px;background:var(--vidro);font-size:13px}
  nav.pilulas a:hover{background:rgba(34,211,238,.18)}
  .placar{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;margin:24px 0}
  .numero{background:var(--vidro);border:1px solid var(--borda);border-radius:20px;padding:16px 18px;
    backdrop-filter:blur(8px)}
  .numero strong{font-size:38px;display:block;line-height:1;color:#fff;text-shadow:0 0 18px rgba(34,211,238,.55)}
  .numero span{color:var(--suave);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
  .numero.alerta strong{color:var(--rosa);text-shadow:0 0 18px rgba(251,113,133,.5)}
  h2{font-size:20px;margin:34px 0 6px} .sub{color:var(--suave);font-size:13px;margin:0 0 16px}
  .quadro{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;align-items:start}
  .coluna{background:var(--vidro);border:1px solid var(--borda);border-radius:22px;padding:16px;
    backdrop-filter:blur(10px);min-height:180px}
  .coluna.estourou{border-color:rgba(251,113,133,.65);box-shadow:0 0 22px rgba(251,113,133,.18) inset}
  .coluna header{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
  .coluna h3{margin:0;font-size:16px}
  .wip{font-size:11px;padding:4px 10px;border-radius:999px;border:1px solid var(--borda);color:var(--ciano-claro)}
  .wip.estourou{color:#fff;background:linear-gradient(120deg,#9f1239,var(--rosa));border-color:transparent;font-weight:bold}
  .cartao{background:linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,.03));
    border:1px solid rgba(165,243,252,.22);border-radius:16px;padding:12px 14px;margin-bottom:10px}
  .cartao.atrasado{border-color:rgba(251,113,133,.7)}
  .cartao h4{margin:7px 0 6px;font-size:15px}
  .cartao p{margin:0;color:var(--suave);font-size:12px;display:flex;align-items:center;gap:6px}
  .cartao-topo{display:flex;justify-content:space-between;align-items:center}
  .prioridade{font-size:10px;text-transform:uppercase;letter-spacing:.07em;padding:3px 9px;border-radius:999px;
    background:rgba(34,211,238,.16);color:var(--ciano-claro)}
  .prioridade.alta{background:rgba(250,204,21,.2);color:#fde68a}
  .selo-atraso{font-size:10px;font-weight:bold;color:#fff;background:#e11d48;padding:3px 9px;border-radius:999px}
  .avatar{width:22px;height:22px;border-radius:50%;display:inline-grid;place-items:center;font-size:11px;
    font-weight:bold;color:#04222b;background:linear-gradient(140deg,var(--verde),var(--ciano))}
  .vazia{color:var(--suave);font-size:13px}
  .painel{background:var(--vidro);border:1px solid var(--borda);border-radius:22px;padding:20px;
    backdrop-filter:blur(10px);overflow-x:auto}
  table.raci{border-collapse:separate;border-spacing:6px;width:100%}
  table.raci th{font-size:13px;color:var(--ciano-claro);padding:6px}
  table.raci th small{display:block;color:var(--suave);font-weight:normal;font-size:11px}
  table.raci th.tarefa{text-align:left;color:var(--texto);min-width:190px}
  .celula{width:64px;height:44px;border-radius:13px;border:1px solid rgba(165,243,252,.25);
    background:rgba(255,255,255,.04);color:var(--suave);font-size:16px;font-weight:bold;cursor:pointer}
  .celula:hover{border-color:var(--ciano)}
  .papel-R{background:linear-gradient(140deg,#0e7490,var(--ciano));color:#04222b;border-color:transparent}
  .papel-A{background:linear-gradient(140deg,#b45309,var(--amarelo));color:#451a03;border-color:transparent}
  .papel-C{background:rgba(52,211,153,.25);color:#a7f3d0}
  .papel-I{background:rgba(165,243,252,.14);color:var(--ciano-claro)}
  .papel-AR,.papel-RA{background:linear-gradient(140deg,var(--amarelo),var(--ciano));color:#04222b;border-color:transparent}
  .legenda{color:var(--suave);font-size:12px;margin-top:8px}
  #raci-alertas{margin-top:14px;font-size:13px}
  #raci-alertas .ok{color:var(--verde)}
  #raci-alertas li{color:#fecdd3;margin:4px 0}
  .cargas{display:grid;gap:8px;margin-top:16px}
  .carga{display:flex;align-items:center;gap:12px;font-size:13px}
  .carga-nome{width:70px}.carga small{color:var(--suave)}
  .carga.sobre small{color:var(--rosa);font-weight:bold}
  .carga-barra{flex:1;height:12px;border-radius:999px;background:rgba(255,255,255,.07);overflow:hidden}
  .carga-barra i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#0e7490,var(--ciano))}
  .carga.sobre .carga-barra i{background:linear-gradient(90deg,#9f1239,var(--rosa))}
  .acordo-grade{display:grid;grid-template-columns:minmax(260px,380px) 1fr;gap:16px;align-items:start}
  @media(max-width:820px){.acordo-grade{grid-template-columns:1fr}}
  label{display:block;font-size:12px;color:var(--suave);margin:12px 0 5px;text-transform:uppercase;letter-spacing:.06em}
  input,textarea{width:100%;background:rgba(2,22,28,.65);border:1px solid var(--borda);border-radius:12px;
    color:var(--texto);padding:10px 12px;font:inherit;font-size:14px}
  button.acao{margin-top:16px;background:linear-gradient(120deg,#0891b2,var(--ciano));color:#04222b;
    border:0;border-radius:999px;padding:11px 22px;font-weight:bold;cursor:pointer;font-size:14px}
  button.acao.secundario{background:transparent;color:var(--ciano-claro);border:1px solid var(--borda)}
  pre.acordo{white-space:pre-wrap;background:rgba(2,22,28,.65);border:1px solid var(--borda);
    border-radius:16px;padding:18px;font-size:13px;line-height:1.55;margin:0;min-height:200px}
  footer{color:var(--suave);font-size:12px;margin-top:40px;text-align:center}
</style>
</head>
<body>
<div class="wrap">
  <header class="topo">
    <div class="marca"><div class="logo">169</div>
      <h1>Trabalho em Equipe<small>${esc(equipe.nome)} · papéis, comunicação e entregas compartilhadas · referência ${esc(equipe.dataReferencia)}</small></h1>
    </div>
    <nav class="pilulas">
      <a href="#quadro">Quadro</a><a href="#raci">Papéis RACI</a><a href="#acordo">Acordo</a>
    </nav>
  </header>

  <section class="placar" aria-label="placar da equipe">
    <div class="numero"><strong>${p.pessoas}</strong><span>pessoas</span></div>
    <div class="numero"><strong>${p.cartoes}</strong><span>cartões</span></div>
    <div class="numero"><strong>${p.percentualConcluido}%</strong><span>concluído</span></div>
    <div class="numero${p.atrasados ? " alerta" : ""}"><strong>${p.atrasados}</strong><span>atrasados</span></div>
    <div class="numero${p.problemasRaci ? " alerta" : ""}"><strong id="num-problemas">${p.problemasRaci}</strong><span>problemas de RACI</span></div>
    <div class="numero${p.alertas ? " alerta" : ""}"><strong>${p.alertas}</strong><span>alertas</span></div>
  </section>

  <h2 id="quadro">Quadro da equipe</h2>
  <p class="sub">Quem está fazendo o quê, com prazo e limite de WIP por coluna. Coluna acima do WIP acende em rosa: termine antes de começar.</p>
  <section class="quadro">${colunasHtml}</section>

  <h2 id="raci">Papéis — matriz RACI</h2>
  <p class="sub">Clique numa célula para girar o papel (— → R → A → C → I → R+A). Regra da casa: exatamente um <b>A</b> por tarefa, pelo menos um <b>R</b>, e ninguém acima de ${equipe.limiteSobrecarga} papéis R+A.</p>
  <section class="painel">
    <table class="raci"><thead><tr><th class="tarefa">Tarefa</th>${cabecalhoRaci}</tr></thead>
    <tbody>${linhasRaci}</tbody></table>
    <p class="legenda"><b>R</b> faz · <b>A</b> responde pelo resultado · <b>C</b> é consultado antes · <b>I</b> só é informado depois.</p>
    <div id="raci-alertas" aria-live="polite"></div>
    <div class="cargas" id="cargas">${cargaHtml}</div>
  </section>

  <h2 id="acordo">Acordo de equipe</h2>
  <p class="sub">Ajuste as regras e gere o texto estruturado — ele nasce da mesma análise do servidor (POST /api/analisar), sem sair desta máquina.</p>
  <section class="acordo-grade">
    <div class="painel">
      <label for="f-canal">Canal principal</label>
      <input id="f-canal" value="${esc(equipe.acordo.canalPrincipal)}">
      <label for="f-horas">Resposta em até (horas úteis)</label>
      <input id="f-horas" type="number" min="1" value="${equipe.acordo.tempoRespostaHoras}">
      <label for="f-diaria">Reunião diária</label>
      <input id="f-diaria" value="${esc(equipe.acordo.reuniaoDiaria)}">
      <label for="f-semanal">Reunião semanal</label>
      <input id="f-semanal" value="${esc(equipe.acordo.reuniaoSemanal)}">
      <label for="f-pronto">Definição de pronto (um item por linha)</label>
      <textarea id="f-pronto" rows="4">${esc(equipe.acordo.definicaoDePronto.join("\n"))}</textarea>
      <button type="button" class="acao" id="btn-acordo">Gerar acordo</button>
      <button type="button" class="acao secundario" id="btn-copiar">Copiar texto</button>
    </div>
    <pre class="acordo" id="acordo-texto">${esc(analise.acordo)}</pre>
  </section>

  <footer>ARA 169 · local e privado — servidor só em 127.0.0.1, zero dependências, nenhum dado sai desta máquina.</footer>
</div>
<script>
const equipe = ${jsonSeguro};
const CICLO = ["", "R", "A", "C", "I", "RA"];
function normalizar(v){ return v.split("").sort().join(""); }
function validar(){
  const problemas = [], carga = {};
  equipe.pessoas.forEach(p => carga[p.id] = 0);
  document.querySelectorAll(".celula").forEach(c => {
    const v = c.dataset.valor;
    if (v.includes("R") || v.includes("A")) carga[c.dataset.pessoa] += (v.includes("R")?1:0) + (v.includes("A")?1:0);
  });
  equipe.tarefas.forEach(t => {
    let a = 0, r = 0;
    document.querySelectorAll('.celula[data-tarefa="' + t.id + '"]').forEach(c => {
      if (c.dataset.valor.includes("A")) a++;
      if (c.dataset.valor.includes("R")) r++;
    });
    if (a === 0) problemas.push('"' + t.titulo + '": sem A — ninguém responde pelo resultado');
    if (a > 1) problemas.push('"' + t.titulo + '": ' + a + ' pessoas como A — precisa ser exatamente uma');
    if (r === 0) problemas.push('"' + t.titulo + '": sem R — ninguém faz');
  });
  equipe.pessoas.forEach(p => {
    if (carga[p.id] > equipe.limiteSobrecarga)
      problemas.push(p.nome + " está sobrecarregada: " + carga[p.id] + " papéis R+A (limite " + equipe.limiteSobrecarga + ")");
  });
  const caixa = document.getElementById("raci-alertas");
  document.getElementById("num-problemas").textContent =
    problemas.filter(x => !x.includes("sobrecarregada")).length;
  caixa.innerHTML = problemas.length
    ? "<ul>" + problemas.map(x => "<li>" + x + "</li>").join("") + "</ul>"
    : '<p class="ok">Matriz saudável: um A por tarefa, R em tudo, ninguém sobrecarregado.</p>';
}
document.querySelectorAll(".celula").forEach(celula => {
  celula.addEventListener("click", () => {
    const atual = normalizar(celula.dataset.valor);
    const proximo = CICLO[(CICLO.indexOf(atual) + 1) % CICLO.length] || "";
    celula.dataset.valor = proximo;
    celula.textContent = proximo || "—";
    celula.className = "celula papel-" + (proximo || "vazio");
    validar();
  });
});
validar();
document.getElementById("btn-acordo").addEventListener("click", async () => {
  const corpo = JSON.parse(JSON.stringify(equipe));
  corpo.acordo.canalPrincipal = document.getElementById("f-canal").value;
  corpo.acordo.tempoRespostaHoras = Number(document.getElementById("f-horas").value) || 4;
  corpo.acordo.reuniaoDiaria = document.getElementById("f-diaria").value;
  corpo.acordo.reuniaoSemanal = document.getElementById("f-semanal").value;
  corpo.acordo.definicaoDePronto = document.getElementById("f-pronto").value
    .split("\\n").map(s => s.trim()).filter(Boolean);
  const r = await fetch("/api/analisar", {method:"POST",
    headers:{"content-type":"application/json"}, body: JSON.stringify(corpo)});
  const dados = await r.json();
  document.getElementById("acordo-texto").textContent =
    dados.ok ? dados.analise.acordo : "Erro: " + dados.erro;
});
document.getElementById("btn-copiar").addEventListener("click", async () => {
  await navigator.clipboard.writeText(document.getElementById("acordo-texto").textContent);
});
</script>
</body>
</html>
`;
}
