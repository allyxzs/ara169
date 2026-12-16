// grafico.ts — SVG determinístico (byte a byte) do ARA 169, gerado pelo
// próprio código a partir da demo: cartões por coluna do kanban (com a
// linha do WIP) e carga R+A por pessoa (com a linha do limite).
// Escuro verde-azulado, vidro e neon ciano — a mesma cara da página.

import { executarDemo } from "./demo.ts";

function esc(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function gerarGrafico(): string {
  const { equipe, analise } = executarDemo();
  const W = 960;
  const H = 540;
  const partes: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Quadro e carga da Equipe Farol">`,
    `<defs><linearGradient id="fundo" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0" stop-color="#04222b"/><stop offset="0.55" stop-color="#06303a"/>` +
      `<stop offset="1" stop-color="#02161c"/></linearGradient>` +
      `<linearGradient id="barra" x1="0" y1="1" x2="0" y2="0">` +
      `<stop offset="0" stop-color="#0e7490"/><stop offset="1" stop-color="#22d3ee"/></linearGradient>` +
      `<linearGradient id="barra-alerta" x1="0" y1="1" x2="0" y2="0">` +
      `<stop offset="0" stop-color="#9f1239"/><stop offset="1" stop-color="#fb7185"/></linearGradient></defs>`,
    `<rect width="${W}" height="${H}" fill="url(#fundo)"/>`,
    `<text x="48" y="58" font-family="Verdana, sans-serif" font-size="27" font-weight="bold" fill="#ecfeff">ARA 169 · Trabalho em Equipe</text>`,
    `<text x="48" y="86" font-family="Verdana, sans-serif" font-size="14" fill="#67e8f9">${esc(equipe.nome)} — referência ${equipe.dataReferencia} · ${analise.placar.cartoes} cartões · ${analise.placar.percentualConcluido}% concluído · ${analise.placar.atrasados} atrasados</text>`,
  ];

  // Painel esquerdo: cartões por coluna + linha do WIP.
  const x0 = 48;
  const yBase = 430;
  const alturaMax = 250;
  const colunas = analise.quadro.colunas;
  const maior = Math.max(5, ...colunas.map((c) => Math.max(c.total, c.wip ?? 0)));
  partes.push(
    `<rect x="32" y="112" width="520" height="372" rx="22" fill="#ffffff" fill-opacity="0.05" stroke="#22d3ee" stroke-opacity="0.35"/>`,
    `<text x="${x0}" y="146" font-family="Verdana, sans-serif" font-size="15" font-weight="bold" fill="#a5f3fc">CARTÕES POR COLUNA (linha = WIP)</text>`,
  );
  colunas.forEach((coluna, i) => {
    const largura = 72;
    const x = x0 + 14 + i * 122;
    const altura = Math.round((coluna.total / maior) * alturaMax);
    const y = yBase - altura;
    const cor = coluna.excedeWip ? "url(#barra-alerta)" : "url(#barra)";
    partes.push(
      `<rect x="${x}" y="${y}" width="${largura}" height="${altura}" rx="12" fill="${cor}"/>`,
      `<text x="${x + largura / 2}" y="${y - 12}" text-anchor="middle" font-family="Verdana, sans-serif" font-size="24" font-weight="bold" fill="#ecfeff">${coluna.total}</text>`,
      `<text x="${x + largura / 2}" y="${yBase + 26}" text-anchor="middle" font-family="Verdana, sans-serif" font-size="13" fill="#cffafe">${esc(coluna.nome)}</text>`,
    );
    if (coluna.wip !== null) {
      const yWip = yBase - Math.round((coluna.wip / maior) * alturaMax);
      partes.push(
        `<line x1="${x - 8}" y1="${yWip}" x2="${x + largura + 8}" y2="${yWip}" stroke="#facc15" stroke-width="2.5" stroke-dasharray="6 4"/>`,
        `<text x="${x + largura + 12}" y="${yWip + 4}" font-family="Verdana, sans-serif" font-size="11" fill="#fde68a">${coluna.wip}</text>`,
      );
    }
  });

  // Painel direito: carga R+A por pessoa + linha do limite.
  const x1 = 600;
  const carga = analise.raci.carga;
  const maiorCarga = Math.max(equipe.limiteSobrecarga + 1, ...carga.map((c) => c.carga));
  partes.push(
    `<rect x="584" y="112" width="344" height="372" rx="22" fill="#ffffff" fill-opacity="0.05" stroke="#22d3ee" stroke-opacity="0.35"/>`,
    `<text x="${x1}" y="146" font-family="Verdana, sans-serif" font-size="15" font-weight="bold" fill="#a5f3fc">CARGA R+A POR PESSOA</text>`,
  );
  carga.forEach((c, i) => {
    const y = 176 + i * 56;
    const largura = Math.round((c.carga / maiorCarga) * 196);
    const cor = c.sobrecarregada ? "url(#barra-alerta)" : "url(#barra)";
    partes.push(
      `<text x="${x1}" y="${y + 16}" font-family="Verdana, sans-serif" font-size="13" fill="#cffafe">${esc(c.nome)}</text>`,
      `<rect x="${x1 + 64}" y="${y}" width="${largura}" height="20" rx="10" fill="${cor}"/>`,
      `<text x="${x1 + 72 + largura}" y="${y + 16}" font-family="Verdana, sans-serif" font-size="14" font-weight="bold" fill="#ecfeff">${c.carga}</text>`,
    );
  });
  const xLimite = x1 + 64 + Math.round((equipe.limiteSobrecarga / maiorCarga) * 196);
  partes.push(
    `<line x1="${xLimite}" y1="164" x2="${xLimite}" y2="${164 + carga.length * 56}" stroke="#facc15" stroke-width="2.5" stroke-dasharray="6 4"/>`,
    `<text x="${xLimite}" y="${188 + carga.length * 56}" text-anchor="middle" font-family="Verdana, sans-serif" font-size="11" fill="#fde68a">limite ${equipe.limiteSobrecarga}</text>`,
    `<text x="48" y="518" font-family="Verdana, sans-serif" font-size="12" fill="#67e8f9">Gerado pelo próprio ara169 (comando grafico) — determinístico, sem rede, só nesta máquina.</text>`,
    `</svg>`,
  );
  return partes.join("\n") + "\n";
}
