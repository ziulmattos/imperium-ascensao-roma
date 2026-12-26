# IMPERIUM — A Ascensão de Roma

Jogo de estratégia histórica ambientado na Roma Antiga, totalmente em português brasileiro (`pt-BR`), combinando campanha em turnos sazonais, administração territorial, diplomacia, progressão política e batalhas táticas em tempo real.

## Stack Tecnológica

- **Linguagem:** TypeScript (`strict mode`)
- **Renderização 2.5D:** Phaser 3
- **Interface e Menus:** React 19 + Tailwind CSS v4
- **Estado:** Zustand
- **Persistência Local:** IndexedDB
- **Build e Dev Server:** Vite
- **Testes:** Vitest (unitários) e Playwright (E2E)

O jogo roda integralmente no navegador, sem necessidade de servidor externo, autenticação ou APIs pagas.

## Como Executar Localmente

```bash
npm install
npm run dev
```

Outros comandos úteis:

```bash
npm run typecheck   # Verifica tipos TypeScript em modo estrito
npm run build       # Gera build de produção em dist/
npm run preview     # Pré-visualiza o build de produção
npm run test        # Executa os testes unitários (Vitest)
npm run test:e2e    # Executa a suíte E2E (Playwright)
```

## Estado Atual (`v0.11.0`)

- **Campanha e Mapa Histórico Real**: 14 regiões do Mediterrâneo Antigo (Natural Earth 50m), 6 grandes potências de 264 a.C., turnos sazonais em 10 etapas, economia completa, 4 políticas tributárias, 9 construções, diplomacia, política senatorial e IA estratégica.
- **Batalhas Táticas e Arte Total War HD**: 10 formações históricas, plano estratégico pré-batalha, habilidades táticas ativas, 8 batalhas históricas (Trasimeno, Canas, Zama, Cinoscéfalos, Magnésia, Pidna, Alésia e Nilo), 9 cenários regionais distintos com rios contínuos e atlas HD (`hd_units_atlas.webp`).
- **Laboratório de Performance de Batalhas** (tarefa histórica `0.9.6`): acessível pelo menu principal, reutiliza a `BattleScene` real com 3 modos (*Canas de referência*, *Carga gráfica* de 500 a 10.000 miniaturas sem IA/baixas e *Carga tática* de 12 a 96 formações / 960 miniaturas com combate real), métricas `performance.now()` (`FPS médio`, `1% low`, `p50`/`p95`/`p99`, CPU de simulação vs. preparação gráfica), comparação lado a lado com alertas de divergência, consolidação separada por série e resolução efetiva (`evaluateRunEligibility`) e exportação/importação JSON/CSV (`schemaVersion: 1`).
- **Persistência Local**: salvamentos manuais, auto-save sazonal, preferências e progresso histórico preservados em IndexedDB (`imperium_ascensao_roma_v1`).
- **Condições de campanha**: **Vitória** ao controlar 10 das 14 regiões históricas e manter Roma por 3 turnos consecutivos; **Derrota** ao perder Roma.

> Nota de benchmark: os testes automatizados em navegador headless/SwiftShader e `?perfTestFast=1` validam apenas funcionalidade e integridade de relatórios. A medição real de desempenho (incluindo eventual avaliação de até 10.000 miniaturas) deve ser executada no computador do jogador em build de produção, com aceleração gráfica de hardware e sem `perfTestFast`.

## Documentação

- [GAME_DESIGN_DOCUMENT.md](./GAME_DESIGN_DOCUMENT.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [ROADMAP.md](./ROADMAP.md)
- [ART_DIRECTION.md](./ART_DIRECTION.md)
- [GAME_BALANCE.md](./GAME_BALANCE.md)
- [TASKS.md](./TASKS.md)
- [CHANGELOG.md](./CHANGELOG.md)
- [docs/LABORATORIO_DE_PERFORMANCE.md](./docs/LABORATORIO_DE_PERFORMANCE.md)
