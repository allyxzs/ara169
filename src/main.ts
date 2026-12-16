// main.ts — CLI do ARA 169 Trabalho em Equipe.
//
//   bin/ara169 demo [--json]
//   bin/ara169 analisar <equipe.json> [--json]
//   bin/ara169 acordo <equipe.json>
//   bin/ara169 grafico [arquivo.svg]
//   bin/ara169 serve [--porta 1690]
//
// Tudo local: o arquivo JSON é lido da sua máquina e nada é enviado
// para lugar nenhum.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { executarDemo, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";
import { analisarEquipe, validarEquipe, ErroEquipe } from "./equipe.ts";
import type { Analise, Equipe } from "./equipe.ts";

export { VERSAO };

const AJUDA = `ARA 169 · Trabalho em Equipe ${VERSAO}
Papéis claros, quadro visível, acordo escrito — sem sair desta máquina.

Matriz RACI validada (exatamente um A por tarefa, pelo menos um R,
alerta de sobrecarga), quadro kanban com WIP por coluna e atrasos,
resumo de entregas por pessoa e gerador de acordo de equipe.

Uso:
  ./bin/ara169 demo                    demonstração offline (Equipe Farol)
  ./bin/ara169 demo --json             a mesma demo em JSON
  ./bin/ara169 analisar exemplo/equipe.json
  ./bin/ara169 analisar equipe.json --json
  ./bin/ara169 acordo exemplo/equipe.json   só o texto do acordo
  ./bin/ara169 grafico                 imprime assets/grafico.svg
  ./bin/ara169 grafico arq.svg         grava o gráfico em arq.svg
  ./bin/ara169 serve                   sala da equipe em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara169 --version               versão
  ./bin/ara169 help                    esta ajuda

O arquivo da equipe é um JSON com nome, dataReferencia, pessoas,
tarefas (atribuicoes pessoa -> [R|A|C|I]), colunas (com wip),
cartoes (responsavel, coluna, prazo) e acordo. Veja exemplo/equipe.json.
`;

function lerEquipe(caminho: string): Equipe {
  let bruto: string;
  try {
    bruto = readFileSync(caminho, "utf8");
  } catch {
    throw new ErroEquipe(`não consegui ler o arquivo: ${caminho}`);
  }
  let dados: unknown;
  try {
    dados = JSON.parse(bruto);
  } catch {
    throw new ErroEquipe(`o arquivo não é JSON válido: ${caminho}`);
  }
  return validarEquipe(dados);
}

function imprimirAnalise(analise: Analise): void {
  const p = analise.placar;
  console.log(`${analise.nome} — referência ${analise.dataReferencia}`);
  console.log(
    `Placar: ${p.pessoas} pessoas · ${p.tarefas} tarefas RACI · ${p.cartoes} cartões · ` +
      `${p.concluidos} concluídos (${p.percentualConcluido}%) · ${p.atrasados} atrasados · ` +
      `${p.problemasRaci} problema(s) de RACI · ${p.alertas} alerta(s)`,
  );
  console.log("\nMatriz RACI:");
  for (const linha of analise.raci.linhas) {
    const partes = (["R", "A", "C", "I"] as const)
      .map((papel) => `${papel}: ${linha.porPapel[papel].join(", ") || "—"}`)
      .join(" · ");
    console.log(`  ${linha.titulo.padEnd(24)} ${partes}`);
  }
  console.log("\nQuadro:");
  for (const coluna of analise.quadro.colunas) {
    const wip = coluna.wip === null ? "sem WIP" : `WIP ${coluna.wip}`;
    console.log(
      `  ${coluna.nome.padEnd(12)} ${coluna.total} cartão(ões) (${wip})` +
        (coluna.excedeWip ? `  ← ${coluna.excesso} acima do limite` : ""),
    );
  }
  console.log("\nEntregas por pessoa:");
  for (const pessoa of analise.quadro.porPessoa) {
    console.log(
      `  ${pessoa.nome.padEnd(10)} abertos ${pessoa.abertos} · concluídos ${pessoa.concluidos}` +
        ` · atrasados ${pessoa.atrasados} · alta prioridade ${pessoa.altaPrioridade}`,
    );
  }
  if (analise.raci.problemas.length > 0) {
    console.log("\nProblemas de RACI:");
    for (const problema of analise.raci.problemas) console.log(`  ! ${problema}`);
  }
  const alertas = [...analise.raci.alertas, ...analise.quadro.alertas];
  if (alertas.length > 0) {
    console.log("\nAlertas:");
    for (const alerta of alertas) console.log(`  ! ${alerta}`);
  }
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "-v":
      case "version":
        console.log(`ara169 ${VERSAO}`);
        return 0;
      case "demo": {
        const demo = executarDemo();
        if (args.includes("--json")) {
          console.log(JSON.stringify({ ok: true, equipe: demo.equipe, analise: demo.analise }, null, 2));
        } else {
          console.log(relatorioDemo(demo));
        }
        return 0;
      }
      case "analisar": {
        const caminho = args.find((a) => !a.startsWith("--"));
        if (!caminho) throw new ErroEquipe("uso: analisar <equipe.json> [--json]");
        const analise = analisarEquipe(lerEquipe(caminho));
        if (args.includes("--json")) {
          console.log(JSON.stringify({ ok: true, analise }, null, 2));
        } else {
          imprimirAnalise(analise);
        }
        return 0;
      }
      case "acordo": {
        const caminho = args.find((a) => !a.startsWith("--"));
        if (!caminho) throw new ErroEquipe("uso: acordo <equipe.json>");
        console.log(analisarEquipe(lerEquipe(caminho)).acordo);
        return 0;
      }
      case "grafico": {
        const svg = gerarGrafico();
        const destino = args.find((a) => !a.startsWith("--"));
        if (destino) {
          writeFileSync(destino, svg);
          console.log(`gráfico gravado em ${destino}`);
        } else {
          process.stdout.write(svg);
        }
        return 0;
      }
      case "serve": {
        const i = args.indexOf("--porta");
        const porta = i >= 0 ? Number(args[i + 1]) : PORTA_PADRAO;
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          throw new ErroEquipe("--porta precisa ser um inteiro entre 1 e 65535");
        }
        servir(porta);
        return 0;
      }
      default:
        console.error(`comando desconhecido: ${comando}\n`);
        console.error(AJUDA);
        return 2;
    }
  } catch (erro) {
    if (erro instanceof ErroEquipe) {
      console.error(`erro: ${erro.message}`);
      return 1;
    }
    throw erro;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = executar(process.argv.slice(2));
}
