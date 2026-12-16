// demo.test.ts — demo e gráfico determinísticos, byte a byte.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { executarDemo, relatorioDemo } from "../src/demo.ts";
import { gerarGrafico } from "../src/grafico.ts";

test("demo é determinística e offline (data fixa)", () => {
  const a = relatorioDemo(executarDemo());
  const b = relatorioDemo(executarDemo());
  assert.equal(a, b);
  assert.match(a, /Equipe Farol \(referência 2026-12-16\)/);
  assert.match(a, /Placar: 5 pessoas · 6 tarefas RACI · 11 cartões · 3 concluídos \(27%\) · 2 atrasados · 1 problema\(s\) de RACI · 2 alerta\(s\)/);
  assert.match(a, /"Documentar a API": sem A/);
  assert.match(a, /Ana está sobrecarregada: 5 papéis R\+A \(limite 3\)/);
  assert.match(a, /coluna "Fazendo" acima do WIP/);
});

test("grafico é determinístico e bate com assets/grafico.svg", () => {
  const svg = gerarGrafico();
  assert.equal(svg, gerarGrafico());
  assert.match(svg, /^<svg /);
  assert.match(svg, /ARA 169 · Trabalho em Equipe/);
  assert.match(svg, /CARTÕES POR COLUNA/);
  assert.match(svg, /CARGA R\+A POR PESSOA/);
  const emDisco = readFileSync(new URL("../assets/grafico.svg", import.meta.url), "utf8");
  assert.equal(svg, emDisco);
});
