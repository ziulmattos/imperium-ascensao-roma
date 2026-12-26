# TASKS — IMPERIUM: A Ascensão de Roma

## FASE 0 — Arquitetura e Documentação
- [x] Definir stack e configurar `package.json`, `tsconfig.json` (strict), `vite.config.ts`, `vitest.config.ts` e `playwright.config.ts`
- [x] Criar `GAME_DESIGN_DOCUMENT.md`
- [x] Criar `ARCHITECTURE.md`
- [x] Criar `ROADMAP.md`
- [x] Criar `ART_DIRECTION.md`
- [x] Criar `GAME_BALANCE.md`
- [x] Criar `TASKS.md`
- [x] Criar `CHANGELOG.md`

## FASE 1 — Menu e Mapa Estratégico (MVP)
- [x] Gerar artes originais da sala de comando e retratos históricos (`public/assets/images/`)
- [x] Criar biblioteca vetorial `RomanIcons.tsx` e favicon SVG `public/favicon.svg` (sem emojis)
- [x] Criar `BootScene` e `StrategicMapScene` em Phaser 3 (8 territórios, zoom, pan, névoa de guerra, rios, montanhas, florestas, estradas, rotas comerciais, nuvens, tooltip)
- [x] Criar telas `MainMenuScreen` e `NewCampaignScreen`

## FASE 2 — Economia e Administração Territorial (MVP)
- [x] Implementar `economySystem.ts` e dados JSON (`territories.json`, `buildings.json`, `balance.json`)
- [x] Implementar `TerritoryDrawer` (11 atributos, impostos, 9 construções, recrutamento)
- [x] Implementar `FinanceModal` (livro-razão imperial)

## FASE 3 — Recrutamento e Movimentação Militar (MVP)
- [x] Implementar `militarySystem.ts` e `units.json` (9 categorias de tropas)
- [x] Implementar `ArmyPanel` e `MilitaryModal`
- [x] Implementar animações de deslocamento e partículas de poeira no mapa estratégico

## FASE 4 — Batalhas em Tempo Real (MVP)
- [x] Implementar `formations.ts` (7 formações), `battlePathfinding.ts` (A*), `combatResolver.ts`, `battleAI.ts` e `battleEngine.ts`
- [x] Implementar `BattleScene` isométrica 2.5D em Phaser 3 com soldados individuais animados, bosques orgânicos, clima e labels de combate sem sobreposição
- [x] Implementar `BattleHUD` (incluindo *Atacar*, *Defender*, *Flanquear*, *Carga de Cavalaria*, *Disparar Flechas* e *Recuar*) e `BattleReportModal`

## FASE 5 — Diplomacia e Inteligência Artificial (MVP)
- [x] Implementar `diplomacySystem.ts` (8 ações diplomáticas) e `strategicAI.ts`
- [x] Implementar `DiplomacyModal` com retratos e respostas da IA

## FASE 6 — Progressão Política e Turnos (MVP)
- [x] Implementar `politicsSystem.ts`, `turnEngine.ts` (10 passos), `victoryEngine.ts` e `events.json`
- [x] Implementar `PoliticsModal`, `TurnReportModal`, `EventModal` e `EndGameScreen`

## Persistência, Configurações e Qualidade
- [x] Implementar `indexedDb.ts` e `saveManager.ts` (auto-save + manual + configurações)
- [x] Implementar `SaveLoadModal` e `SettingsModal`
- [x] Implementar `soundSystem.ts` (Web Audio procedural)
- [x] Escrever e executar testes unitários Vitest (6 arquivos, 22/22 passando, incluindo regressão multi-exército)
- [x] Escrever e executar testes E2E Playwright com captura e inspeção visual de 12 screenshots (incluindo `1280×712`; 0 erros de console, 0 erros de página, 0 HTTP 404, responsividade `1280×712` a `3840×2160`)
- [x] Aplicar correções de QA `v0.1.1` (P0: múltiplos exércitos defensores/recuo e `WarConfirmModal`; P1: `TopCommandBar` e `EXTORSIVA` em `1280×712`, rodapé fixo em `TurnReportModal`, enquadramento HUD-safe e ritmo `1x` na batalha; P2: `ArmyPanel` recolhível com prévia inimiga, poeira de marcha, textos e *pooling* de labels + reset de estado em `BattleScene`)
- [x] Validar `npx tsc --noEmit` e `npm run build`

## FASE 7 — Elevação Artística AAA (`v0.2.0`)
- [x] Auditar visualmente todas as telas no navegador e congelar 13 screenshots **ANTES** (`1920×1080` e `3440×1440`)
- [x] Criar catálogo completo `ART_ASSET_CATALOG.md` (ativos integrados, derivados prontos para *drop-in*, atlas procedurais e expansões futuras com prompts individuais)
- [x] Preparar 11 novos ativos HD (`tex_ocean_mediterranean`, `tex_land_*`, `battle_terrain_*`, `tex_parchment_grain`, `portrait_general_scipio`, `victory_triumph`, `defeat_ruins`)
- [x] Reconstruir mapa estratégico como maquete 3D viva (`mapDioramaBuilder.ts`, `mapSpriteFactory.ts`, `StrategicMapScene.ts`) com litoral orgânico, biomas pintados, cidades arquitetônicas, faróis, navios com esteira em V, bosques animados e nuvens em 2 camadas
- [x] Reconstruir batalha tática em lote único `Blitter` (`battleSpriteFactory.ts`, `BattleScene.ts`) com ~450–600 soldados, estandartes, `RenderTexture` persistente de baixas/flechas/crateras, terreno panorâmico `1920×1080`/`3440×1440`, poeira, faíscas, vento, neblina móvel e chuva com relâmpagos
- [x] Elevar todas as telas e modais React (`tex_parchment_grain`, `.roman-ornate-frame`, `.roman-range`, `SaveIcon` códice selado, `HeavyArmorIcon`, medidores diplomáticos/financeiros, botões políticos simétricos, retratos distintos, banners de vitória/derrota)
- [x] Capturar 13 screenshots **DEPOIS**, validar `tsc`, `build`, Vitest (`22/22`) e Playwright E2E (`1280×712` a `3840×2160`) com 0 erros

## FASE 8 — Mapa Histórico Real do Mediterrâneo (14 Regiões • `v0.3.0`)
- [x] Gerar `src/data/territories.json` (`3200×2000`) com linhas costeiras e 56 rios reais da **Natural Earth 50m** (domínio público) + Tibre via `scripts/generate-historical-map.py` (zero frestas, zero sobreposições, 14/14 conectado)
- [x] Adicionar as 14 regiões históricas (`Itália`, `Gália`, `Hispânia`, `Britânia`, `Germânia`, `Dácia`, `Macedônia`, `Grécia`, `Ásia Menor`, `Síria`, `Judeia`, `Mesopotâmia`, `Egito`, `Norte da África`) e *Terra Incognita* envoltória
- [x] Expandir para as **6 grandes potências de 264 a.C.** (`Roma`, `Cartago`, `Gália`, `Macedônia`, `Egito Ptolomaico`, `Império Selêucida`) com 3 novos retratos pintados a óleo nativos
- [x] Implementar resolução automática determinística de combates IA vs IA e guarda de compatibilidade para saves legados de 8 regiões
- [x] Adicionar miniaturas arquitetônicas (`city_macedon`, `city_egypt`, `city_seleucid`), navios das 6 facções, palmeiras, texturas espelhadas 2×2 sem emendas, enquadramento Ultrawide `3440×1440` e grade diplomática 3 colunas
- [x] Atualizar testes Vitest (`24/24`), E2E Playwright (`1280×712` a `3840×2160`) e documentação

### Correções de QA `v0.3.1`
- [x] Preservar reservas acima do limite de batalha (cap `8 → 12` + `deployed*UnitIds`) e diferenciar retirada ordenada (`RECUANDO` / `RETIRADA`) de fuga (`EM FUGA`) mantendo sobreviventes
- [x] Corrigir tooltip preso sobre HUD/resize, ajustar zoom mínimo/limites adaptativos para Ultrawide `3440×1440` sem faixas e confinar nuvens com `GeometryMask`
- [x] Bloquear vazamento de Névoa de Guerra no `TerritoryDrawer`, atualizar `regionLabel`/selo `Capital`, melhorar rolagem de `ArmyPanel` (`• Declarar Guerra`) e tooltip de `Manter Roma`
- [x] Desabilitar tratados já ativos e centralizar 5 cards em `DiplomacyModal`, eliminar `-0 den.` em `FinanceModal`, adicionar `PortraitImage` e configurar `manualChunks` no Vite
- [x] Validar `tsc`, `build`, Vitest (`26/26`), Playwright E2E (`1280×712` a `3840×2160`, 0 erros) e publicar no GitHub Pages

### Pacote 1 — Visual & Animação HD + Biomas de Arena (`v0.4.0`)
- [x] Gerar `public/assets/images/battle_terrain_desert.jpg` (`1600×900`) e pré-carregar em `BootScene.ts`
- [x] Atualizar `battleSpriteFactory.ts` (atlas `2048px` com sprites HD culturalmente distintos para as 6 potências, sarissas macedônicas, catafractários selêucidas, marcha 4 quadros, combate 2 quadros, oficiais/centuriões, *Signifers* + bandeiras 4 quadros, `javelin`, `slash`, `dust_sand`, `olive`, `palm`)
- [x] Atualizar `BattleScene.ts`, `battleEngine.ts`, `BattleHUD.tsx` e `pt-BR.ts` com arenas por bioma, interpolação suave de formação, dardos de `auxiliares`, círculo de alcance, linhas de alvo, chevron de destino e câmera livre (`WASD`/Setas/`R`)
- [x] Validar `tsc`, Vitest (`27/27`), screenshots nos 3 biomas + Ultrawide `3440×1440`, Playwright E2E e deploy no GitHub Pages

### Pacote 2 — Linha de Batalha Coesa, 10 Formações Históricas & Controle Tático (`v0.5.0`)
- [x] Recalibrar as 7 formações originais ombro a ombro e adicionar **Falange**, **Orbis** (360° imune a flanco) e **Escaramuça** (`types.ts`, `formations.json`, `formations.ts`, `combatResolver.ts`)
- [x] Criar `src/battle/armyDeployment.ts` com os 4 presets históricos (`Acies`, `Triplex Acies`, `Muralha Cerrada`, `Meia-Lua`), geometria de arraste de linha e distribuição de alvos pela frente
- [x] Atualizar `battleEngine.ts` e `battleAI.ts` com `Manter Linha` (`formationLock` / tecla `G`), `issueLineMoveOrder`, marcha sincronizada, presets inimigos temáticos e IA em linha coesa
- [x] Criar `BattleMinimap.tsx`, integrar prévia dourada de arraste de linha, seleção dinâmica ajustada à coorte, `Shift+Clique` e barra de presets em `BattleHUD.tsx` / `BattleScene.ts`
- [x] Validar screenshots visuais (`screenshots/pacote2/`), barras `depth 7`, Playwright E2E (`1280×712` a `3840×2160`, `2.1m`, 0 erros) e deploy no GitHub Pages

### Pacote 3 — Unidades de Elite Exclusivas, Habilidades Táticas Ativas & Polimento Visual (`v0.6.0`)
- [x] Corrigir rótulo `FLORESTA` no topo pré-batalha, anti-colisão real de labels flutuantes em `BattleScene.ts`, fallback `bannerError` em `BattleReportModal.tsx` e posição de `ToastContainer.tsx` acima do rodapé em batalha
- [x] Adicionar 6 unidades de elite exclusivas (`guarda_pretoriana`, `batalhao_sagrado`, `guerreiros_jurados`, `companheiros_reais`, `carros_guerra` com foices, `catafractarios`) em `units.json`, `createInitialState.ts`, `battleSpriteFactory.ts` (atlas filtrado: 52 pares `<= 2048px`), `RomanIcons.tsx` e `TerritoryDrawer.tsx`
- [x] Criar `src/battle/battleAbilities.ts` e integrar 6 habilidades ativas (`salva_pilos` `1`, `grito_guerra` `2`, `muralha_ferro` `3`, `flechas_incendiarias` `4`, `investida_trovao` `5`, `tocar_cornu` `T`) em `combatResolver.ts`, `battleEngine.ts`, `battleAI.ts`, `gameStore.ts`, `BattleScene.ts` (auras/projéteis incendiários) e `BattleHUD.tsx`
- [x] Adicionar testes unitários em `military.test.ts` e `battle.test.ts` (`33/33` passando), inspecionar screenshots (`screenshots/pacote3/`), validar `tsc`, `build`, varredura de emojis (`0`), Playwright E2E (`1/1`, `2.0m`) e preparar deploy no GitHub Pages

### Módulo de Batalhas Históricas de Roma (`v0.7.0`)
- [x] Adicionar tipos (`types.ts`), dataset com 8 batalhas cronológicas (`historicalBattles.json`: Trasimeno, Canas, Zama, Cinoscéfalos, Magnésia, Pidna, Alésia, Nilo) e exports em `dataRegistry.ts`
- [x] Exportar `buildBattleUnit` com nomes customizados e campos históricos em `BattleResult` (`battleEngine.ts`), criar `src/historical/historicalBattleEngine.ts` e persistência IndexedDB `historical_progress` (`saveManager.ts`)
- [x] Implementar `HistoricalBattlesScreen.tsx`, botão `Batalhas Históricas (X/8)` em `MainMenuScreen.tsx`, adaptações em `BattleHUD.tsx` / `BattleReportModal.tsx`, localização `pt-BR.ts` e ações/replay no `gameStore.ts`
- [x] Corrigir ordem de `game.scene.stop(other)` antes de `shouldRestartBattle` em `PhaserContainer.tsx` e limpeza de `decalStampImg` em `BattleScene.ts`
- [x] Validar `tsc` (0 erros), Vitest (`7/7` arquivos, `36/36` testes), varredura de emojis (`0`), capturas visuais (`screenshots/historical/`), Playwright E2E (`2/2` em `2.5m`) e deploy no GitHub Pages

### Plano de Batalha Estratégico Pré-Batalha (`v0.8.0`)
- [x] Adicionar tipos de plano (`UnitBattlePlan`, `OpeningDoctrineId`, estratégias de Infantaria/Cavalaria/Atiradores) em `src/core/types.ts`
- [x] Criar `src/battle/battlePlan.ts` com 4 doutrinas de abertura, estratégias por arma, rotas encadeadas, linha prevista, `clearBattlePlan` e `executeBattlePlansOnStart`
- [x] Integrar execução na simulação (`battleEngine.ts`, `historicalBattleEngine.ts`): reserva temporizada (`6s` com liberação por proximidade `< 130px`), `targetPriority: 'high_value'`, interceptação `guardFlank` e engajamento automático pós-flanco
- [x] Atualizar `gameStore.ts` para agendar ordens da barra inferior no pré-batalha sem auto-iniciar combate e adicionar ações do Conselho de Guerra
- [x] Implementar `Shift+Clique`, seleção *marquee*, clique direito / `Shift+Clique Direito` (waypoints encadeados e ataque planejado), linha prevista fora da zona e setas tracejadas de alto contraste em `BattleScene.ts`
- [x] Atualizar `pt-BR.ts` e `BattleHUD.tsx` com painel compacto `battle-war-plan-panel` (`w-max max-w-[calc(100vw-464px)]`) e selos nos cartões de unidade
- [x] Adicionar `src/tests/battlePlan.test.ts`, estender `e2e/imperium.spec.ts`, validar `tsc`, Vitest (`8/8`, `43/43`), build, emojis (`0`), screenshots (`screenshots/battle_plan/`), E2E (`2/2` em `2.5m`) e deploy no GitHub Pages

### Elevação Gráfica Total War HD das Tropas (`v0.9.0`)
- [x] Gerar 14 pranchas mestras em estilo *Total War: Rome II* sobre fundo `#00FF00` (10 romanas completas + Elefantes de Cartago, Batalhão Sagrado, Guerreiros Jurados e Carros de Guerra egípcios)
- [x] Criar `scripts/build-hd-unit-atlas.py` (BFS exterior, limpeza de bolsões neon, *despill* verde, segmentação 2D CC, recoloração HSV preservando luminância e 3 derivações HD: Companheiros Reais, Catafractários e Falangitas)
- [x] Gerar `public/assets/sprites/hd_units_atlas.webp` (`2048×1604`, `708 KB`, 124 quadros) e `hd_units_atlas.json`, validando `00_cutout_contact_sheet.png` sem halos
- [x] Integrar `hd_units_atlas` em `BootScene.ts`, `battleSpriteFactory.ts`, `units.json` (apenas `visualSoldiers`) e `BattleScene.ts` (`unitSpritePool`, `shadowGraphics`, animação cinética e `fallenStampImg`)
- [x] Atualizar `soldados_romanos.md`, inspecionar Zama/Pidna/Nilo/`1280×712`, validar `tsc`, Vitest (`43/43`), build, emojis (`0`), E2E Playwright e deploy no GitHub Pages

### Exércitos Rivais em Arte Cultural Total War HD (`v0.9.5`)
- [x] Gerar 12 novas pranchas nativas rivais sobre fundo `#00FF00` (Waves 1–3: *Companheiros Reais*, *Catafractários*, *Falange de Sarissas*, estandartes e oficiais das 5 civilizações, *Infantaria Celta*, *Cavalaria Celta*, *Infantaria Líbia*, *Infantaria Ptolomaica* e *Cavalaria Númida*)
- [x] Atualizar `scripts/build-hd-unit-atlas.py` (`phalangite: 164×168`, `find_sheet_optional`, conversores HSV culturais, suavização do escudo púnico, proteção de elmos gauleses, realce de elefantes orientais e folha QA 5×8 `00_cutout_contact_sheet_v2.png`)
- [x] Recompilar `public/assets/sprites/hd_units_atlas.webp` (`2048×1604`, `728,2 KB`, `124` quadros) e ajustar escala da falange helenística (`0.36` para Macedônia, Selêucidas e Egito) em `src/scenes/art/battleSpriteFactory.ts`
- [x] Gerar catálogo visual e capturas ao vivo (`exercitos_rivais.md`, `exercitos_rivais_catalogo.png`, Zama, Alésia, Pidna, Magnésia, Nilo e `1280×712`), validar `tsc` (0 erros), Vitest (`43/43`), build, emojis (`0`), Playwright E2E (`2/2` em `2.5m`) e deploy no GitHub Pages

### Diversificação Completa dos Cenários de Batalha (`v0.10.0`)
- [x] Criar `scripts/build-battle-terrains.py` e sintetizar 9 mapas WebP `1600×900` não simétricos (`public/assets/images/terrains/terrain_*.webp`, `1,2 MB` total) incluindo `tunisia_steppe` (árida, sem rio) vs. `nile_delta` (vale esmeralda, dunas douradas, canais)
- [x] Adicionar `BattleEnvironmentThemeId` em `types.ts`, mapear 8/8 temas únicos em `historicalBattles.json` e 14/14 em `territories.json`, adaptar `battleEngine.ts`, `historicalBattleEngine.ts` e `pt-BR.ts`
- [x] Criar `src/scenes/art/battleEnvironmentRenderer.ts` (atlas `battle_env_props` com 17 sprites botânicos/arquitetônicos, rios contínuos sinuosos, vaus com estacas, colinas 2.5D, rochedos facetados e marcos de perímetro) e integrar em `BootScene.ts` e `BattleScene.ts`
- [x] Atualizar `HistoricalBattlesScreen.tsx`, `BattleHUD.tsx` e `BattleMinimap.tsx` com banners regionais, nomes localizados e rio contínuo no minimapa
- [x] Expandir testes em `historicalBattles.test.ts` e `battle.test.ts`, gerar `cenarios_batalha.md`, inspecionar todas as 8 batalhas + `3440×1440`, validar `tsc`, Vitest (`43/43`), build, emojis (`0`), Playwright E2E (`2/2` em `2.6m`) e deploy no GitHub Pages

### Laboratório de Performance de Batalhas (`v0.11.0` • tarefa histórica `0.9.6`)
- [x] Injetar metadados de build/Git em `vite.config.ts` e `src/vite-env.d.ts` preservando `base: './'`
- [x] Criar módulos isolados em `src/performance/` (`types.ts`, `stats.ts`, `scenarios.ts`, `environment.ts`, `collector.ts`, `exportImport.ts`, `perfLabBridge.ts`, `perfLabStore.ts`, `perfLabRunner.ts`)
- [x] Integrar `BattleSimOptions` em `battleEngine.ts`, rota `'perf_lab'` em `gameStore.ts`/`App.tsx`/`PhaserContainer.tsx` e instrumentação condicional sem otimizações globais em `BattleScene.ts` (interceptando fim de combate antes de `bumpBattleSnapshot`)
- [x] Construir UI romana retrátil (`PerformanceLabScreen.tsx`, `FrameTimeChart.tsx`, `PerfResultsPanel.tsx`, `PerfComparisonPanel.tsx`), ícones em `RomanIcons.tsx`, localização em `pt-BR.ts` e acesso em `MainMenuScreen.tsx`
- [x] Corrigir vazamento do listener de warmup entre fases, sobreposição de rótulos do eixo Y em frame times altos, atualização imediata da prévia de resolução (`3440×1440`) e largura da tabela de resultados
- [x] Corrigir consolidação e elegibilidade (`evaluateRunEligibility`, separação por série e buffer efetivo, exclusão de `resolutionMismatch`, leitura retrocompatível com `metadataWarnings` e 3 testes de regressão + 10 complementares em `performanceLab.test.ts`)
- [x] Estabilizar `e2e/performanceLab.spec.ts` em 3 casos independentes sem `waitForTimeout`, com sinais reais do Phaser/laboratório, cancelamento imediato de esperas em `perfLabRunner.ts` e verificação de integridade completa do IndexedDB (saves, preferências e progresso histórico)
- [x] Unificar fonte de versão `0.11.0` (`package.json`, `package-lock.json`, `vite.config.ts`, `vitest.config.ts`, `src/core/appVersion.ts`), exibir `v0.11.0` no menu principal e manter `labVersion: 0.9.6` / `schemaVersion: 1` separados
- [x] Criar e atualizar `docs/LABORATORIO_DE_PERFORMANCE.md` com protocolo, fórmulas, critérios de consolidação, guia Windows (Full HD e `3440×1440`) e oportunidades futuras (não implementadas)

## Pós-MVP — Próximas Expansões (Fases 8 e 9)
- [ ] Substituir os 7 ativos derivados HD (`v0.2.0`) por renders dedicados (*drop-in*) conforme prompts de `ART_ASSET_CATALOG.md`
- [ ] Batalhas navais e administração de frotas
- [ ] Corridas de bigas e arenas de gladiadores
- [ ] Cercos urbanos detalhados, espionagem e árvore de tecnologias
- [ ] Novas civilizações jogáveis e campanhas históricas alternativas
- [ ] Spritesheets em alta definição e trilha sonora orquestral original
- [ ] Otimização 4K para grandes batalhas e empacotamento offline/PWA
