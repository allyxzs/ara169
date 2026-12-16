// demo.ts — demonstração determinística e offline do ARA 169.
// Equipe fictícia fixa, data de referência fixa (2026-12-16): a mesma
// saída byte a byte em qualquer máquina, sem relógio e sem rede.
// De propósito a demo tem um problema de RACI (tarefa sem A), uma
// pessoa sobrecarregada, uma coluna acima do WIP e dois atrasos —
// é exatamente o que a ferramenta existe para enxergar.

import { analisarEquipe, validarEquipe } from "./equipe.ts";
import type { Analise, Equipe } from "./equipe.ts";

export const EQUIPE_DEMO: Equipe = validarEquipe({
  nome: "Equipe Farol",
  dataReferencia: "2026-12-16",
  limiteSobrecarga: 3,
  pessoas: [
    { id: "ana", nome: "Ana", funcao: "produto" },
    { id: "bruno", nome: "Bruno", funcao: "desenvolvimento" },
    { id: "carla", nome: "Carla", funcao: "design" },
    { id: "diego", nome: "Diego", funcao: "desenvolvimento" },
    { id: "elisa", nome: "Elisa", funcao: "qualidade e suporte" },
  ],
  tarefas: [
    {
      id: "priorizar-backlog",
      titulo: "Priorizar o backlog",
      atribuicoes: { ana: ["A", "R"], bruno: ["C"], carla: ["C"], elisa: ["I"] },
    },
    {
      id: "implementar-login",
      titulo: "Implementar o login",
      atribuicoes: { bruno: ["R"], diego: ["R"], ana: ["A"], elisa: ["C"] },
    },
    {
      id: "revisar-prototipo",
      titulo: "Revisar o protótipo",
      atribuicoes: { carla: ["R"], ana: ["A"], bruno: ["I"] },
    },
    {
      id: "publicar-release",
      titulo: "Publicar a release",
      atribuicoes: { diego: ["R"], elisa: ["R"], ana: ["A"], carla: ["I"] },
    },
    {
      id: "responder-suporte",
      titulo: "Responder o suporte",
      atribuicoes: { elisa: ["R"], diego: ["A"], ana: ["I"] },
    },
    {
      id: "documentar-api",
      titulo: "Documentar a API",
      atribuicoes: { bruno: ["R"], diego: ["C"], elisa: ["I"] },
    },
  ],
  colunas: [
    { id: "a-fazer", nome: "A fazer", wip: 5 },
    { id: "fazendo", nome: "Fazendo", wip: 3 },
    { id: "revisao", nome: "Revisão", wip: 2 },
    { id: "concluido", nome: "Concluído", wip: null, concluida: true },
  ],
  cartoes: [
    { id: "c1", titulo: "Pesquisa com usuários", responsavel: "carla", coluna: "a-fazer", prazo: "2026-12-22", prioridade: "normal" },
    { id: "c2", titulo: "Estimar a migração", responsavel: "diego", coluna: "a-fazer", prazo: "2026-12-21", prioridade: "normal" },
    { id: "c3", titulo: "Login social", responsavel: "bruno", coluna: "fazendo", prazo: "2026-12-14", prioridade: "alta" },
    { id: "c4", titulo: "Tela de onboarding", responsavel: "carla", coluna: "fazendo", prazo: "2026-12-18", prioridade: "alta" },
    { id: "c5", titulo: "Fila de e-mails", responsavel: "diego", coluna: "fazendo", prazo: "2026-12-13", prioridade: "normal" },
    { id: "c6", titulo: "Roteiro de testes", responsavel: "elisa", coluna: "fazendo", prazo: "2026-12-19", prioridade: "normal" },
    { id: "c7", titulo: "Página de preços", responsavel: "carla", coluna: "revisao", prazo: "2026-12-17", prioridade: "normal" },
    { id: "c8", titulo: "Correção do relatório", responsavel: "bruno", coluna: "revisao", prazo: "2026-12-20", prioridade: "baixa" },
    { id: "c9", titulo: "Mapa de papéis", responsavel: "ana", coluna: "concluido", prazo: "2026-12-10", prioridade: "normal" },
    { id: "c10", titulo: "Ambiente de testes", responsavel: "diego", coluna: "concluido", prazo: "2026-12-11", prioridade: "normal" },
    { id: "c11", titulo: "Guia de boas-vindas", responsavel: "elisa", coluna: "concluido", prazo: "2026-12-09", prioridade: "baixa" },
  ],
  acordo: {
    canalPrincipal: "#equipe-farol",
    tempoRespostaHoras: 4,
    reuniaoDiaria: "09:30, 15 minutos, em pé",
    reuniaoSemanal: "segunda, 10:00, 45 minutos",
    definicaoDePronto: [
      "revisado por outra pessoa da equipe",
      "testado no ambiente de testes",
      "anunciado no #equipe-farol com o que mudou",
    ],
    regrasExtras: ["sexta sem reunião depois das 15h", "quem quebra a release paga o café"],
  },
});

export interface ResultadoDemo {
  equipe: Equipe;
  analise: Analise;
}

export function executarDemo(): ResultadoDemo {
  return { equipe: EQUIPE_DEMO, analise: analisarEquipe(EQUIPE_DEMO) };
}

export function relatorioDemo(resultado: ResultadoDemo): string {
  const { analise } = resultado;
  const p = analise.placar;
  const linhas: string[] = [
    `ARA 169 · Trabalho em Equipe — demo da ${analise.nome} (referência ${analise.dataReferencia})`,
    "",
    `Placar: ${p.pessoas} pessoas · ${p.tarefas} tarefas RACI · ${p.cartoes} cartões · ` +
      `${p.concluidos} concluídos (${p.percentualConcluido}%) · ${p.atrasados} atrasados · ` +
      `${p.problemasRaci} problema(s) de RACI · ${p.alertas} alerta(s)`,
    "",
    "Matriz RACI (R faz · A responde · C consultado · I informado):",
  ];
  for (const linha of analise.raci.linhas) {
    const partes = (["R", "A", "C", "I"] as const)
      .map((papel) => `${papel}: ${linha.porPapel[papel].join(", ") || "—"}`)
      .join(" · ");
    linhas.push(`  ${linha.titulo.padEnd(24)} ${partes}`);
  }
  linhas.push("", "Carga por pessoa (R+A):");
  for (const c of analise.raci.carga) {
    linhas.push(
      `  ${c.nome.padEnd(8)} R ${c.R} · A ${c.A} · C ${c.C} · I ${c.I} · carga ${c.carga}` +
        (c.sobrecarregada ? "  ← sobrecarregada" : ""),
    );
  }
  linhas.push("", "Quadro da equipe:");
  for (const coluna of analise.quadro.colunas) {
    const wip = coluna.wip === null ? "sem WIP" : `WIP ${coluna.wip}`;
    linhas.push(
      `  ${coluna.nome.padEnd(10)} ${coluna.total} cartão(ões) (${wip})` +
        (coluna.excedeWip ? `  ← ${coluna.excesso} acima do limite` : ""),
    );
    for (const cartao of coluna.cartoes) {
      linhas.push(
        `    - ${cartao.titulo} — ${cartao.responsavelNome}` +
          (cartao.prazo ? `, prazo ${cartao.prazo}` : "") +
          (cartao.atrasado ? `  ← atrasado há ${cartao.diasAtraso} dia(s)` : ""),
      );
    }
  }
  if (analise.raci.problemas.length > 0) {
    linhas.push("", "Problemas de RACI:");
    for (const problema of analise.raci.problemas) linhas.push(`  ! ${problema}`);
  }
  const alertas = [...analise.raci.alertas, ...analise.quadro.alertas];
  if (alertas.length > 0) {
    linhas.push("", "Alertas:");
    for (const alerta of alertas) linhas.push(`  ! ${alerta}`);
  }
  linhas.push("", "Acordo de equipe gerado:", "", analise.acordo);
  return linhas.join("\n");
}
