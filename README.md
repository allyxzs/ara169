# ARA 169 · Trabalho em Equipe

![demo do ARA 169](assets/demo.gif)

<img src="assets/logo.svg" alt="logo do ARA 169" width="120" align="right">

**Papéis claros, quadro visível, acordo escrito — sem sair desta máquina.**

O 169 organiza o trabalho em equipe em três peças que se conferem
mutuamente: a **matriz RACI** (quem faz, quem responde, quem é
consultado, quem só é informado), o **quadro kanban** da equipe (com
limite de WIP por coluna, responsável e prazo em cada cartão) e o
**acordo de equipe** gerado em texto estruturado (comunicação,
reuniões, papéis, entregas e definição de pronto). Tudo local e
privado: TypeScript com só a biblioteca padrão do Node, zero
dependências, servidor apenas em `127.0.0.1:1690`.

## O que ele faz

- **Matriz RACI validada** — exatamente um **A** (responde pelo
  resultado) por tarefa e pelo menos um **R** (faz); tarefa sem A,
  com dois A ou sem R vira problema nomeado, pessoa desconhecida na
  matriz é sinalizada e quem acumula papéis **R+A** acima do limite
  configurado recebe alerta de sobrecarga. Quem não aparece em
  nenhuma tarefa também é avisado.
- **Quadro kanban da equipe** — colunas com limite de **WIP**
  (*work in progress*): coluna acima do limite acende em rosa com o
  excesso contado. Cartões têm responsável, prazo e prioridade;
  atraso é calculado contra a data de referência (cartão na coluna de
  conclusão nunca conta como atraso).
- **Resumo de entregas** — por coluna e por pessoa: abertos,
  concluídos, atrasados e alta prioridade, com o percentual concluído
  do quadro.
- **Acordo de equipe** — a partir das suas regras (canal principal,
  tempo de resposta, reuniões, definição de pronto), gera o texto
  completo e estruturado, já incorporando os limites de WIP e a regra
  do RACI, pronto para colar onde a equipe lê.
- **Página web** escura verde-azulada, de vidro fosco com neon ciano:
  o quadro kanban é o herói, com números grandes e pílulas de
  navegação; a matriz RACI é clicável (clique numa célula para girar
  — → R → A → C → I → R+A) com validação ao vivo, e o formulário do
  acordo regenera o texto pelo servidor local.

## Demonstração

`./bin/ara169 demo` roda offline com a Equipe Farol fictícia e data de
referência fixa (2026-12-16) — saída determinística, igual em qualquer
máquina. De propósito ela tem um problema de RACI, uma pessoa
sobrecarregada, uma coluna acima do WIP e dois atrasos: é exatamente o
que a ferramenta existe para enxergar. Saída real (o acordo gerado vem
logo depois, na mesma saída):

```text
ARA 169 · Trabalho em Equipe — demo da Equipe Farol (referência 2026-12-16)

Placar: 5 pessoas · 6 tarefas RACI · 11 cartões · 3 concluídos (27%) · 2 atrasados · 1 problema(s) de RACI · 2 alerta(s)

Matriz RACI (R faz · A responde · C consultado · I informado):
  Priorizar o backlog      R: Ana · A: Ana · C: Bruno, Carla · I: Elisa
  Implementar o login      R: Bruno, Diego · A: Ana · C: Elisa · I: —
  Revisar o protótipo      R: Carla · A: Ana · C: — · I: Bruno
  Publicar a release       R: Diego, Elisa · A: Ana · C: — · I: Carla
  Responder o suporte      R: Elisa · A: Diego · C: — · I: Ana
  Documentar a API         R: Bruno · A: — · C: Diego · I: Elisa

Carga por pessoa (R+A):
  Ana      R 1 · A 4 · C 0 · I 1 · carga 5  ← sobrecarregada
  Bruno    R 2 · A 0 · C 1 · I 1 · carga 2
  Carla    R 1 · A 0 · C 1 · I 1 · carga 1
  Diego    R 2 · A 1 · C 1 · I 0 · carga 3
  Elisa    R 2 · A 0 · C 1 · I 2 · carga 2

Quadro da equipe:
  A fazer    2 cartão(ões) (WIP 5)
    - Pesquisa com usuários — Carla, prazo 2026-12-22
    - Estimar a migração — Diego, prazo 2026-12-21
  Fazendo    4 cartão(ões) (WIP 3)  ← 1 acima do limite
    - Login social — Bruno, prazo 2026-12-14  ← atrasado há 2 dia(s)
    - Tela de onboarding — Carla, prazo 2026-12-18
    - Fila de e-mails — Diego, prazo 2026-12-13  ← atrasado há 3 dia(s)
    - Roteiro de testes — Elisa, prazo 2026-12-19
  Revisão    2 cartão(ões) (WIP 2)
    - Página de preços — Carla, prazo 2026-12-17
    - Correção do relatório — Bruno, prazo 2026-12-20
  Concluído  3 cartão(ões) (sem WIP)
    - Mapa de papéis — Ana, prazo 2026-12-10
    - Ambiente de testes — Diego, prazo 2026-12-11
    - Guia de boas-vindas — Elisa, prazo 2026-12-09

Problemas de RACI:
  ! "Documentar a API": sem A — ninguém responde pelo resultado

Alertas:
  ! Ana está sobrecarregada: 5 papéis R+A (limite 3)
  ! coluna "Fazendo" acima do WIP: 4 cartões (limite 3) — termine antes de começar
```

![print da sala da equipe](assets/print.png)

![gráfico de colunas e carga](assets/grafico.svg)

O gráfico acima é gerado pelo próprio código (`./bin/ara169 grafico`),
determinístico byte a byte: cartões por coluna com a linha do WIP e
carga R+A por pessoa com a linha do limite.

## Como rodar

Requer Node 22+ (o TypeScript roda com *type stripping* nativo; não há
nada para instalar).

```sh
./bin/ara169 demo                          # demonstração offline
./bin/ara169 demo --json                   # a mesma demo em JSON
./bin/ara169 analisar exemplo/equipe.json  # analisa a sua equipe
./bin/ara169 analisar equipe.json --json   # análise completa em JSON
./bin/ara169 acordo exemplo/equipe.json    # só o texto do acordo
./bin/ara169 grafico                       # imprime o SVG do gráfico
./bin/ara169 serve                         # sala da equipe em http://127.0.0.1:1690/
./bin/ara169 --version
```

### O arquivo da equipe

Um JSON com `nome`, `dataReferencia` (AAAA-MM-DD), `limiteSobrecarga`,
`pessoas` (`id`, `nome`, `funcao`), `tarefas` (com `atribuicoes` de
pessoa para lista de papéis `R`/`A`/`C`/`I`), `colunas` (com `wip` e
`concluida` na coluna final), `cartoes` (`responsavel`, `coluna`,
`prazo`, `prioridade`) e `acordo` (`canalPrincipal`,
`tempoRespostaHoras`, `reuniaoDiaria`, `reuniaoSemanal`,
`definicaoDePronto`, `regrasExtras`). O
[`exemplo/equipe.json`](exemplo/equipe.json) é um ponto de partida
completo e válido.

## API JSON

Servidor só em `127.0.0.1:1690`, sem rede externa:

| Rota | O que devolve |
| --- | --- |
| `GET /` | a sala da equipe (quadro, RACI clicável, acordo) |
| `GET /api/health` | `{"ok":true,"agente":"ara169","porta":1690}` |
| `GET /api/demo` | `{ ok, equipe, analise }` da Equipe Farol |
| `POST /api/analisar` | corpo = arquivo da equipe; devolve `{ ok, analise }` com placar, RACI, quadro e acordo |

Entrada inválida devolve `400` com `{ ok:false, erro:"…" }` explicando
o campo — nada é gravado em disco.

## Testes

```sh
make test    # node --test tests/*.test.ts — 23 testes
make check   # testes + grafico com diff + demo + analisar o exemplo
make assets  # regenera print.png e demo.gif com PIL
```

Os testes cobrem o núcleo (regras do RACI, sobrecarga, WIP, atrasos,
entregas por pessoa, acordo, validação), a demo e o gráfico
determinísticos, o servidor (health, demo, POST, página sem CDN) e a
CLI de verdade via processo filho.

## Privacidade

Local e privado por desenho: nenhum dado sai desta máquina, nenhuma
conta é pedida, não há telemetria nem CDN. O arquivo da equipe é lido
do seu disco e a análise acontece em memória; o servidor escuta só em
`127.0.0.1`.

## Licença

MIT — Copyright (c) 2026 allyxzs. Veja [LICENSE](LICENSE).
