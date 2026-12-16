// equipe.test.ts — núcleo: RACI, kanban/WIP, entregas, acordo, validação.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analisarEquipe,
  analisarQuadro,
  analisarRaci,
  gerarAcordo,
  validarEquipe,
  ErroEquipe,
} from "../src/equipe.ts";
import { EQUIPE_DEMO } from "../src/demo.ts";

function base(extra: Record<string, unknown> = {}) {
  return validarEquipe({
    nome: "Equipe Teste",
    dataReferencia: "2026-12-16",
    limiteSobrecarga: 2,
    pessoas: [
      { id: "ana", nome: "Ana", funcao: "produto" },
      { id: "bob", nome: "Bob", funcao: "dev" },
    ],
    tarefas: [{ id: "t1", titulo: "Fazer a coisa", atribuicoes: { bob: ["R"], ana: ["A"] } }],
    colunas: [
      { id: "fazendo", nome: "Fazendo", wip: 1 },
      { id: "feito", nome: "Feito", wip: null, concluida: true },
    ],
    cartoes: [],
    ...extra,
  });
}

test("RACI válido: um A, um R, sem problemas nem alertas", () => {
  const raci = analisarRaci(base());
  assert.equal(raci.valido, true);
  assert.deepEqual(raci.problemas, []);
  assert.deepEqual(raci.alertas, []);
  assert.equal(raci.linhas[0].porPapel.R[0], "Bob");
  assert.equal(raci.linhas[0].porPapel.A[0], "Ana");
});

test("RACI sem A e sem R gera os dois problemas", () => {
  const equipe = base({
    tarefas: [{ id: "t1", titulo: "Órfã", atribuicoes: { ana: ["I"], bob: ["C"] } }],
  });
  const raci = analisarRaci(equipe);
  assert.equal(raci.valido, false);
  assert.equal(raci.problemas.length, 2);
  assert.match(raci.problemas[0], /sem A/);
  assert.match(raci.problemas[1], /sem R/);
});

test("RACI com dois A é problema e nomeia os dois", () => {
  const equipe = base({
    tarefas: [{ id: "t1", titulo: "Disputada", atribuicoes: { ana: ["A"], bob: ["A", "R"] } }],
  });
  const raci = analisarRaci(equipe);
  assert.equal(raci.problemas.length, 1);
  assert.match(raci.problemas[0], /2 pessoas como A \(Ana, Bob\)/);
});

test("sobrecarga: carga R+A acima do limite alerta; C/I não pesam", () => {
  const equipe = base({
    tarefas: [
      { id: "t1", titulo: "Um", atribuicoes: { ana: ["A", "R"], bob: ["C", "I"] } },
      { id: "t2", titulo: "Dois", atribuicoes: { ana: ["A"], bob: ["R"] } },
    ],
  });
  const raci = analisarRaci(equipe);
  const ana = raci.carga.find((c) => c.pessoa === "ana")!;
  assert.equal(ana.carga, 3);
  assert.equal(ana.sobrecarregada, true);
  assert.match(raci.alertas[0], /Ana está sobrecarregada: 3 papéis R\+A \(limite 2\)/);
  assert.equal(raci.carga.find((c) => c.pessoa === "bob")!.sobrecarregada, false);
});

test("pessoa fora da matriz e pessoa desconhecida são sinalizadas", () => {
  const equipe = base({
    pessoas: [
      { id: "ana", nome: "Ana", funcao: "produto" },
      { id: "bob", nome: "Bob", funcao: "dev" },
      { id: "zoe", nome: "Zoe", funcao: "design" },
    ],
    tarefas: [{ id: "t1", titulo: "X", atribuicoes: { bob: ["R"], ana: ["A"], fantasma: ["I"] } }],
  });
  const raci = analisarRaci(equipe);
  assert.match(raci.problemas[0], /pessoa desconhecida.*fantasma/);
  assert.ok(raci.alertas.some((a) => a.includes("Zoe não aparece")));
});

test("kanban: WIP estourado, atraso por data de referência, concluído não atrasa", () => {
  const equipe = base({
    cartoes: [
      { id: "c1", titulo: "Atrasado", responsavel: "bob", coluna: "fazendo", prazo: "2026-12-13" },
      { id: "c2", titulo: "No prazo", responsavel: "ana", coluna: "fazendo", prazo: "2026-12-20" },
      { id: "c3", titulo: "Entregue tarde", responsavel: "bob", coluna: "feito", prazo: "2026-12-01" },
    ],
  });
  const quadro = analisarQuadro(equipe);
  assert.equal(quadro.colunas[0].excedeWip, true);
  assert.equal(quadro.colunas[0].excesso, 1);
  assert.match(quadro.alertas[0], /coluna "Fazendo" acima do WIP: 2 cartões \(limite 1\)/);
  assert.equal(quadro.atrasados.length, 1);
  assert.equal(quadro.atrasados[0].titulo, "Atrasado");
  assert.equal(quadro.atrasados[0].diasAtraso, 3);
  assert.equal(quadro.concluidos, 1);
  assert.equal(quadro.percentualConcluido, 33);
});

test("entregas por pessoa: abertos, concluídos, atrasados, alta prioridade", () => {
  const equipe = base({
    cartoes: [
      { id: "c1", titulo: "Urgente atrasado", responsavel: "bob", coluna: "fazendo", prazo: "2026-12-10", prioridade: "alta" },
      { id: "c2", titulo: "Feito", responsavel: "bob", coluna: "feito", prazo: "2026-12-10", prioridade: "alta" },
    ],
  });
  const bob = analisarQuadro(equipe).porPessoa.find((p) => p.pessoa === "bob")!;
  assert.deepEqual(
    { abertos: bob.abertos, concluidos: bob.concluidos, atrasados: bob.atrasados, alta: bob.altaPrioridade },
    { abertos: 1, concluidos: 1, atrasados: 1, alta: 1 },
  );
});

test("cartão sem prazo e responsável desconhecido viram alerta", () => {
  const equipe = base({
    cartoes: [{ id: "c1", titulo: "Solto", responsavel: "ninguem", coluna: "fazendo", prazo: null }],
  });
  const alertas = analisarQuadro(equipe).alertas.join("\n");
  assert.match(alertas, /responsável desconhecido \(ninguem\)/);
  assert.match(alertas, /sem prazo definido/);
});

test("acordo: texto estruturado com comunicação, reuniões, RACI, WIP e pronto", () => {
  const acordo = gerarAcordo(EQUIPE_DEMO);
  assert.match(acordo, /ACORDO DE EQUIPE — Equipe Farol/);
  assert.match(acordo, /1\. COMUNICAÇÃO/);
  assert.match(acordo, /#equipe-farol/);
  assert.match(acordo, /2\. REUNIÕES/);
  assert.match(acordo, /3\. PAPÉIS \(RACI\)/);
  assert.match(acordo, /Fazendo: no máximo 3 cartões por vez \(WIP\)/);
  assert.match(acordo, /5\. DEFINIÇÃO DE PRONTO/);
  assert.match(acordo, /quem quebra a release paga o café/);
});

test("análise completa da demo bate com o placar esperado", () => {
  const analise = analisarEquipe(EQUIPE_DEMO);
  assert.deepEqual(analise.placar, {
    pessoas: 5,
    tarefas: 6,
    cartoes: 11,
    concluidos: 3,
    percentualConcluido: 27,
    atrasados: 2,
    problemasRaci: 1,
    alertas: 2,
  });
  assert.equal(analise.quadro.atrasados[0].titulo, "Fila de e-mails");
  assert.equal(analise.quadro.atrasados[0].diasAtraso, 3);
});

test("validação rejeita papel inválido, coluna inexistente e data ruim", () => {
  assert.throws(
    () => base({ tarefas: [{ id: "t", titulo: "T", atribuicoes: { ana: ["X"] } }] }),
    ErroEquipe,
  );
  assert.throws(
    () =>
      base({
        cartoes: [{ id: "c", titulo: "C", responsavel: "ana", coluna: "limbo", prazo: null }],
      }),
    /coluna que não existe/,
  );
  assert.throws(() => base({ dataReferencia: "16/12/2026" }), /AAAA-MM-DD/);
  assert.throws(() => validarEquipe({ pessoas: [] }), /pelo menos uma pessoa/);
  assert.throws(() => validarEquipe("não é objeto"), ErroEquipe);
});

test("validação aplica padrões sensatos do acordo", () => {
  const equipe = base();
  assert.equal(equipe.acordo.tempoRespostaHoras, 4);
  assert.match(gerarAcordo(equipe), /DEFINIÇÃO DE PRONTO/);
});
