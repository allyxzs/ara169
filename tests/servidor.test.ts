// servidor.test.ts — API JSON em 127.0.0.1, porta efêmera.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor, PORTA_PADRAO } from "../src/servidor.ts";
import { executarDemo } from "../src/demo.ts";

let servidor: Server;
let base: string;

async function chamar(caminho: string, metodo = "GET", corpo?: unknown) {
  const r = await fetch(`${base}${caminho}`, {
    method: metodo,
    headers: { "content-type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  return { status: r.status, dados: (await r.json().catch(() => ({}))) as Record<string, any> };
}

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

test("porta padrão é 1690", () => {
  assert.equal(PORTA_PADRAO, 1690);
});

test("GET / serve o quadro da equipe sem CDN", async () => {
  const r = await fetch(`${base}/`);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /Trabalho em Equipe/);
  assert.match(html, /Quadro da equipe/);
  assert.match(html, /matriz RACI/);
  assert.match(html, /Login social/);
  assert.match(html, /WIP 4\/3/);
  assert.doesNotMatch(html, /https?:\/\/(?!127\.0\.0\.1)/);
});

test("health no formato exato e demo com placar", async () => {
  const health = await chamar("/api/health");
  assert.equal(health.status, 200);
  assert.deepEqual(health.dados, { ok: true, agente: "ara169", porta: 1690 });
  const demo = await chamar("/api/demo");
  assert.equal(demo.status, 200);
  assert.equal(demo.dados.analise.placar.cartoes, 11);
  assert.equal(demo.dados.analise.placar.problemasRaci, 1);
  assert.equal(demo.dados.equipe.nome, "Equipe Farol");
});

test("POST /api/analisar recalcula RACI, quadro e acordo", async () => {
  const equipe = JSON.parse(JSON.stringify(executarDemo().equipe));
  // Corrige o problema da demo: Diego vira o A de "Documentar a API".
  equipe.tarefas.find((t: any) => t.id === "documentar-api").atribuicoes.diego = ["A"];
  const r = await chamar("/api/analisar", "POST", equipe);
  assert.equal(r.status, 200);
  assert.equal(r.dados.analise.placar.problemasRaci, 0);
  assert.match(r.dados.analise.acordo, /ACORDO DE EQUIPE — Equipe Farol/);
});

test("POST inválido vira 400 com erro claro; rota errada vira 404/405", async () => {
  const ruim = await chamar("/api/analisar", "POST", { pessoas: [] });
  assert.equal(ruim.status, 400);
  assert.equal(ruim.dados.ok, false);
  assert.match(ruim.dados.erro, /pelo menos uma pessoa/);
  assert.equal((await chamar("/api/analisar")).status, 405);
  assert.equal((await chamar("/api/nada")).status, 404);
});
