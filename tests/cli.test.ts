// cli.test.ts — comandos de verdade via processo filho.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const bin = join(raiz, "bin", "ara169");

function rodar(...args: string[]): string {
  return execFileSync(bin, args, { cwd: raiz, encoding: "utf8" });
}

test("--version e help", () => {
  assert.match(rodar("--version"), /^ara169 1\.0\.0/);
  assert.match(rodar("help"), /Trabalho em Equipe/);
  assert.match(rodar("help"), /analisar exemplo\/equipe\.json/);
});

test("demo e demo --json", () => {
  assert.match(rodar("demo"), /Placar: 5 pessoas/);
  const dados = JSON.parse(rodar("demo", "--json"));
  assert.equal(dados.ok, true);
  assert.equal(dados.analise.placar.atrasados, 2);
});

test("analisar o exemplo e gerar o acordo", () => {
  const saida = rodar("analisar", "exemplo/equipe.json");
  assert.match(saida, /Equipe Ponte — referência 2026-12-16/);
  assert.match(saida, /0 problema\(s\) de RACI/);
  assert.match(saida, /Entregas por pessoa:/);
  const acordo = rodar("acordo", "exemplo/equipe.json");
  assert.match(acordo, /ACORDO DE EQUIPE — Equipe Ponte/);
  assert.match(acordo, /#equipe-ponte/);
});

test("grafico imprime SVG; arquivo inexistente falha com erro claro", () => {
  assert.match(rodar("grafico"), /^<svg /);
  assert.throws(
    () => execFileSync(bin, ["analisar", "nao-existe.json"], { cwd: raiz, encoding: "utf8" }),
    (erro: any) => /não consegui ler o arquivo/.test(String(erro.stderr)),
  );
});
