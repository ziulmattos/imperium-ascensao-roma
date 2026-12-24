# CHANGELOG — IMPERIUM: A Ascensão de Roma

## [0.1.1] — 2026-12-24 — Correções de QA (P0, P1 e P2)
### Corrigido e Aprimorado
- **P0 — Defesa multi-exército e prevenção de exércitos presos (`types.ts`, `militarySystem.ts`, `battleEngine.ts`)**: ao invadir uma província defendida por mais de um exército inimigo, todos os exércitos defensores participam da batalha (`defenderArmyIds`, `sourceArmyId`, até 8 unidades por lado ordenadas por efetivo); após conquista ou perda territorial, sobreviventes retornam ao respectivo exército de origem e qualquer força hostil remanescente recua automaticamente para território aliado adjacente (ou é dispersa caso não haja rota).
- **P0 — Confirmação de guerra e proteção do mapa (`WarConfirmModal.tsx`, `gameStore.ts`, `StrategicMapScene.ts`)**: antes de atacar uma facção com a qual não há guerra declarada, um modal exibe retrato do governante, prévia de forças e alertas de quebra de paz/comércio/reputação; cliques, zoom por scroll e câmera WASD ficam bloqueados enquanto o modal está aberto.
- **P1 — Responsividade em notebook `1280×712` (`TopCommandBar.tsx`, `TerritoryDrawer.tsx`)**: compactação dos indicadores e rótulos recolhíveis (`hidden 2xl:inline`) com `title`/`aria-label`, renomeação para `Meta` mantendo o progresso de vitória totalmente visível sem overflow horizontal; ajuste nos botões tributários para exibir `EXTORSIVA` sem corte.
- **P1 — Rodapé fixo no relatório de turno (`ModalFrame.tsx`, `TurnReportModal.tsx`)**: adicionado suporte a `footer` fixo para manter o botão `Prosseguir Campanha` sempre acessível sem rolagem.
- **P1 — Enquadramento e ritmo tático (`BattleScene.ts`, `combatResolver.ts`)**: câmera (`fitZoom`) e zona de posicionamento agora reservam espaço para o cabeçalho (`64px`) e rodapé tático (`148px`); ritmo de combate corpo a corpo em `1x` desacelerado para decisões táticas mais legíveis.
- **P2 — Ergonomia e acabamento (`ArmyPanel.tsx`, `StrategicMapScene.ts`, `SaveLoadModal.tsx`, `MainMenuScreen.tsx`)**: prévia estimada do efetivo inimigo (`~N`) e botão `Recolher`/`Expandir` no painel de exército; rastro de poeira animado durante marchas no mapa estratégico; ajuste textual para `províncias` em `SaveLoadModal` e rodapé responsivo `1280×720 até 4K UHD` em `MainMenuScreen`.
- **Performance e estabilidade (`battleEngine.ts`, `BattleScene.ts`)**: corrigido o disparo contínuo de flashes (`lastHitTimer` agora é verificado antes da atribuição, com limite de `< 16` flashes simultâneos); aplicado *pooling* de rótulos de texto (`EM FUGA`, `CARGA!`, `FLANCO`, `RETAGUARDA`) e reinicialização de coleções/estado em `BattleScene.create()` para evitar referências antigas entre batalhas.

### Testes
- Novo teste unitário de regressão multi-exército em `src/tests/battle.test.ts` (**6/6 arquivos, 22/22 testes Vitest passando**).
- Validação E2E Playwright (`e2e/imperium.spec.ts`) ampliada com modal de guerra, checagens de overflow e captura `screenshots/12_notebook_1280x712.png`, além das resoluções `1920×1080`, `2560×1440`, `3440×1440` e `3840×2160` (0 erros de console, 0 erros de página, 0 HTTP 4xx/5xx).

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
