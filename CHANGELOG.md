# Changelog

## 1.0.0 — 2026-12-16

- Lançamento do ARA 169 Trabalho em Equipe: papéis, comunicação e
  entregas compartilhadas, em TypeScript (Node 22+, só stdlib, zero
  dependências), local e privado em `127.0.0.1:1690`.
- Matriz RACI validada: exatamente um A por tarefa, pelo menos um R,
  pessoa desconhecida sinalizada e alerta de sobrecarga quando a carga
  R+A passa do limite configurado.
- Quadro kanban da equipe: colunas com limite de WIP (estouro vira
  alerta), cartões com responsável/prazo/prioridade, atrasos contra a
  data de referência e resumo de entregas por pessoa e por coluna.
- Gerador de acordo de equipe: comunicação, reuniões, papéis, WIP e
  definição de pronto em texto estruturado pronto para colar.
- Interface escura verde-azulada de vidro com neon ciano: quadro
  kanban como herói, números grandes, pílulas de navegação, matriz
  RACI clicável com validação ao vivo e formulário do acordo.
- CLI com `demo` determinística offline (Equipe Farol, referência
  2026-12-16), `analisar`, `acordo`, `grafico`, `serve`, `--version`
  e `help`; API JSON com `/api/health`, `/api/demo` e
  `POST /api/analisar`.
