// equipe.ts — núcleo do ARA 169 Trabalho em Equipe.
// Papéis (matriz RACI), comunicação e entregas compartilhadas (kanban),
// tudo local e determinístico: só stdlib do Node, zero dependências,
// nenhuma rede. As regras que importam:
//   RACI  — exatamente um A (Accountable) por tarefa, pelo menos um R
//           (Responsible); C = Consulted, I = Informed. Carga R+A acima
//           do limite vira alerta de sobrecarga.
//   Kanban — limite de WIP (work in progress) por coluna; cartão com
//           prazo vencido fora da coluna de conclusão é atraso.

export type Papel = "R" | "A" | "C" | "I";
export const PAPEIS: Papel[] = ["R", "A", "C", "I"];
export const ROTULO_PAPEL: Record<Papel, string> = {
  R: "Responsável (faz)",
  A: "Aprovador (responde pelo resultado)",
  C: "Consultado",
  I: "Informado",
};

export interface Pessoa {
  id: string;
  nome: string;
  funcao: string;
}

export interface Tarefa {
  id: string;
  titulo: string;
  /** pessoaId -> papéis dela nesta tarefa (ex.: ["R"], ["A", "I"]). */
  atribuicoes: Record<string, Papel[]>;
}

export interface Coluna {
  id: string;
  nome: string;
  /** Limite de cartões em andamento; null = sem limite. */
  wip: number | null;
  /** Coluna final: cartões aqui não contam como atraso. */
  concluida: boolean;
}

export interface Cartao {
  id: string;
  titulo: string;
  responsavel: string; // pessoaId
  coluna: string; // colunaId
  prazo: string | null; // AAAA-MM-DD
  prioridade: "baixa" | "normal" | "alta";
}

export interface OpcoesAcordo {
  canalPrincipal: string;
  tempoRespostaHoras: number;
  reuniaoDiaria: string;
  reuniaoSemanal: string;
  definicaoDePronto: string[];
  regrasExtras: string[];
}

export interface Equipe {
  nome: string;
  dataReferencia: string; // AAAA-MM-DD
  limiteSobrecarga: number; // máx. de R+A por pessoa antes do alerta
  pessoas: Pessoa[];
  tarefas: Tarefa[];
  colunas: Coluna[];
  cartoes: Cartao[];
  acordo: OpcoesAcordo;
}

export class ErroEquipe extends Error {}

const DATA_RE = /^\d{4}-\d{2}-\d{2}$/;

function objeto(v: unknown, rotulo: string): Record<string, unknown> {
  if (typeof v !== "object" || v === null || Array.isArray(v)) {
    throw new ErroEquipe(`${rotulo} precisa ser um objeto JSON`);
  }
  return v as Record<string, unknown>;
}

function texto(v: unknown, rotulo: string, padrao?: string): string {
  if (v === undefined && padrao !== undefined) return padrao;
  if (typeof v !== "string" || v.trim() === "") {
    throw new ErroEquipe(`${rotulo} precisa ser um texto não vazio`);
  }
  return v.trim();
}

function lista(v: unknown, rotulo: string): unknown[] {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw new ErroEquipe(`${rotulo} precisa ser uma lista`);
  return v;
}

function dataValida(v: unknown, rotulo: string): string {
  const s = texto(v, rotulo);
  if (!DATA_RE.test(s) || Number.isNaN(Date.parse(`${s}T00:00:00Z`))) {
    throw new ErroEquipe(`${rotulo} precisa ser uma data AAAA-MM-DD válida (veio "${s}")`);
  }
  return s;
}

function inteiro(v: unknown, rotulo: string, padrao: number, min: number): number {
  if (v === undefined) return padrao;
  if (typeof v !== "number" || !Number.isInteger(v) || v < min) {
    throw new ErroEquipe(`${rotulo} precisa ser um inteiro ≥ ${min}`);
  }
  return v;
}

/** Valida e normaliza a entrada (arquivo JSON ou corpo do POST). */
export function validarEquipe(entrada: unknown): Equipe {
  const e = objeto(entrada, "equipe");
  const pessoas: Pessoa[] = lista(e.pessoas, "pessoas").map((p, i) => {
    const o = objeto(p, `pessoas[${i}]`);
    return {
      id: texto(o.id, `pessoas[${i}].id`),
      nome: texto(o.nome, `pessoas[${i}].nome`),
      funcao: texto(o.funcao, `pessoas[${i}].funcao`, "—"),
    };
  });
  if (pessoas.length === 0) throw new ErroEquipe("a equipe precisa de pelo menos uma pessoa");
  const idsPessoa = new Set<string>();
  for (const p of pessoas) {
    if (idsPessoa.has(p.id)) throw new ErroEquipe(`pessoa duplicada: ${p.id}`);
    idsPessoa.add(p.id);
  }

  const tarefas: Tarefa[] = lista(e.tarefas, "tarefas").map((t, i) => {
    const o = objeto(t, `tarefas[${i}]`);
    const bruto = objeto(o.atribuicoes ?? {}, `tarefas[${i}].atribuicoes`);
    const atribuicoes: Record<string, Papel[]> = {};
    for (const [pessoaId, papeis] of Object.entries(bruto)) {
      if (!Array.isArray(papeis)) {
        throw new ErroEquipe(`tarefas[${i}].atribuicoes.${pessoaId} precisa ser uma lista de papéis`);
      }
      const limpos: Papel[] = [];
      for (const papel of papeis) {
        if (typeof papel !== "string" || !PAPEIS.includes(papel as Papel)) {
          throw new ErroEquipe(
            `papel inválido "${String(papel)}" em tarefas[${i}] (use R, A, C ou I)`,
          );
        }
        if (!limpos.includes(papel as Papel)) limpos.push(papel as Papel);
      }
      if (limpos.length > 0) atribuicoes[pessoaId] = limpos;
    }
    return {
      id: texto(o.id, `tarefas[${i}].id`),
      titulo: texto(o.titulo, `tarefas[${i}].titulo`),
      atribuicoes,
    };
  });

  const colunas: Coluna[] = lista(e.colunas, "colunas").map((c, i) => {
    const o = objeto(c, `colunas[${i}]`);
    return {
      id: texto(o.id, `colunas[${i}].id`),
      nome: texto(o.nome, `colunas[${i}].nome`),
      wip: o.wip === undefined || o.wip === null ? null : inteiro(o.wip, `colunas[${i}].wip`, 0, 1),
      concluida: o.concluida === true,
    };
  });
  if (colunas.length === 0) throw new ErroEquipe("o quadro precisa de pelo menos uma coluna");
  const idsColuna = new Set(colunas.map((c) => c.id));
  if (idsColuna.size !== colunas.length) throw new ErroEquipe("coluna duplicada no quadro");

  const cartoes: Cartao[] = lista(e.cartoes, "cartoes").map((c, i) => {
    const o = objeto(c, `cartoes[${i}]`);
    const coluna = texto(o.coluna, `cartoes[${i}].coluna`);
    if (!idsColuna.has(coluna)) {
      throw new ErroEquipe(`cartoes[${i}] está numa coluna que não existe: ${coluna}`);
    }
    const prioridade = o.prioridade === undefined ? "normal" : o.prioridade;
    if (prioridade !== "baixa" && prioridade !== "normal" && prioridade !== "alta") {
      throw new ErroEquipe(`cartoes[${i}].prioridade precisa ser baixa, normal ou alta`);
    }
    return {
      id: texto(o.id, `cartoes[${i}].id`),
      titulo: texto(o.titulo, `cartoes[${i}].titulo`),
      responsavel: texto(o.responsavel, `cartoes[${i}].responsavel`),
      coluna,
      prazo: o.prazo === undefined || o.prazo === null ? null : dataValida(o.prazo, `cartoes[${i}].prazo`),
      prioridade,
    };
  });

  const a = objeto(e.acordo ?? {}, "acordo");
  const acordo: OpcoesAcordo = {
    canalPrincipal: texto(a.canalPrincipal, "acordo.canalPrincipal", "canal da equipe"),
    tempoRespostaHoras: inteiro(a.tempoRespostaHoras, "acordo.tempoRespostaHoras", 4, 1),
    reuniaoDiaria: texto(a.reuniaoDiaria, "acordo.reuniaoDiaria", "09:30, 15 minutos"),
    reuniaoSemanal: texto(a.reuniaoSemanal, "acordo.reuniaoSemanal", "segunda, 10:00, 45 minutos"),
    definicaoDePronto: lista(a.definicaoDePronto, "acordo.definicaoDePronto").map((s, i) =>
      texto(s, `acordo.definicaoDePronto[${i}]`),
    ),
    regrasExtras: lista(a.regrasExtras, "acordo.regrasExtras").map((s, i) =>
      texto(s, `acordo.regrasExtras[${i}]`),
    ),
  };

  return {
    nome: texto(e.nome, "nome", "Equipe sem nome"),
    dataReferencia: dataValida(e.dataReferencia ?? "2026-12-16", "dataReferencia"),
    limiteSobrecarga: inteiro(e.limiteSobrecarga, "limiteSobrecarga", 4, 1),
    pessoas,
    tarefas,
    colunas,
    cartoes,
    acordo,
  };
}

// ---------- RACI ----------

export interface LinhaRaci {
  tarefa: string;
  titulo: string;
  porPapel: Record<Papel, string[]>; // nomes
  problemas: string[];
}

export interface CargaPessoa {
  pessoa: string;
  nome: string;
  funcao: string;
  R: number;
  A: number;
  C: number;
  I: number;
  /** R + A: quem faz e quem responde — é a carga que pesa. */
  carga: number;
  sobrecarregada: boolean;
}

export interface AnaliseRaci {
  linhas: LinhaRaci[];
  carga: CargaPessoa[];
  problemas: string[];
  alertas: string[];
  valido: boolean;
}

export function analisarRaci(equipe: Equipe): AnaliseRaci {
  const porId = new Map(equipe.pessoas.map((p) => [p.id, p]));
  const contagem = new Map<string, Record<Papel, number>>(
    equipe.pessoas.map((p) => [p.id, { R: 0, A: 0, C: 0, I: 0 }]),
  );
  const problemas: string[] = [];

  const linhas: LinhaRaci[] = equipe.tarefas.map((tarefa) => {
    const porPapel: Record<Papel, string[]> = { R: [], A: [], C: [], I: [] };
    const daTarefa: string[] = [];
    for (const [pessoaId, papeis] of Object.entries(tarefa.atribuicoes)) {
      const pessoa = porId.get(pessoaId);
      if (!pessoa) {
        daTarefa.push(`"${tarefa.titulo}": pessoa desconhecida na matriz (${pessoaId})`);
        continue;
      }
      for (const papel of papeis) {
        porPapel[papel].push(pessoa.nome);
        contagem.get(pessoaId)![papel]++;
      }
    }
    if (porPapel.A.length === 0) {
      daTarefa.push(`"${tarefa.titulo}": sem A — ninguém responde pelo resultado`);
    } else if (porPapel.A.length > 1) {
      daTarefa.push(
        `"${tarefa.titulo}": ${porPapel.A.length} pessoas como A (${porPapel.A.join(", ")}) — precisa ser exatamente uma`,
      );
    }
    if (porPapel.R.length === 0) {
      daTarefa.push(`"${tarefa.titulo}": sem R — ninguém faz`);
    }
    problemas.push(...daTarefa);
    return { tarefa: tarefa.id, titulo: tarefa.titulo, porPapel, problemas: daTarefa };
  });

  const carga: CargaPessoa[] = equipe.pessoas.map((p) => {
    const c = contagem.get(p.id)!;
    const total = c.R + c.A;
    return {
      pessoa: p.id,
      nome: p.nome,
      funcao: p.funcao,
      R: c.R,
      A: c.A,
      C: c.C,
      I: c.I,
      carga: total,
      sobrecarregada: total > equipe.limiteSobrecarga,
    };
  });
  const alertas = carga
    .filter((c) => c.sobrecarregada)
    .map(
      (c) =>
        `${c.nome} está sobrecarregada: ${c.carga} papéis R+A (limite ${equipe.limiteSobrecarga})`,
    );
  // Quem não aparece em nada também merece um aviso — papel invisível.
  for (const c of carga) {
    if (c.R + c.A + c.C + c.I === 0) {
      alertas.push(`${c.nome} não aparece em nenhuma tarefa da matriz`);
    }
  }

  return { linhas, carga, problemas, alertas, valido: problemas.length === 0 };
}

// ---------- Kanban + entregas ----------

export interface CartaoResumo extends Cartao {
  responsavelNome: string;
  atrasado: boolean;
  diasAtraso: number;
}

export interface ColunaResumo {
  coluna: string;
  nome: string;
  wip: number | null;
  concluida: boolean;
  total: number;
  excedeWip: boolean;
  excesso: number;
  cartoes: CartaoResumo[];
}

export interface PessoaEntregas {
  pessoa: string;
  nome: string;
  abertos: number;
  concluidos: number;
  atrasados: number;
  altaPrioridade: number;
}

export interface AnaliseQuadro {
  colunas: ColunaResumo[];
  alertas: string[];
  atrasados: CartaoResumo[];
  porPessoa: PessoaEntregas[];
  total: number;
  concluidos: number;
  percentualConcluido: number;
}

function diasEntre(de: string, ate: string): number {
  return Math.round(
    (Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86_400_000,
  );
}

export function analisarQuadro(equipe: Equipe): AnaliseQuadro {
  const porId = new Map(equipe.pessoas.map((p) => [p.id, p]));
  const colunaPorId = new Map(equipe.colunas.map((c) => [c.id, c]));
  const alertas: string[] = [];

  const resumir = (cartao: Cartao): CartaoResumo => {
    const coluna = colunaPorId.get(cartao.coluna)!;
    const atraso =
      cartao.prazo !== null && !coluna.concluida
        ? Math.max(0, diasEntre(cartao.prazo, equipe.dataReferencia))
        : 0;
    return {
      ...cartao,
      responsavelNome: porId.get(cartao.responsavel)?.nome ?? cartao.responsavel,
      atrasado: atraso > 0,
      diasAtraso: atraso,
    };
  };

  const colunas: ColunaResumo[] = equipe.colunas.map((coluna) => {
    const cartoes = equipe.cartoes.filter((c) => c.coluna === coluna.id).map(resumir);
    const excedeWip = coluna.wip !== null && cartoes.length > coluna.wip;
    if (excedeWip) {
      alertas.push(
        `coluna "${coluna.nome}" acima do WIP: ${cartoes.length} cartões (limite ${coluna.wip}) — termine antes de começar`,
      );
    }
    return {
      coluna: coluna.id,
      nome: coluna.nome,
      wip: coluna.wip,
      concluida: coluna.concluida,
      total: cartoes.length,
      excedeWip,
      excesso: excedeWip ? cartoes.length - (coluna.wip as number) : 0,
      cartoes,
    };
  });

  for (const cartao of equipe.cartoes) {
    if (!porId.has(cartao.responsavel)) {
      alertas.push(`cartão "${cartao.titulo}": responsável desconhecido (${cartao.responsavel})`);
    }
    if (cartao.prazo === null && !colunaPorId.get(cartao.coluna)!.concluida) {
      alertas.push(`cartão "${cartao.titulo}": sem prazo definido`);
    }
  }

  const todos = colunas.flatMap((c) => c.cartoes);
  const atrasados = todos
    .filter((c) => c.atrasado)
    .sort((a, b) => b.diasAtraso - a.diasAtraso || a.titulo.localeCompare(b.titulo));
  const concluidos = colunas.filter((c) => c.concluida).reduce((s, c) => s + c.total, 0);

  const porPessoa: PessoaEntregas[] = equipe.pessoas.map((pessoa) => {
    const meus = todos.filter((c) => c.responsavel === pessoa.id);
    return {
      pessoa: pessoa.id,
      nome: pessoa.nome,
      abertos: meus.filter((c) => !colunaPorId.get(c.coluna)!.concluida).length,
      concluidos: meus.filter((c) => colunaPorId.get(c.coluna)!.concluida).length,
      atrasados: meus.filter((c) => c.atrasado).length,
      altaPrioridade: meus.filter(
        (c) => c.prioridade === "alta" && !colunaPorId.get(c.coluna)!.concluida,
      ).length,
    };
  });

  return {
    colunas,
    alertas,
    atrasados,
    porPessoa,
    total: todos.length,
    concluidos,
    percentualConcluido: todos.length === 0 ? 0 : Math.round((concluidos / todos.length) * 100),
  };
}

// ---------- Acordo de equipe ----------

export function gerarAcordo(equipe: Equipe): string {
  const a = equipe.acordo;
  const pronto =
    a.definicaoDePronto.length > 0
      ? a.definicaoDePronto
      : ["revisado por outra pessoa", "documentado onde a equipe procura", "anunciado no canal principal"];
  const linhas = [
    `ACORDO DE EQUIPE — ${equipe.nome}`,
    `Data de referência: ${equipe.dataReferencia} · ${equipe.pessoas.length} pessoas: ${equipe.pessoas
      .map((p) => `${p.nome} (${p.funcao})`)
      .join(", ")}`,
    "",
    "1. COMUNICAÇÃO",
    `   - Canal principal: ${a.canalPrincipal}. Decisão que não está lá, não existe.`,
    `   - Resposta esperada em até ${a.tempoRespostaHoras}h úteis; urgência de verdade vira ligação, não dez mensagens.`,
    "   - Quem trava, avisa no mesmo dia: bloqueio escondido custa mais que bloqueio feio.",
    "",
    "2. REUNIÕES",
    `   - Diária: ${a.reuniaoDiaria} — ontem, hoje, bloqueios. Sem pauta, sem reunião.`,
    `   - Semanal: ${a.reuniaoSemanal} — entregas, prioridades e o que sai do quadro.`,
    "",
    "3. PAPÉIS (RACI)",
    "   - Toda tarefa tem exatamente um A (responde pelo resultado) e pelo menos um R (faz).",
    "   - C é consultado antes da decisão; I só recebe o resultado. Na dúvida, menos C, mais clareza.",
    `   - Ninguém acumula mais de ${equipe.limiteSobrecarga} papéis R+A sem renegociar o quadro.`,
    "",
    "4. ENTREGAS (KANBAN)",
    ...equipe.colunas.map(
      (c) => `   - ${c.nome}${c.wip !== null ? `: no máximo ${c.wip} cartões por vez (WIP)` : ": sem limite de WIP"}.`,
    ),
    "   - Cartão sem responsável e sem prazo não entra no quadro.",
    "",
    "5. DEFINIÇÃO DE PRONTO",
    ...pronto.map((item) => `   - ${item}`),
  ];
  if (a.regrasExtras.length > 0) {
    linhas.push("", "6. REGRAS DA CASA", ...a.regrasExtras.map((r) => `   - ${r}`));
  }
  linhas.push("", "Assinado pela equipe, revisto quando o quadro gritar.");
  return linhas.join("\n");
}

// ---------- Análise completa ----------

export interface Analise {
  nome: string;
  dataReferencia: string;
  placar: {
    pessoas: number;
    tarefas: number;
    cartoes: number;
    concluidos: number;
    percentualConcluido: number;
    atrasados: number;
    problemasRaci: number;
    alertas: number;
  };
  raci: AnaliseRaci;
  quadro: AnaliseQuadro;
  acordo: string;
}

export function analisarEquipe(equipe: Equipe): Analise {
  const raci = analisarRaci(equipe);
  const quadro = analisarQuadro(equipe);
  return {
    nome: equipe.nome,
    dataReferencia: equipe.dataReferencia,
    placar: {
      pessoas: equipe.pessoas.length,
      tarefas: equipe.tarefas.length,
      cartoes: quadro.total,
      concluidos: quadro.concluidos,
      percentualConcluido: quadro.percentualConcluido,
      atrasados: quadro.atrasados.length,
      problemasRaci: raci.problemas.length,
      alertas: raci.alertas.length + quadro.alertas.length,
    },
    raci,
    quadro,
    acordo: gerarAcordo(equipe),
  };
}
