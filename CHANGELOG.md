# CHANGELOG — IMPERIUM: A Ascensão de Roma

## [0.1.0] — 2026-12-24 — Fase 0 + MVP Jogável
### Adicionado
- Arquitetura modular em camadas desacopladas com TypeScript (`strict`), React 19, Phaser 3, Tailwind CSS v4, Zustand, Vite, IndexedDB, Vitest e Playwright.
- Documentação completa na raiz: `GAME_DESIGN_DOCUMENT.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `ART_DIRECTION.md`, `GAME_BALANCE.md`, `TASKS.md` e `CHANGELOG.md`.
- Localização centralizada em português brasileiro (`src/localization/pt-BR.ts`) e dados de balanceamento em JSON (`src/data/`).
- Direção de arte romana (mármore, bronze, ouro envelhecido, pergaminho e vermelho imperial), 5 pinturas originais em `public/assets/images/`, biblioteca de ícones SVG originais (`RomanIcons.tsx`) e favicon vetorial da águia romana (`public/favicon.svg`), sem uso de emojis.
- Mapa estratégico 2.5D em Phaser 3 (`StrategicMapScene`) com 8 territórios interconectados (Roma, Campânia, Gália Cisalpina, Gália, Germânia, Sicília, Norte da África e Hispânia), rios, montanhas, florestas animadas, estradas, rotas comerciais, névoa de guerra, nuvens, zoom contínuo, pan e tooltip.
- Sistema de turnos sazonais em 10 etapas (`turnEngine.ts`), economia completa com 4 políticas tributárias e 9 construções (`economySystem.ts`), sistema militar com 9 categorias de tropas (`militarySystem.ts`), diplomacia com 8 ações (`diplomacySystem.ts`), progressão política com 6 indicadores e missões do Senado (`politicsSystem.ts`) e IA estratégica por perfil (`strategicAI.ts`).
- Motor de batalha tática em tempo real (`src/battle/`) e cena isométrica 2.5D (`BattleScene`) com 7 formações, pathfinding A*, colisão/separação, modificadores de flanco/retaguarda/elevação/floresta/clima/fadiga/moral, pausa, velocidades `0.5x` a `3x`, ordens táticas incluindo *Carga de Cavalaria* e *Disparar Flechas* (`commandFireVolley`), e relatório pós-batalha com conquista territorial.
- Persistência local em IndexedDB (salvamentos manuais, auto-save sazonal e configurações) e áudio procedural via Web Audio API.
- Suíte de testes unitários Vitest (6 arquivos, 21 testes) e teste E2E Playwright (`e2e/imperium.spec.ts`) validando fluxo completo, persistência após recarregamento, ausência de erros de console e responsividade (`1920x1080`, `2560x1440`, `3440x1440`, `3840x2160`).

### Corrigido durante a validação
- Corrigido conflito de cascata CSS movendo classes `.surface-*` e `.btn-*` para `@layer components` e removendo atraso de `transition-colors` nos cartões de dificuldade em `NewCampaignScreen.tsx`.
- Ampliado `DiplomacyModal` (`max-w-5xl`) com selos `whitespace-nowrap` para evitar truncamento nos nomes das facções.
- Ajustado enquadramento inicial da câmera em `StrategicMapScene.ts` para exibir todos os 8 territórios simultaneamente.
- Substituídos círculos de árvores em anel por bosques orgânicos sombreados, adicionado sub-stepping de simulação em `BattleScene.ts`, deduplicação/escalonamento de avisos flutuantes (`FLANCO`, `RETAGUARDA`, `CARGA!`) e ajuste no ritmo de combate corpo a corpo em `combatResolver.ts`.
- Adicionado `src/vite-env.d.ts` para tipagem de importações CSS no modo estrito e `public/favicon.svg` para eliminar requisições 404.
- Corrigido teste `turnAndVictory.test.ts` para construir `fazendas` em `roma` (pois `campania` já inicia com fazendas).
- Corrigido seletor do botão *Carregar* em `e2e/imperium.spec.ts` para mirar `[data-testid^="btn-load-"]` em vez do título do modal.
