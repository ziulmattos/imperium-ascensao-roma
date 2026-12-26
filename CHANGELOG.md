# CHANGELOG — IMPERIUM: A Ascensão de Roma

## [0.11.0] — 2026-12-26 — Laboratório de Performance, Consolidação Rigorosa e Estabilização E2E
### Laboratório de Performance (tarefa histórica 0.9.6)
- **Módulo modular e isolado (`src/performance/`)**: `types.ts`, `stats.ts`, `scenarios.ts`, `environment.ts`, `collector.ts`, `exportImport.ts`, `perfLabBridge.ts`, `perfLabStore.ts` e `perfLabRunner.ts`, mantendo campanha, saves, preferências e recordes históricos intactos e desligando a coleta fora do laboratório.
- **Três modos sobre a `BattleScene` e o motor real de produção**:
  - *Canas de referência*: `canas_216` via `createHistoricalBattleState` (16 formações, 2.050 combatentes, 412 miniaturas de tropa, dificuldade Legado, 1×, semente `21602`).
  - *Carga gráfica*: 500, 1.000, 2.000, 5.000 ou 10.000 miniaturas distribuídas sem perda de resto em 16 formações (8 por lado), marcha cíclica roteirizada, sem IA e sem baixas.
  - *Carga tática*: 12, 24, 48 ou 96 formações com exatamente 960 miniaturas iniciais (480 por lado), IA e combate reais em 1× (limite de 12 unidades da campanha contornado somente no laboratório).
- **Protocolo reproduzível e métricas rigorosas**: aquecimento descartável de 5 s, recriação de estado sem reload de assets, estabilização de 2 quadros, coleta real via `performance.now()` em `POST_RENDER` (30 s padrão ou 10 s rápido; `?perfTestFast=1` exclusivo para E2E), atualização de UI limitada a 4×/s, percentis `ceil(p × N)`, `1% low`, cortes de `16,67 ms` / `33,33 ms` / `50 ms`, separação explícita de CPU de simulação vs. CPU de preparação gráfica (`renderBattleFrame`), detecção de renderização por software/headless, verificação de buffer real (`RESIZE` vs. `FIT` nos presets `1920×1080`, `2560×1440` e `3440×1440`) e parada de escalada caso o FPS caia abaixo de 10 por 3 s.
- **Interface romana, comparação e exportação**: acesso pelo menu principal (`Laboratório de Performance`), painel retrátil com abas *Configuração*, *Teste ao vivo* (`FrameTimeChart` com linhas de referência) e *Resultados*, controles *Iniciar*, *Executar série*, *Cancelar (Esc)*, *Repetir*, *Comparar*, *Exportar JSON/CSV* e *Importar JSON* com validação estrita de esquema (`schemaVersion: 1`).
- **Integração mínima sem otimizações globais**: `BattleSimOptions` opcional em `stepBattleSimulation`, interceptação antes de `bumpBattleSnapshot` em `BattleScene.ts`, metadados Git/build em `vite.config.ts`, documentação em `docs/LABORATORIO_DE_PERFORMANCE.md` (incluindo guia de reprodução no Windows em Full HD e Ultrawide `3440×1440`) e suítes `src/tests/performanceLab.test.ts` e `e2e/performanceLab.spec.ts`.
- **Correções de consolidação e elegibilidade (revisão técnica)**:
  - Regra comum (`evaluateRunEligibility`) em `src/performance/stats.ts` distinguindo medições comparáveis (medianas/comparação) de execuções elegíveis para veredito, aplicada também em `PerfResultsPanel.tsx`, `PerfComparisonPanel.tsx` e exportações JSON/CSV.
  - `computeLoadMedians` e `buildConfigSignature` passam a separar por origem, `seriesId`, modo, carga, cenário, formação, atmosfera/sombras, duração, semente, modo acelerado, renderizador e tamanho efetivo do buffer (inclusive para resolução *Nativa*). A tabela de medianas exibe colunas **Série** e **Resolução**.
  - `classifyGraphicsSeries` avalia apenas a série selecionada (padrão: a mais recente, mesmo incompleta), exige 3 repetições válidas distintas por carga sem preencher lacunas com avulsas, duplicadas, importadas, de outra série ou aceleradas (`perfTestFast`), bloqueia aprovação em caso de `resolutionMismatch` (mantendo buffer real vs. CSS reduzido) e separa a carga interrompida das cargas anteriores concluídas em `low_fps_abort`.
  - `exportImport.ts` adiciona colunas de série/resolução/elegibilidade no CSV, `runEligibility` no JSON e normalização retrocompatível com `metadataWarnings` sem descartar `rawFrameIntervalsMs`.
  - 3 testes de regressão e 10 testes complementares adicionados em `src/tests/performanceLab.test.ts`.
- **Estabilização E2E do Playwright e fonte única de versão (`v0.11.0`)**:
  - Sinais observáveis reais no DOM derivados do ciclo do Phaser e do laboratório (`data-boot-done`, `data-active-scene`, `data-phase`, `data-running`, `data-lab-ready`, `data-runs-count`, `data-imported-count`, `data-last-run-id`, `data-run-id`) e cancelamento imediato de esperas (`interruptListeners` em `perfLabRunner.ts`, preservando `interruptReason === 'cancelled'` entre etapas).
  - `e2e/performanceLab.spec.ts` dividido em 3 casos independentes sem `waitForTimeout`: (1) bloqueio de controles em coleta real de 30 s (sem `perfTestFast`) e cancelamento por `Esc`; (2) execução rápida, repetição verificada por ID distinto, comparação, exportação JSON/CSV, reimportação e rejeição de arquivo incompatível; (3) integridade de saves, preferências e progresso histórico no IndexedDB, retorno ao menu sem canvas residual e abertura de Canas.
  - Versão centralizada em `package.json` (`0.11.0`), sincronizada em `package-lock.json`, injetada via `vite.config.ts`/`vitest.config.ts` e lida por `src/core/appVersion.ts` (exibida como `Edição Imperial • 264 a.C. • v0.11.0` no menu e registrada no JSON/CSV exportado, mantendo `labVersion: 0.9.6` e `schemaVersion: 1` separados).
  - Medição real de capacidade (ex.: 10.000 miniaturas em Full HD/Ultrawide) permanece pendente de execução no computador do jogador em build de produção com GPU dedicada, sem `perfTestFast`.

## [0.10.0] — 2026-12-26 — Diversificação Completa dos Cenários de Batalha (9 Cenários Regionais, Rios Contínuos e Marcos Históricos)
### 9 Mapas Topográficos Regionais Pintados (`scripts/build-battle-terrains.py`, `public/assets/images/terrains/*.webp`)
- **8/8 batalhas históricas agora possuem cenários visualmente únicos** (mais o nono tema `northern_forest` para Gália, Britânia e Germânia na campanha), sintetizados em `1600×900` WebP (`85–160 KB` cada, `1,2 MB` total) sem espelhamento simétrico, com relevo sombreado direcional NW→SE:
  - `tuscan_lakeshore` (**Lago Trasimeno**): colinas arborizadas etruscas, estrada romana de pedra e margem nevoenta do lago.
  - `apulia_plains` (**Canas / Roma**): mosaico agrícola dourado de trigo com sulcos, solo lavrado terracota e rio Áufido ao norte.
  - `tunisia_steppe` (**Zama / Cartago / Judeia**): estepe árida ocre-avermelhada sem água e sem verde exuberante (sem rio na campanha).
  - `nile_delta` (**Nilo / Egito / Mesopotâmia**): contraste oposto a Zama — vale esmeralda orgânico cercado por dunas douradas, silte escuro e canais de irrigação.
  - `greek_highlands` (**Cinoscéfalos / Grécia**): cristas diagonais de calcário cinza-prata ("Cabeças de Cão").
  - `anatolia_valley` (**Magnésia / Ásia Menor / Síria**): planície úmida sob tempestade com lama e poças discretas em ardósia.
  - `macedon_foothills` (**Pidna / Macedônia / Hispânia / Dácia**): colinas douradas e cascalho avermelhado.
  - `gallic_siege` (**Alésia**): planalto musgoso sob chuva com terraplanagens curvas de cerco romano.
  - `northern_forest` (**Gália / Britânia / Germânia**): clareira florestal primordial com urze e trilhas úmidas.

### Novo Motor Cenográfico (`battleEnvironmentRenderer.ts`, `BootScene.ts`, `BattleScene.ts`, UI e Dados)
- **Atlas procedural `battle_env_props` (`1024×512`, 17 sprites)**: vegetação regional refinada (palmeira, oliveira, cipreste, pinheiro, carvalho, acácia espinhosa de Zama, papiro do Nilo, juncos e arbustos secos) e marcos arquitetônicos posicionados estritamente no perímetro fora das faixas de combate/desdobramento (obelisco dourado, ruínas ptolomaicas, colunas dóricas, paliçadas e torres de cerco romanas, menires celtas, tendas de campanha e feixes de trigo).
- **Rios contínuos sinuosos, vaus realistas e relevo 2.5D**: substituição das pílulas azuis desconectadas por fita fluvial contínua alinhada 100% à colisão de `rio`/`vau` com corrente animada curva, bancos rasos de cascalho com estacas de madeira, colinas esculpidas de 24 vértices e rochedos isométricos facetados.
- **Integração completa**: novo tipo `BattleEnvironmentThemeId` em `types.ts`, temas em `historicalBattles.json` e `territories.json`, regras regionais em `battleEngine.ts`, nomes em `pt-BR.ts`, banners e subtítulos em `HistoricalBattlesScreen.tsx` / `BattleHUD.tsx` e rio contínuo em `BattleMinimap.tsx`.

### Verificações
- `npx tsc --noEmit`: 0 erros • Vitest: **8/8 arquivos, 43/43 testes passando** (incluindo unicidade dos 8 cenários e Cartago sem rio vs. Egito com rio e vaus) • Build limpo (`dist/assets/images/terrains/` `1.2M`) • Varredura de emojis: `0` ocorrências • QA visual (`00_terrains_contact_sheet.png`, `cenarios_zama_vs_nilo.png`, `cenarios_8_batalhas_grade.png`, `sc_01`–`sc_10` incluindo `3440×1440` com `overflowX: false`, zero erros de console/página/HTTP) • Playwright E2E: **2/2 passando em 2.6m** (campanha `2.2m` + batalhas históricas `25.6s`).

## [0.9.5] — 2026-12-26 — Exércitos Rivais em Arte Cultural Total War HD
### 12 Novas Pranchas Nativas dos Povos Rivais (`scripts/build-hd-unit-atlas.py`, `public/assets/sprites/hd_units_atlas.webp`, `hd_units_atlas.json`)
- **Total de 16 pranchas mestras nativas rivais** (4 da `v0.9.0` + 12 novas na `v0.9.5`), mantendo o atlas único WebP **`2048×1604`** (`728,2 KB`, **`124` quadros**, zero halos verdes e zero avisos de recorte):
  - **Elites orientais e falanges (Wave 1)**: *Companheiros Reais* da Macedônia (cavalo negro-carvão, manto púrpura real, lança *xyston*), *Catafractários Reais* Selêucidas (barda lamelar aço-bronze da cabeça aos cascos e *kontos*) e *Falange de Sarissas* macedônia (*pelta* com Sol de Vergina).
  - **Estandartes e comandantes culturais próprios (Wave 2)**: Cartago (**Sinal de Tanit** e oficial com *falcata*), Gália (**Javali Celta** em bronze e chefe alado com torque dourado), Macedônia (**Sol de Vergina** em *vexillum* púrpura e estrategista com *kopis*), Egito Ptolomaico (**Falcão de Hórus** e comandante com elmo de cobra e *khopesh*) e Império Selêucida (**Âncora Imperial** e estrategista de elmo ático prateado).
  - **Infantaria e cavalaria culturais de linha (Wave 3)**: *Infantaria Celta* e *Cavalaria Nobre Celta* (calça xadrez, cota de malha e escudos *La Tène*), *Infantaria Líbia* (*thorakitai* com *thureos* azul-cobalto), *Infantaria Ptolomaica* (*shendyt* branco e escudo arqueado turquesa-ouro) e *Cavalaria Númida* (dardos em galope leve).
- **Refinamentos de pipeline e escala (`build-hd-unit-atlas.py`, `battleSpriteFactory.ts`)**:
  - Novos conversores HSV preservando pele/metal/madeira (`recolor_blue_to_faction`, `recolor_purple_to_faction`, suavização sem manchas em `recolor_sacred_to_punic_spearmen`, `derive_hellenistic_cavalry`, `tint_gaul_variant` protegendo elmos de bronze e realce terracota/turquesa nas mantas dos elefantes).
  - Escala de falange elevada (`0.36`, quadro `phalangite: 164×168`) para Macedônia, Selêucidas (*Escudos de Prata*) e Egito Ptolomaico (*Falange do Nilo*).
  - **Nota transparente**: a onda opcional 4 (`hd_eastern_archers` e `hd_mediterranean_skirmisher`) atingiu o limite temporário de cota de geração de imagens; portanto, `arqueiros` rivais (e `maquinas_cerco`) permanecem como sprites HD recoloridos por facção, enquanto `infantaria_leve` e `auxiliares` utilizam variantes tonais das silhuetas culturais de cada povo.

### Verificações
- `npx tsc --noEmit`: 0 erros • Vitest: **8/8 arquivos, 43/43 testes passando** • Build de produção limpo (`hd_units_atlas.webp` `729 KB` + `.json` `44 KB`) • Varredura de emojis: `0` ocorrências • QA visual (`00_cutout_contact_sheet_v2.png`, `exercitos_rivais_catalogo.png`, **Zama**, **Alésia**, **Pidna**, **Magnésia**, **Nilo** e `1280×712` com `overflowX: false`, zero erros de console/página/HTTP) • Playwright E2E: **2/2 passando em 2.5m** (campanha `2.1m` + batalhas históricas `23.2s`).

## [0.9.0] — 2026-12-25 — Elevação Gráfica Total War HD dos Soldados e Unidades de Batalha
### Miniaturas Históricas Pintadas em Alta Definição (`scripts/build-hd-unit-atlas.py`, `public/assets/sprites/hd_units_atlas.webp`, `hd_units_atlas.json`)
- **Atlas único WebP `2048×1604` (`708 KB`, 124 quadros, zero halos verdes)** empacotando miniaturas realistas no estilo *Total War: Rome II* com ângulo isométrico 3/4, iluminação solar superior esquerda e recorte alfa via BFS exterior + *despill* + segmentação por componentes conectados 2D (preservando lanças, arcos, cordas e a pedra do onagro):
  - **10 pranchas nativas de Roma**: *Guarda Pretoriana* (`march`/`fight`/`testudo`), *Legionários* em *lorica segmentata* (`march`/`fight`/`testudo`), *Infantaria Pesada* republicana (`march`/`fight`/`testudo`), *Infantaria Leve (Vélites)* com pele de lobo, *Lanceiros (Triários)*, *Arqueiros (Sagittarii)*, *Auxiliares* com dardos *veruta*, *Cavalaria (Equites)*, *Máquinas de Cerco (Onagro)* com artilheiro, e Comando (*Centurião* com *phaleræ* + *Aquilifer* com pele de leão e estandarte *SPQR*).
  - **4 pranchas nativas rivais**: *Elefantes de Guerra* de Cartago (com torre *howdah*), *Batalhão Sagrado* (escudo branco de Tanit), *Guerreiros Jurados* gauleses (torque dourado e escudo hexagonal) e *Carros de Guerra* egípcios com foices de bronze.
  - **Derivações HD preservando luminância (HSV)**: recoloração seletiva das classes compartilhadas para as 5 facções rivais (sem alterar pele, metal ou madeira) e 3 derivações exclusivas (*Companheiros Reais* em cavalo negro/púrpura real, *Catafractários Reais* em barda metálica aço-bronze/âmbar, e *Falangitas* helenísticos macedônios/selêucidas) devido ao limite temporário da quota de geração de imagem.

### Integração WebGL, Sombras de Contato e Animação Cinética (`BootScene.ts`, `battleSpriteFactory.ts`, `units.json`, `BattleScene.ts`)
- **`BootScene.ts`**: pré-carregamento do atlas `hd_units_atlas` (`.webp` + `.json` em formato TexturePacker JSON Hash).
- **`battleSpriteFactory.ts`**: exportação de `HD_UNITS_ATLAS_KEY`, `getHdSoldierFrameName`, `getHdOfficerFrameName`, `getHdBannerFrameName`, `getHdUnitRenderScale` e `getHdShadowMetrics` (mantendo o atlas procedural legado como fallback e para projéteis/VFX/árvores).
- **`units.json`**: recalibração apenas de `visualSoldiers` (`32` legionários, `30` pretorianos/lanceiros, `28` pesada/leve/jurados, `26` auxiliares, `24` arqueiros, `16` cavalarias, `8` carros, `6` elefantes, `4` máquinas de cerco) mantendo todos os atributos de combate inalterados.
- **`BattleScene.ts`**: pool reutilizável `unitSpritePool` (1 único *batch* WebGL na `depth 6`), camada de sombras ovais direcionais `shadowGraphics` (`depth 5.5`), animação cinética por soldado (salto/inclinação na marcha, estocada e alternância `march`/`fight` no corpo a corpo, pose de disparo à distância, `testudo`, balanço ao vento do *Aquilifer*) e carimbo de baixas realistas via `fallenStampImg` separado de `decalStampImg`.

### Verificações
- `npx tsc --noEmit`: 0 erros • Vitest: **8/8 arquivos, 43/43 testes passando** • Build de produção limpo (`hd_units_atlas.webp` `708 KB` + `.json` `44 KB`) • Varredura de emojis: `0` ocorrências • QA visual (`00_cutout_contact_sheet.png`, `soldados_romanos_catalogo.png`, close-up em **Zama**, **Pidna**, **Nilo** e `1280×712`): zero halos verdes, zero overflow, zero erros de console/página/HTTP • Playwright E2E executado antes do deploy.

## [0.8.0] — 2026-12-25 — Plano de Batalha Estratégico Pré-Batalha (Conselho de Guerra)
### Estratégias por Arma, Doutrinas de Abertura e Rotas Planejadas (`types.ts`, `battlePlan.ts`, `battleEngine.ts`, `historicalBattleEngine.ts`, `gameStore.ts`)
- **Novo módulo puro `src/battle/battlePlan.ts`** (compatível com Campanha e Batalhas Históricas):
  - **Estratégias por Arma**:
    - *Infantaria*: `Avançar Linha`, `Sustentar`, `Choque Central` e `Reserva (6s)` (atraso temporizado com liberação imediata se inimigo aproximar a `< 130px`).
    - *Cavalaria*: `Flanco Norte`, `Flanco Sul`, `Pinça Alas`, `Proteger Flancos` (`guardFlank` interceptando cavalaria inimiga a `<= 280px` ou qualquer ameaça a `<= 160px`) e `Carga Frontal`.
    - *Atiradores*: `Apoio de Linha`, `Alvos Prioritários` (`high_value`: prioriza elefantes, carros de guerra, máquinas de cerco, catafractários e elites) e `Escaramuça`.
  - **4 Doutrinas de Abertura de 1 clique**: *Martelo e Bigorna*, *Pinça (Canas)*, *Defesa Firme* e *Assalto Geral* (combinando preset de disposição + estratégias das 3 armas).
  - **Agendamento sem auto-início**: clicar em `Atacar`, `Defender`, `Flanquear`, `Carga de Cavalaria` ou `Disparar Flechas` durante o pré-batalha agora grava `battlePlan` nas unidades e mantém `phase === 'deployment'` até o jogador acionar `Iniciar Batalha`.
  - **Execução fiel na simulação (`executeBattlePlansOnStart`)**: expande waypoints via A* (`findBattlePath`), respeita `Manter Linha` (`formationLock`), e faz unidades em `flank` engajarem automaticamente pela retaguarda/flanco ao concluir seus waypoints.

### Mesa de Guerra Interativa e HUD (`BattleScene.ts`, `BattleHUD.tsx`, `pt-BR.ts`)
- **Controles pré-batalha no canvas**: `Shift+Clique` multi-seleciona coortes, arraste esquerdo em espaço vazio faz seleção *marquee*, clique direito traça rota ou ataque planejado (`Shift+Clique Direito` encadeia até 5 waypoints + ataque), e arraste direito fora da zona dourada (`x > 580`) planeja linha de avanço futura sem teletransportar as tropas.
- **Setas táticas da Mesa de Guerra**: renderização tracejada com contorno escuro para alto contraste sobre areia/grama (ouro: movimento, carmesim: ataque/carga + anel no alvo, âmbar: flanco/salva, azul aço: defesa/arco defensivo, anel duplo dourado: reserva temporizada).
- **Painel compacto do Conselho de Guerra (`battle-war-plan-panel`)**: duas linhas enxutas (`w-max max-w-[calc(100vw-464px)]`) com `Disposição`, `Plano`, `Ordens por Arma`, `Limpar Plano`, contadores por arma e selos dourados do plano nos cartões de unidade.

### Verificações
- `npx tsc --noEmit`: 0 erros • Vitest: **8/8 arquivos, 43/43 testes passando** (incluindo 7 novos testes em `battlePlan.test.ts`) • Varredura de emojis: `0` ocorrências • QA visual (`screenshots/battle_plan/`, `1280×712` com painel `117px` e rodapé `125px`, `1920×1080` com painel `92px` e rodapé `100px`, `3440×1440`): zero overflow, zero colisão com minimapa, zero erros de console/página • Playwright E2E: **2/2 passando em 2.5m** (campanha `2.1m` + batalhas históricas `23.9s`).

## [0.7.0] — 2026-12-25 — Módulo de Batalhas Históricas de Roma (8 Batalhas Avulsas)
### Catálogo Histórico e Motor Autônomo (`types.ts`, `historicalBattles.json`, `dataRegistry.ts`, `historicalBattleEngine.ts`, `battleEngine.ts`)
- **8 batalhas clássicas em ordem cronológica (`217 a.C. – 47 a.C.`)**, cobrindo todas as 5 potências rivais e todas as 6 unidades de elite exclusivas (+ `legionarios`), com topografia dedicada (vaus, rios, florestas, colinas, clima e bioma) e sem obstáculos nas zonas de desdobramento:
  - **Lago Trasimeno (`217 a.C.`)** — Caio Flamínio vs Aníbal Barca (Cartago • Floresta/Neblina • Difícil)
  - **Canas (`216 a.C.`)** — Lúcio Emílio Paulo vs Aníbal Barca (Cartago • Planície/Ensolarado • Lendária)
  - **Zama (`202 a.C.`)** — Públio Cornélio Cipião Africano vs Aníbal Barca (Cartago • Deserto/Ensolarado • Moderada)
  - **Cinoscéfalos (`197 a.C.`)** — Tito Quíncio Flaminino vs Filipe V (Macedônia • Colinas/Neblina • Moderada)
  - **Magnésia (`190 a.C.`)** — Lúcio Cornélio Cipião Asiático vs Antíoco III (Selêucidas • Planície/Chuva • Difícil)
  - **Pidna (`168 a.C.`)** — Lúcio Emílio Paulo Macedônico vs Perseu (Macedônia • Colinas/Ensolarado • Moderada)
  - **Alésia (`52 a.C.`)** — Caio Júlio César vs Vercingetórix (Gália • Floresta do Norte/Chuva • Difícil)
  - **Nilo (`47 a.C.`)** — Caio Júlio César vs Ptolomeu XIII (Egito • Deserto/2 Vaus • Moderada)
- **Novo módulo `src/historical/historicalBattleEngine.ts`**: constrói `BattleState` autônomo (`createHistoricalBattleState`), resume tropas/elites (`summarizeHistoricalRoster`) e registra recordes preservando vitórias anteriores (`recordHistoricalBattleOutcome` + `getHistoricalCompletionSummary`).
- **Persistência IndexedDB (`saveManager.ts`)**: `saveHistoricalProgress` / `loadHistoricalProgress` em `SETTINGS_STORE` (`key: 'historical_progress'`), salvando tentativas, vitórias, melhor dificuldade (`Cônsul > Legado > Recruta`), `%` de sobreviventes e melhor tempo.

### Interface, Replay Limpo e Adaptações de Batalha (`MainMenuScreen.tsx`, `HistoricalBattlesScreen.tsx`, `BattleHUD.tsx`, `BattleReportModal.tsx`, `PhaserContainer.tsx`, `BattleScene.ts`, `gameStore.ts`, `pt-BR.ts`)
- **Novo acesso no Menu Principal**: botão `Batalhas Históricas` com contador de vitórias (`X/8`), compacto para caber em `1280×712`.
- **Nova tela `HistoricalBattlesScreen.tsx`**: cronologia filtrável por potência rival, dossiê completo com banner do terreno, comandantes frente a frente (sem truncar nomes longos), *Contexto Histórico*, *Nota Tática*, *Ordem de Batalha* com selos `Elite`, barra fixa inferior de dificuldade (`Recruta`, `Legado`, `Cônsul`) e `Comandar Batalha`. Contraste instantâneo nos cartões selecionados sem flash de transição CSS.
- **HUD e Relatório dedicados**: `BattleHUD.tsx` exibe título/ano/local histórico e botão `Batalhas` para retornar ao catálogo; `BattleReportModal.tsx` apresenta *Desfecho Histórico*, `%` de sobreviventes, `Jogar Novamente` e `Voltar às Batalhas Históricas` sem alterar a campanha nem gravar autosave de campanha.
- **Correção de ciclo de vida Phaser (`PhaserContainer.tsx`, `BattleScene.ts`)**: `battleSeq` reinicia `BattleScene` no replay e destrói `decalStampImg` no `shutdown`; `game.scene.stop(other)` agora sempre executa **antes** de `shouldRestartBattle`, impedindo que `StrategicMapScene` continue rodando por trás do combate.

### Verificações
- `npx tsc --noEmit`: 0 erros • Vitest: **7/7 arquivos, 36/36 testes passando** (incluindo `historicalBattles.test.ts`) • Varredura de emojis: `0` ocorrências • QA visual (`screenshots/historical/`, `1280×712`, `1920×1080`, `3440×1440`): zero overflow, zero erros de console/página/HTTP • Playwright E2E: **2/2 passando em 2.5m** (campanha `2.1m` + batalhas históricas `21.2s`).

## [0.6.0] — 2026-12-25 — Pacote 3 de Batalha: 6 Unidades de Elite Exclusivas, 6 Habilidades Táticas Ativas e Polimento Visual
### Ajustes Visuais de QA (`BattleScene.ts`, `BattleReportModal.tsx`, `ToastContainer.tsx`)
- **Rótulo `FLORESTA` no topo da arena**: bosques próximos à borda superior (`f.y < 240`) agora exibem o rótulo abaixo da copa (`f.y + f.radiusY + 12`), evitando proximidade com a barra de presets pré-batalha.
- **Anti-colisão real nos flashes de combate**: substituído o deslocamento fixo por empilhamento vertical baseado em `placedLabels` (`Math.abs(p.x - fl.x) < 92 && Math.abs(p.y - floatY) < 18`), eliminando sobreposição entre avisos como `CARGA!`, `PILUM!`, `REAGRUPAR!` e `GRITO DE GUERRA!`.
- **Fallback no banner do relatório de batalha**: `BattleReportModal.tsx` trata erros de carga com `bannerError` e gradiente imperial/bronze sem ícone de imagem quebrada.
- **Posição de avisos (`ToastContainer.tsx`)**: durante a batalha, toasts agora aparecem acima do rodapé (`bottom-[204px]`) sem cobrir cartões de unidade em `1280×712`.

### 6 Unidades de Elite Exclusivas (`types.ts`, `units.json`, `createInitialState.ts`, `battleSpriteFactory.ts`, `RomanIcons.tsx`, `TerritoryDrawer.tsx`)
- **1 tropa exclusiva por potência** (com selo dourado `Elite` e lista de `Habilidades:` no painel de recrutamento e filtro `UNIT_BY_ID[ut].factions.includes(fac.id)` mantendo o atlas em **52 pares <= 2048px**, único *draw call* `Blitter`):
  - **Roma — Guarda Pretoriana**: couraça muscular dourada, manto púrpura-carmesim, *scutum* alado dourado e pilo/gládio; habilidades `Salva de Pilos`, `Muralha de Ferro` e `Grito de Guerra`.
  - **Cartago — Batalhão Sagrado**: túnica branca, elmo coríntio com pluma turquesa, escudo branco *aspis* de Tanit e lança longa; `Muralha de Ferro`.
  - **Gália — Guerreiros Jurados**: cota de malha, manto xadrez dourado, elmo com chifres dourados, espada celta larga e escudo hexagonal pintado; `Grito de Guerra` com choque moral (`-8`) em inimigos próximos.
  - **Macedônia — Companheiros Reais**: cavalaria pesada de choque com gualdrapa púrpura-dourada, elmo beócio dourado e lança *xyston*; `Investida Trovão`.
  - **Egito — Carros de Guerra**: biga ptolomaica de dois cavalos com rodas raiadas, **foices de bronze**, cabine dourada com disco solar, condutor de *nemes* e pose `fallen` de carro tombado; `Investida Trovão`.
  - **Império Selêucida — Catafractários Reais**: cavalo e cavaleiro totalmente encouraçados em escamas, elmo mascarado e lança *kontos*; `Investida Trovão`.
- Unidades exclusivas integradas aos exércitos iniciais preservando exatamente a contagem de coortes existente (`army_rome_1`: 5, `army_rome_2`: 4, fusão: 9).

### 6 Habilidades Táticas Ativas & IA (`battleAbilities.ts`, `combatResolver.ts`, `battleAI.ts`, `battleEngine.ts`, `BattleHUD.tsx`, `BattleScene.ts`, `gameStore.ts`, `pt-BR.ts`)
- **Novo módulo `src/battle/battleAbilities.ts`** com recargas, durações, auras no solo e atalhos `1`–`5` e `T`:
  - **`Salva de Pilos` (`1`)**: disparo imediato de dardos (`+45%` dano, `-7` moral, alcance `175px`).
  - **`Grito de Guerra` (`2`)**: `+28%` ataque (`+38%` Jurados), `+16%` velocidade e `+10` moral por `8s`.
  - **`Muralha de Ferro` (`3`)**: `+40%` defesa, `+35%` defesa contra projéteis, `-45%` dano moral recebido e `-35%` velocidade por `9s`.
  - **`Flechas Incendiárias` (`4`)**: projéteis `fire_arrow`/`fire_stone` com halo de brasa e faíscas (`+30%` dano, bônus extra `+35%` contra elefantes/carros e dano moral ampliado) por `8s`.
  - **`Investida Trovão` (`5`)**: ativa carga total, `+32%` velocidade, `+38%` impacto de carga e `-12` fadiga por `7s`.
  - **`Tocar Cornu` (`T`)**: comando global (`+14` moral, `-12` fadiga, reagrupa tropas em fuga com `>18%` efetivo).
- **IA inimiga tática**: utiliza `Tocar Cornu`, `Muralha de Ferro`, `Grito de Guerra`, `Investida Trovão`, `Flechas Incendiárias` e `Salva de Pilos` contextualmente.
- **Testes e validação**: `npx tsc --noEmit` (0 erros) • Vitest **6/6 arquivos, 33/33 testes passando** (incluindo exclusividade de recrutamento e todas as 6 habilidades) • Varredura de emojis: `0` ocorrências • QA visual em `screenshots/pacote3/` (`1280×712` com `footerHeight: 155px`, `1920×1080` e `3440×1440` com `footerHeight: 130px`, 0 erros/overflows/avisos de atlas) • Playwright E2E **1/1 passando em 2.0m**.

## [0.5.0] — 2026-12-24 — Pacote 2 de Batalha: Linha Coesa, 10 Formações Históricas, Presets e Controle Tático
### Formações Históricas Ombro a Ombro (`types.ts`, `formations.json`, `formations.ts`, `combatResolver.ts`)
- **Espaçamento cerrado e frentes largas**: recalibração das 7 formações originais (`Linha`, `Coluna`, `Cunha`, `Defensiva`, `Testudo`, `Flancos Reforçados`, `Reserva Estratégica`) para blocos coesos escudo-a-escudo sem buracos.
- **3 novas formações clássicas (total de 10)**:
  - **Falange**: muralha ultra-cerrada de lanças (`antiCavalryMod: 1.48`, contra-ataque frontal `+22%` contra cavalaria/elefantes, perda do bônus frontal e vulnerabilidade `+28%` nos flancos/retaguarda).
  - **Orbis**: círculo defensivo romano em anéis concêntricos com escudos voltados 360° para fora (`immuneToFlank: true`, anula penalidades de dano e moral de flanco/retaguarda).
  - **Escaramuça**: ordem aberta voltada para reduzir dano de projéteis (`missileDefenseMod: 1.55`) e manobrar rápido.

### Desdobramento Coeso, Presets, Arraste de Linha e IA (`armyDeployment.ts`, `battleEngine.ts`, `battleAI.ts`)
- **Novo módulo `src/battle/armyDeployment.ts`**: separa automaticamente infantaria de frente (centro para fora), suporte à distância (protegido atrás) e cavalaria (fechada nas alas), com **4 presets pré-batalha de 1 clique**: *Linha Contínua (`Acies`)*, *Triplex Acies* (duas linhas em *quincunx*), *Muralha Cerrada* e *Meia-Lua (Canas)*.
- **Marcha em Formação Travada (`Manter Linha` / tecla `G`)**: grupos selecionados marcham alinhados na velocidade efetiva mínima da formação até entrar no raio de choque; `issueAttackNearestOrder` distribui automaticamente os alvos ao longo da frente inimiga (`assignFrontLineTargets`) em vez de concentrar todas as coortes no mesmo inimigo.
- **Arraste de Linha com Botão Direito (estilo *Total War*)**: desenha prévia visual dourada com blocos rotacionados e setas de *facing* durante o arraste, posicionando todas as unidades selecionadas ao longo do segmento (com atiradores automaticamente 64px atrás).
- **IA inimiga em linha coesa**: facções adversárias entram em presets temáticos (`Falange Cerrada` para Macedônia/Selêucidas, `Meia-Lua` para Cartago, `Acies` para demais), avançam com infantaria sincronizada e distribuída, mantêm arqueiros atrás da linha e usam cavalaria apenas para contornar as alas.
- **Separação e rotação suaves**: ajuste de colisão lateral (`44px` aliados / `42px` inimigos) evitando repulsão caótica no choque, raio de engajamento `60px` e rotação suave até `desiredFacing`.

### Interface, Minimapa Interativo e Câmera (`BattleMinimap.tsx`, `BattleHUD.tsx`, `BattleScene.ts`, `gameStore.ts`, `pt-BR.ts`)
- **Novo `BattleMinimap.tsx`**: mapa tático interativo em `<canvas>` (`requestAnimationFrame`, sem re-render React) com feições do terreno, blocos orientados por *facing* na cor real de cada facção e retângulo clicável/arrastável da câmera.
- **Seleção e leitura aprimoradas**: todas as tropas já iniciam selecionadas na pré-batalha, suporte a `Shift+Clique` em cartões e unidades no canvas, elipse de seleção ajustada ao contorno real da coorte, barras de efetivo/moral em camada dedicada (`depth 7`, nunca encobertas por coortes vizinhas), espaçamento vertical calibrado para sprites 2.5D altos e rótulo `FLORESTA` elevado acima das copas.
- **Testes**: `npx tsc --noEmit` (0 erros) • Vitest **6/6 arquivos, 31/31 testes passando** (incluindo `orbis`, `falange`, 4 presets, `issueLineMoveOrder` e distribuição de alvos) • QA visual em `screenshots/pacote2/` (`1280×712`, `1920×1080`, `3440×1440`, 0 erros/overflows) • Playwright E2E **1/1 passando em 2.1m** (0 erros de console, página ou HTTP).

## [0.4.0] — 2026-12-24 — Pacote 1 de Batalha: Sprites HD Culturais, Animação 4 Quadros, Oficiais e Biomas de Arena
### Gráficos HD e Identidade Cultural das 6 Potências (`battleSpriteFactory.ts`)
- **Atlas `2048px` em lote único (`Blitter`)** com sprites maiores e sombreamento em 3 tons + luz quente de topo-esquerda (`48×54` infantaria, `60×56` lanceiros/piqueiros, `64×56` cavalaria, `76×62` máquinas de cerco, `82×68` elefantes):
  - **Roma**: *lorica segmentata* em bandas de aço, *galea* com proteções faciais, *pilum* na marcha e *scutum* curvo com raios alados dourados (*fulmina*).
  - **Macedônia**: **sarissas longuíssimas** inclinadas para a frente, elmo beócio/púrpura e *aspis* com Sol de Vergina de 8 raios.
  - **Gália**: mantos xadrez/listrados, guerreiros leves de tronco nu com pintura *woad* azul, elmos alados/chifres na infantaria pesada e escudos ovais listrados com *spina*.
  - **Cartago**: escudos redondos com crescente/Tanit e elefantes com torre (*howdah*) blindada e escudos nas laterais.
  - **Egito**: saiotes de linho *kalasiris*, toucados *nemes* turquesa/ouro, disco solar alado e espadas curvas (*khopesh*).
  - **Império Selêucida**: couraças de escamas de bronze, escudos prateados (*Argyraspides*), **cavalaria *catafractária* blindada** e elefantes com testeira de bronze.
- **Animações mais fluidas**: ciclo de marcha de **4 quadros** (`march0..3`), combate em **2 quadros** (`fight0`/`fight1` cobrindo puxada de arco, braço de catapulta e golpe de tromba), **Oficial da Coorte** (Centurião com crista transversal para infantaria romana e comandantes culturais para rivais) e **Porta-Estandarte (*Signifer*) + bandeira em 4 quadros**.
- **Novos projéteis e VFX**: dardos **`javelin_R`/`javelin_L`** (salva dupla para `auxiliares`), lampejos de golpe de aço (`slash_R`/`slash_L`), poeira dourada desértica (`dust_sand`) e novas árvores procedurais (`battle_tree_olive`, `battle_tree_palm`).

### Arenas por Bioma, Transições e Leitura Tática (`BattleScene.ts`, `BootScene.ts`, `battleEngine.ts`)
- **Nova pintura HD `public/assets/images/battle_terrain_desert.jpg` (`1600×900`)**: arena árida/desértica para `Norte da África`, `Egito`, `Judeia` e `Mesopotâmia`, com palmeiras ao redor de oásis/vau, águas turquesa e iluminação solar mais quente.
- **Biomas completos**: `Deserto` (palmeiras/areia), `Mediterrâneo` (ciprestes/oliveiras/calcário) e `Norte` (pinheiros/carvalhos/ardósia); trilha orgânica de terra cruzando a arena e rótulos discretos (`COLINA +20%`, `FLORESTA`, `VAU`) elevados acima das copas.
- **Transição animada de formações**: interpolação suave por soldado ao trocar `Linha → Testudo`, `Cunha`, etc. (tanto na preparação quanto em combate), ativando passo de marcha durante o reposicionamento.
- **Leitura tática e câmera livre**: círculo de alcance dourado para atiradores selecionados, linha/anel pulsante no alvo inimigo, chevron dourado no destino final, movimentação livre de câmera (`WASD`/Setas) e tecla `R` para centralizar.
- **Testes e build**: `npx tsc --noEmit` (0 erros) • Vitest **6/6 arquivos, 27/27 testes passando** (novos testes de bioma e disparo de `javelin`) • Playwright E2E e screenshots visuais em 3 biomas + Ultrawide `3440×1440`.

## [0.3.1] — 2026-12-24 — Correções de QA da v0.3.0 (Reservas, Retirada, Tooltip, Ultrawide, Névoa e UI)
### Corrigido e Aprimorado
- **Batalha tática — reservas e retirada ordenada (`types.ts`, `battleEngine.ts`, `BattleScene.ts`, `BattleHUD.tsx`, `gameStore.ts`, `pt-BR.ts`)**:
  - Limite de unidades desdobradas ampliado de `8` para `12` por lado, com rastreamento explícito (`deployedPlayerUnitIds` / `deployedEnemyUnitIds`) para que unidades excedentes em reserva (incluindo fusões de legiões como `9+` ou `13+` unidades) sejam preservadas intactas após o combate em vez de perdidas silenciosamente.
  - Distinção entre fuga por moral (`isRouting` / `EM FUGA`) e retirada tática ordenada (`order === 'retreat'` / `RECUANDO`, cancelável por nova ordem antes de cruzar a borda); unidades que deixam a arena pela borda agora recebem `isRetreated = true` mantendo todos os sobreviventes intactos (`RETIRADA`) no relatório de batalha.
  - Zona inicial de posicionamento ajustada (`safeTop = 160`, `safeBottom = fieldH - 215`, `moveDeploymentUnit` `y >= 145`) para manter a unidade superior dentro da caixa dourada.
- **Tooltip preso e Ultrawide 21:9 sem faixas (`StrategicMapScene.ts`, `MapTooltip.tsx`, `gameStore.ts`)**:
  - `hoveredTerritoryId` limpo imediatamente ao mover o cursor para a `TopCommandBar` (`y < 64`) ou qualquer elemento do HUD fora do `<canvas>`, em `pointerleave`/`gameout`, ao iniciar clique/arrasto/zoom, ao abrir modais/ultimato de guerra e em eventos `resize`/`blur`; tooltip desloca-se automaticamente para a esquerda próximo ao `ArmyPanel`.
  - Zoom mínimo e limites de câmera adaptativos à proporção do viewport (`getMinZoom`, `getMaxZoom`, `applyCameraBounds`), eliminando faixas laterais escuras em `3440×1440` Ultrawide e `1280×712`.
  - Nuvens volumétricas confinadas aos limites do mapa via `GeometryMask` (sem vazar fora da moldura cartográfica).
- **Privacidade de Névoa de Guerra e subtítulos geográficos (`TerritoryDrawer.tsx`, `territories.json`, `generate-historical-map.py`)**:
  - Províncias sob névoa de guerra agora exibem apenas dados públicos (cultura, terreno, acesso marítimo e domínio) com aviso de inteligência militar, ocultando população, riqueza, guarnição, construções e forças estacionadas.
  - Rótulos `regionLabel` tornados puramente geográficos (`Península Itálica`, `Balcãs Setentrionais`, `Vale e Delta do Nilo`, `Magrebe e Golfo de Cartago`) e selo `Capital` exibido apenas enquanto o território pertence ao dono inicial; abas resetam para `Visão Geral` ao selecionar província rival.
- **Responsividade e polimento de modais (`TerritoryDrawer.tsx`, `ArmyPanel.tsx`, `TopCommandBar.tsx`, `DiplomacyModal.tsx`, `FinanceModal.tsx`)**:
  - `TerritoryDrawer` limitado a `max-h-[calc(100vh-6rem)]` (`w-[320px] xl:w-[360px]`); `ArmyPanel` com rolagem interna (`max-h-44`) nos destinos e rótulo `• Declarar Guerra` distinto de `• Atacar`.
  - `TopCommandBar`: tooltip explicativo no progresso `Meta` / `Manter Roma 0/3`.
  - `DiplomacyModal`: botões de tratados já ativos (`Acordo Comercial`, `Passagem Militar`, `Aliança`, `Tributo`, `Vassalagem`) e `Presente (200 den.)` sem saldo agora ficam desabilitados com `title`; grade `xl:grid-cols-6` centraliza os 5 cards (3 no topo + 2 centralizados abaixo) com cabeçalhos alinhados (`min-h-[110px]`).
  - `FinanceModal`: valores zerados de despesa exibidos como `0 den.` (em vez de `-0 den.`).
- **Fallback de retratos e code-splitting (`PortraitImage.tsx`, `vite.config.ts`)**:
  - Novo componente `PortraitImage` com medalhão romano monograma em caso de erro de carga (evitando texto `alt` estourado).
  - `manualChunks` no Vite separando `vendor-phaser` (`1.48 MB`), `vendor-react` (`224 kB`), `data-map` (`91 kB`) e `index` (`267 kB`), eliminando o aviso de chunk único `> 2000 kB`.

### Testes
- `npx tsc --noEmit`: 0 erros • Vitest: **6/6 arquivos, 26/26 testes passando** (incluindo preservação de 9/13 unidades e retirada ordenada/cancelável) • Playwright E2E: **1/1 passando em 2.1m** (com checagens de `map-tooltip`, sem `-0 den.`, botão de acordo comercial do Egito desabilitado, `1280×712` e captura `13_ultrawide_3440x1440.png`; 0 erros de console, página ou HTTP).

## [0.3.0] — 2026-12-24 — Mapa Histórico Real do Mediterrâneo (14 Regiões e 6 Potências de 264 a.C.)
### Geografia Histórica Real (`Natural Earth 50m`)
- **`scripts/generate-historical-map.py` e `src/data/territories.json` (`3200×2000`)**: substituído o mapa simplificado de 8 territórios pelas **14 regiões históricas reais** (`Itália`, `Gália`, `Hispânia`, `Britânia`, `Germânia`, `Dácia`, `Macedônia`, `Grécia`, `Ásia Menor`, `Síria`, `Judeia`, `Mesopotâmia`, `Egito`, `Norte da África`) recortadas diretamente da base pública **Natural Earth 50m** (`ne_50m_land.geojson` e `ne_50m_rivers_lake_centerlines.geojson`), com partição topológica exata (zero frestas e zero sobreposições), ilhas reais (Sicília, Sardenha, Córsega, Baleares, Creta, Rodes, Chipre) e continentes envoltórios (*Terra Incognita*: Caledônia, Hibérnia, Escandinávia, Sarmácia, Cáucaso/Pártia, Arábia e Saara).
- **Rios, Vales Férteis e Rotas Reais**: 56 segmentos fluviais reais (Danúbio, Reno, Ródano, Sena, Loire, Garona, Pó, Ebro, Tejo, Douro, Tâmisa, Elba, Óder, Nilo + Delta, Tigre, Eufrates, Jordão) + Rio Tibre; vales aluviais verdejantes no Nilo e na Mesopotâmia; 25 pontos de onda verificados em água aberta; estradas terrestres e rotas marítimas explícitas (incluindo travessia Dover↔Calais, Tessalônica pelo Egeu Norte, Estreito de Messina e estrada costeira contornando o Golfo de Sidra).
- **Diorama Cartográfico sem Emendas (`mapDioramaBuilder.ts`, `StrategicMapScene.ts`)**: removido jitter nas costas reais; espuma costeira desenhada apenas sob a massa terrestre unida (nunca em fronteiras internas); texturas de bioma/oceano com ladrilhamento **espelhado 2×2** sem costuras visíveis; inscrições latinas clássicas (`MARE NOSTRUM`, `PONTUS EUXINUS`, `MARE AEGAEUM`, etc.), Rosa dos Ventos no Atlântico, suporte multi-polígono para ilhas/penínsulas e câmera Ultrawide `3440×1440` perfeitamente centralizada.

### 6 Grandes Potências de 264 a.C. e Retratos Originais
- **Facções e Diplomacia (`factions.json`, `createInitialState.ts`, `DiplomacyModal.tsx`)**: adicionados **Reino da Macedônia** (*Antígono II Gônatas*), **Egito Ptolomaico** (*Ptolomeu II Filadelfo*) e **Império Selêucida** (*Antíoco I Sóter*) com matriz diplomática simétrica 6×6 (Primeira Guerra Púnica, Guerras Sírias e amizade Roma-Egito), 15 exércitos iniciais e grade de 3 colunas em `DiplomacyModal`.
- **3 Novos Retratos Pintados a Óleo Nativos**: `portrait_ruler_macedon.jpg`, `portrait_ruler_egypt.jpg` e `portrait_ruler_seleucid.jpg` em `public/assets/images/`.
- **Sprites Arquitetônicos, Navios e Palmeiras (`mapSpriteFactory.ts`, `battleSpriteFactory.ts`)**: `city_macedon` (acrópole dórica púrpura), `city_egypt` (obelisco, palácio e pirâmide), `city_seleucid` (terraços e cúpula de bronze), `ship_gaul`/`macedon`/`egypt`/`seleucid`, `tree_palm_cluster` e emblemas históricos nos escudos/estandartes em batalha (Sol de Vergina, disco solar alado, âncora selêucida).

### Regras, IA e Estabilidade
- **Resolução Automática IA vs IA (`militarySystem.ts`)**: conflitos entre potências controladas pela IA (ex.: Egito vs Selêucidas) resolvem-se deterministicamente no mapa sem disparar `pendingBattle` para o jogador.
- **IA e Balanceamento (`strategicAI.ts`, `balance.json`, `events.json`)**: meta de vitória ajustada para **10/14 regiões** mantidas por 3 turnos; `unitPool` dinâmico (elefantes para Cartago, Egito e Selêucidas); novas missões do Senado e 2 eventos do Mediterrâneo Oriental; validação de compatibilidade para salvamentos legados (8 regiões) em `gameStore.ts`.
- **Localização e UI (`pt-BR.ts`, `TerritoryDrawer.tsx`, `MapTooltip.tsx`, `SaveLoadModal.tsx`, `EndGameScreen.tsx`)**: capitais históricas exibidas junto às regiões (`Itália (Roma)`, `Egito (Alexandria)`, etc.) e contadores dinâmicos `/14`.

## [0.2.0] — 2026-12-24 — Elevação Artística AAA (Maquete Viva, Batalhas em Lote `Blitter` e UI Imperial)
### Elevação Gráfica e Ativos Originais
- **Catálogo completo de recursos gráficos**: criado `ART_ASSET_CATALOG.md` (todos os ativos integrados, derivados prontos para *drop-in*, atlas procedurais HD e expansões futuras com dimensões, formatos, nomes de arquivos e prompts individuais) e atualizado `ART_DIRECTION.md`.
- **11 novos ativos HD em `public/assets/images/`** (4 pinturas digitais geradas + 7 composições derivadas com prompts prontos para substituição *drop-in*): `tex_ocean_mediterranean.jpg`, `tex_land_mediterranean.jpg`, `tex_land_forest_north.jpg`, `tex_land_arid_africa.jpg`, `battle_terrain_plains.jpg`, `battle_terrain_hills.jpg`, `battle_terrain_forest.jpg`, `tex_parchment_grain.jpg`, `portrait_general_scipio.jpg`, `victory_triumph.jpg` e `defeat_ruins.jpg`.
- **Pipeline de carga seguro (`PhaserContainer.tsx`, `BootScene.ts`)**: `preload()` sincronizado via `game.registry` (`bootDone`/`desiredScene`) evitando interrupção durante o carregamento das texturas.

### Mapa Estratégico — Maquete Tridimensional Viva
- **`mapDioramaBuilder.ts`**: polígonos costeiros orgânicos subdivididos deterministicamente (zero frestas nas fronteiras internas), textura única `'map_diorama_base'` (`2400×1500`) com mar pintado à mão, águas rasas turquesa, espuma costeira, falésia 2.5D, texturas reais por bioma, rios sinuosos, estradas romanas pavimentadas em curva, rosa dos ventos clássica e cordilheiras multi-picos nevadas.
- **`mapSpriteFactory.ts` e `StrategicMapScene.ts`**: miniaturas arquitetônicas diferenciadas por facção (`city_rome` com Coliseu, Templo de Júpiter e aqueduto; `city_carthage`; `city_gaul`), obras visíveis no mapa (muralha, anfiteatro, aqueduto), portos com farol, **embarcações animadas com esteira em V**, bosques de ciprestes/pinheiros/oliveiras ao vento, nuvens volumétricas em 2 camadas com sombra paralaxe, oceano estendido para **Ultrawide `3440×1440`** e enquadramento responsivo sem cortar *Germânia*.

### Campo de Batalha Panorâmico a 60 FPS (`Blitter` + VFX)
- **`battleSpriteFactory.ts` e `BattleScene.ts`**: atlas único `CanvasTexture` (`battle_sprites_atlas`) com frames direcionais `_R`/`_L` para todas as 9 tropas × 3 facções × poses (`march0`, `march1`, `fight`, `testudo`, `fallen`), estandartes animados, flechas, pedras, partículas e árvores detalhadas.
- **Centenas de soldados organizados em formação**: `visualSoldiers` ampliado em `units.json` (`~450–600` figuras sem alterar estatísticas/balanceamento) com compactação automática em `formations.ts` e desenho em **1 draw call WebGL via `Phaser.GameObjects.Blitter`**.
- **Terreno panorâmico, solo persistente e atmosfera**: fim das faixas vazias em Full HD e Ultrawide `3440×1440`, colinas suaves integradas ao terreno pintado, `RenderTexture` carimbando baixas/flechas/crateras no solo, salvas múltiplas de flechas, poeira, faíscas metálicas, folhas ao vento, bancos móveis de **neblina translúcida**, chuva com relâmpagos sutis e iluminação solar dinâmica.

### Interface Romana Premium (Zero Elementos Genéricos)
- **`src/index.css`**: textura real de pergaminho (`tex_parchment_grain.jpg`), cantoneiras arquitetônicas `.roman-ornate-frame`, `.roman-input`, slider `.roman-range` em bronze/ouro e poeira solar animada `.sun-dust-layer`.
- **`RomanIcons.tsx`**: substituído o disquete anacrônico de `SaveIcon` por **códice/pergaminho selado com lacre imperial**; adicionado `HeavyArmorIcon` distinto para `infantaria_pesada`, além de `CrossedSwordsIcon`, `PeaceOliveIcon`, `HandshakeIcon`, `TributeCoinIcon` e `TorchIcon`.
- **Telas e Modais**: removidos rótulos de protótipo (`MVP`) de `pt-BR.ts`; retrato distinto para *Lúcio Cornélio Cipião*; medalhões heráldicos em `NewCampaignScreen`; slider/interruptores imperiais em `SettingsModal`; medidor bipolar de relação, barra de força e ícones nas 8 ações em `DiplomacyModal`; barra proporcional receitas/despesas em `FinanceModal`; mini barras HP/moral em `MilitaryModal`; botões simétricos com custo dedicado (sem quebra órfã) e barras semânticas em `PoliticsModal`; cor real da facção rival e pluralização em `WarConfirmModal`; cor real do inimigo, `Carga de Cavalaria` desabilitada sem cavalaria ativa e dica auto-recolhível em `BattleHUD`; fundos `victory_triumph.jpg` e `defeat_ruins.jpg` em `BattleReportModal` e `EndGameScreen`; `ArmyPanel` recolhido alargado para `315px`.

### Testes e Desempenho
- `npx tsc --noEmit`: 0 erros • `npm run build`: concluído • Vitest: **6/6 arquivos, 22/22 testes passando** • Playwright E2E: **1/1 passando** (`1280×712` a `3840×2160`, 0 erros de console, 0 HTTP 4xx/5xx, 0 emojis).
- Em software WebGL (SwiftShader), a batalha ficou **mais rápida com ~4× mais soldados** (`302.1ms` → `221.6–258.3ms`) graças ao lote único em `Blitter`.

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
