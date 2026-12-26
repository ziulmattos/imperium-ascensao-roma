# Laboratório de Performance de Batalhas — IMPERIUM (`v0.11.0` • tarefa histórica `0.9.6`)

Documento técnico do módulo de medição e linha de base de desempenho de batalhas do **IMPERIUM — A Ascensão de Roma**.

> Versão da aplicação: **`0.11.0`** (fonte única em `package.json`, exibida no menu principal e registrada nos relatórios exportados). O rótulo **`0.9.6`** identifica historicamente a tarefa do laboratório no roteiro (`labVersion`), enquanto o formato dos relatórios mantém **`schemaVersion: 1`** para preservar a leitura de arquivos anteriores (incluindo relatórios da `0.10.0`).

---

## 1. Objetivo e Escopo

O Laboratório de Performance responde a duas perguntas práticas:

1. Quantas miniaturas o Imperium consegue exibir com fluidez no computador do jogador (especialmente em Full HD `1920 × 1080` e Ultrawide `3440 × 1440`).
2. Qual é o custo de CPU da **simulação** (`stepBattleSimulation`) em relação ao custo de **preparação gráfica** (`renderBattleFrame`), estabelecendo uma linha de base reproduzível antes de qualquer otimização futura.

Nesta etapa **não** foram aplicadas otimizações globais no motor gráfico ou de batalha, nem alterações em IA, balanceamento, limites de campanha ou passo temporal variável.

---

## 2. Arquitetura Modular (`src/performance/`)

O laboratório reutiliza a instância única do `Phaser.Game` e a `BattleScene` de produção, sem duplicar cena ou criar simulador paralelo:

| Arquivo | Responsabilidade |
|---|---|
| `src/performance/types.ts` | Contratos TypeScript estritos, presets, esquema de exportação (`schemaVersion: 1`) e critérios iniciais de classificação. |
| `src/performance/stats.ts` | Fórmulas puras de FPS médio, percentis `ceil(p × N)`, `1% low`, medianas, classificação de série gráfica e comparação lado a lado com alertas de divergência. |
| `src/performance/scenarios.ts` | Geradores reais para **Canas de referência**, **Carga gráfica** (500 a 10.000 miniaturas) e **Carga tática** (12 a 96 formações / 960 miniaturas). |
| `src/performance/environment.ts` | Inspeção de ambiente (revisão Git, modo de build, navegador, WebGL/Canvas, renderização por software, DPR, viewport CSS, buffer efetivo) e alternância `RESIZE` / `FIT` nos presets fixos. |
| `src/performance/collector.ts` | Coletor com buffers `Float64Array` pré-alocados (limite 36.000 amostras), descarte de aquecimento/estabilização, streak de FPS < 10 e leitura opcional de heap JS. |
| `src/performance/exportImport.ts` | Exportação CSV (uma linha por execução), JSON versionado com intervalos brutos e validador/importador estrito para arquivos de referência. |
| `src/performance/perfLabBridge.ts` | Ponte mutável fora de React/Zustand para evitar publicação de amostras por quadro e interceptar o fim do combate antes de `bumpBattleSnapshot`. |
| `src/performance/perfLabStore.ts` | Estado Zustand exclusivo da interface do laboratório (isolado da campanha, saves e recordes históricos). |
| `src/performance/perfLabRunner.ts` | Orquestrador do protocolo (boot, warmup, reinicialização sem reload de assets, estabilização, coleta em `POST_RENDER`, guardas de invalidação e descarte ao sair). |

Integração mínima no jogo existente:
- `src/battle/battleEngine.ts`: parâmetro opcional `simOptions` (`disableAI`, `disableCombat`) em `stepBattleSimulation`.
- `src/scenes/BattleScene.ts`: caminho condicional quando `perfLabBridge.isActive === true` (desligado fora do laboratório), cronometragem de CPU separada, controle de sombras só na sessão e contadores separados de tropa/câmera/oficiais/estandartes/projéteis/VFX (sem usar `unitSpritePool.length`).
- `src/components/PhaserContainer.tsx`: registra a instância única do Phaser e respeita `bootDone` e `desiredScene`.

---

## 3. Três Modos de Teste

| Modo | O que varia | O que permanece controlado |
|---|---|---|
| **Canas de referência** | Combate real com baixas | `canas_216` via `createHistoricalBattleState`, **16 formações**, **2.050 combatentes simulados**, **412 miniaturas de tropa**, dificuldade Legado, velocidade 1×, semente `21602` e ordens iniciais fixas (`issueAttackNearestOrder`). |
| **Carga gráfica** | 500, 1.000, 2.000, 5.000 ou 10.000 miniaturas totais | 16 formações (8 Roma × 8 Cartago), distribuição exata sem perda de restos, grade 2×4 por lado, câmera panorâmica fixa, marcha cíclica roteirizada, sem baixas e sem IA. |
| **Carga tática** | 12, 24, 48 ou 96 formações totais | Exatamente 960 miniaturas iniciais distribuídas igualmente (480 por lado), mesmo terreno, IA e combate reais em velocidade 1×. Limite de 12 unidades da campanha é contornado exclusivamente dentro do laboratório. |

**Escala visual**: os sprites mantêm escala `1,0×` de produção. Na carga gráfica, a disposição interna por formação segue `getFormationOffsets` (com piso `densityScale = 0,66` acima de 26 miniaturas/coorte) e margem central mínima de 560 px entre lados.

---

## 4. Protocolo Reproduzível

1. **Sementes**: padrão `42` para cenários sintéticos e `21602` (fixa dos dados) para Canas.
2. **Aquecimento**: 5 segundos em um estado descartável, sem nenhuma amostra registrada.
3. **Reinicialização e estabilização**: novo `BattleState` inédito é criado sem recarregar assets; a `BattleScene` é reiniciada e estabilizada por 2 quadros. A coleta inicia no primeiro intervalo completo após a estabilização.
4. **Duração**: 30 segundos de relógio real por repetição (ou **Teste rápido** de 10 segundos, identificado à parte nos relatórios). A série padrão executa as 5 cargas gráficas em ordem crescente com 3 repetições por carga (15 execuções).
5. **Medição real**: usa `performance.now()` entre quadros consecutivos do evento `Phaser.Core.Events.POST_RENDER`, preservando intervalos longos (picos). O `dt` limitado da simulação (`Math.min(delta/1000, 0,12)`) e o FPS suavizado do Phaser **não** são usados nos cálculos estatísticos.
6. **Observação sobre passo variável**: como o motor atual ainda usa passo variável limitado, quedas bruscas de quadros podem alterar levemente a evolução temporal de combates com IA entre repetições.
7. **Invalidação e parada de segurança**:
   - Aba oculta (`visibilitychange`), mudança de resolução/viewport (> 1 px), perda de contexto WebGL (`webglcontextlost`), cancelamento (`Esc` ou botão) ou fim antecipado do combate marcam a amostra como **Incompleta** e a excluem da consolidação.
   - Na série gráfica, FPS em janela de 1 s abaixo de **10 FPS por 3 segundos consecutivos** interrompe a escalada, preserva as cargas anteriores e registra o motivo.
   - Se a carga gráfica preparada não corresponder exatamente à solicitada em todos os quadros, a execução é sinalizada como divergente e excluída da classificação.
8. **Isolamento da interface**: a telemetria ao vivo atualiza o painel React no máximo **4 vezes por segundo** (intervalo mínimo de 250 ms). Ordenação de percentis ocorre somente após o término da coleta.
9. **Resolução efetiva**: com `Phaser.Scale.RESIZE` (opção *Nativa*), o buffer acompanha o tamanho CSS do contêiner. Nos presets `1920×1080`, `2560×1440` e `3440×1440`, o laboratório alterna temporariamente para `Phaser.Scale.FIT` + `setGameSize(L, A)` preservando proporção e conferindo `gl.drawingBufferWidth × gl.drawingBufferHeight` real (sem medir apenas ampliação CSS). Ao voltar para *Nativa* ou sair do laboratório, `Phaser.Scale.RESIZE` é restaurado.

---

## 5. Fórmulas e Definições das Métricas

- **FPS médio**: `1000 × N / soma(intervalos_ms)`
- **Percentil `p` (`p50`, `p95`, `p99`)**: posição `ceil(p × N)` (contando a partir de 1) na lista ordenada crescente de intervalos.
- **1% low (FPS)**: `1000 / média(k intervalos mais lentos)`, onde `k = max(1, ceil(0,01 × N))`.
- **Percentuais de corte**: fração de intervalos estritamente acima de `16,67 ms` (60 FPS) e `33,33 ms` (30 FPS); contagem absoluta acima de `50 ms`.
- **Separação CPU vs GPU**:
  - *CPU Simulação*: soma dos subpassos de `stepBattleSimulation` por quadro (`performance.now()`).
  - *CPU Preparação Gráfica*: tempo gasto dentro de `renderBattleFrame` (`performance.now()`).
  - Esses valores **não** representam tempo de GPU, e o restante do intervalo total do quadro **não** deve ser atribuído integralmente à GPU (inclui submissão WebGL, compositor do navegador, VSync e eventuais tarefas da main thread).
- **Heap JS**: lido de `performance.memory` quando disponível (Chromium). Representa apenas memória gerenciada pelo JavaScript, não VRAM nem RAM total do processo. Métricas indisponíveis são exibidas como `N/D` e exportadas como `null` no JSON.

---

## 6. Critérios Iniciais de Classificação (Série Gráfica)

Critérios ajustáveis na tela de Configuração (exigidos nas **3 repetições válidas distintas** da mesma série e configuração):

| Meta | FPS médio mínimo | p95 máximo |
|---|---:|---:|
| **60 FPS** | 58 | 18 ms |
| **30 FPS** | 29 | 35 ms |

Regras de consolidação e elegibilidade (revisão técnica):
- **Regra comum (`evaluateRunEligibility`)**: separa execuções **comparáveis** (usadas em medianas e comparações) de execuções **elegíveis para veredito** (participam da classificação de série). A mesma regra é aplicada no painel de resultados, no comparador manual e nas exportações JSON/CSV.
- **Agrupamento de medianas**: separa `origem`, `seriesId` (ou *Avulsa*), modo, carga e assinatura efetiva de condições (cenário, formação, atmosfera, sombras, preset, **tamanho efetivo do buffer**, duração, semente, modo acelerado e renderizador). A resolução *Nativa* é distinguida pelo tamanho real do buffer (`gl.drawingBufferWidth × gl.drawingBufferHeight`). Cada linha da tabela exibe explicitamente **Série** e **Resolução**.
- **Seleção de série**: apenas a série selecionada é classificada; por padrão o laboratório seleciona a série mais recente, mesmo incompleta (uma série anterior aprovada não mascara uma nova série incompleta).
- **Exclusões de veredito**: exigem-se 3 números de repetição distintos e válidos por carga da mesma série e configuração efetiva. Lacunas não são preenchidas por execuções avulsas, duplicadas, importadas, de outra série ou de teste acelerado (`perfTestFast`).
- **Divergência de resolução (`resolutionMismatch`)**: quando o buffer efetivo difere da resolução solicitada, a execução é excluída de vereditos e medianas comparáveis, com explicação trazendo ambas as dimensões; o registro bruto é preservado para diagnóstico e comparação manual. Quando o buffer efetivo coincide com a resolução solicitada e apenas o CSS é exibido em escala reduzida proporcionalmente, a execução permanece elegível.
- **Parada por FPS baixo**: identifica a carga interrompida e exibe separadamente as cargas anteriores concluídas (`3/3` repetições válidas distintas).
- **Arquivos anteriores**: a importação JSON mantém leitura de relatórios `schemaVersion: 1`, preserva todas as amostras originais e sinaliza `metadataWarnings` quando faltam metadados (ex.: `seriesId`, `requestedResolution`, `resolutionMismatch`, `seed`).

Possíveis vereditos:
- **Dados insuficientes**: série incompleta, cancelada, menos de 3 repetições válidas distintas por carga, divergência de carga ou divergência de resolução (neste caso informando a resolução solicitada e o buffer efetivo).
- **Nenhuma carga aprovada**: todas as cargas testadas falharam no critério.
- **Até X miniaturas nas condições testadas**: maior carga aprovada menor que 10.000.
- **Pelo menos 10.000 miniaturas nas condições testadas**: maior carga (10.000) aprovada.

Não extrapole estes resultados para cargas não medidas, outras máquinas ou combates com IA.

---

## 7. Como Reproduzir o Benchmark no Windows (Aceleração Real de GPU)

Testes em navegador headless / SwiftShader servem apenas para **validação funcional**. Para medir a capacidade real do seu PC:

### Passo 1 — Atualizar e gerar build de produção
No PowerShell ou Terminal do Windows, dentro da pasta do projeto:

```powershell
git pull
npm install
npm run build
npm run preview -- --port 4173 --strictPort
```

Abra `http://localhost:4173/` no **Google Chrome** ou **Microsoft Edge** (com aceleração gráfica habilitada nas configurações do navegador).

### Passo 2 — Confirmar aceleração real de GPU
1. No menu principal do Imperium, clique em **Laboratório de Performance**.
2. Na aba **Configuração**, confira o cartão **Ambiente e Buffer Efetivo**:
   - **Renderizador**: deve indicar `WebGL`.
   - **GPU/Driver**: deve mostrar sua placa dedicada/integrada real (ex.: NVIDIA / AMD / Intel), e **não** `SwiftShader`, `llvmpipe` ou `Microsoft Basic Render`.
   - Feche abas pesadas, mantenha a aba ativa/visível em primeiro plano e não alterne janelas durante a coleta.

### Passo 3 — Série em Full HD (`1920 × 1080`)
1. Mantenha:
   - Modo: **Carga gráfica**
   - Duração: **Padrão (30 s)**
   - Cenário regional: **Planície da Apúlia**
   - Formação inicial: **Linha**
   - Atmosfera: **Ligada** | Sombras: **Ligadas**
   - Semente: `42`
   - Resolução alvo: **1920 × 1080**
2. Clique em **Executar série** (5 cargas × 3 repetições; duração prevista exibida no painel: ~8 min 53 s se nenhuma parada de segurança for disparada).
3. Ao finalizar, clique em **Exportar JSON** e **Exportar CSV** na aba **Resultados** (salve com nome claro, ex.: `baseline-1920x1080.json`).

### Passo 4 — Série em Ultrawide (`3440 × 1440`) nas mesmas condições
1. Sem alterar cenário, formação, atmosfera, sombras, duração ou semente, mude **apenas** a **Resolução alvo** para **3440 × 1440**.
2. Confira em **Ambiente e Buffer Efetivo** se **Buffer real** mostra `3440×1440` (se seu monitor for menor, o canvas será exibido reduzido proporcionalmente sem deixar de renderizar no buffer real `3440×1440`).
3. Clique em **Executar série**.
4. Ao finalizar, exporte o JSON e o CSV (ex.: `baseline-3440x1440.json`).

### Passo 5 — Comparar com futuras otimizações
Após implementar otimizações em versões futuras:
1. Repita exatamente o mesmo protocolo em build de produção (`npm run build && npm run preview`).
2. Na aba **Resultados**, clique em **Importar JSON** e selecione o arquivo `baseline-1920x1080.json` ou `baseline-3440x1440.json`.
3. Clique em **Comparar**, selecione a execução antiga como **Execução A (Referência)** e a nova como **Execução B (Comparada)** e observe os deltas de FPS médio, `1% low`, `p95`, CPU de simulação e CPU de preparação gráfica (além de eventuais alertas de diferença de ambiente).

### Nota sobre o modo rápido e testes automatizados (Playwright)
O parâmetro de URL `?perfTestFast=1` existe exclusivamente para acelerar a suíte Playwright E2E e **não** deve ser usado para medições reais de linha de base. A suíte `e2e/performanceLab.spec.ts` executa 3 casos independentes orientados por sinais observáveis reais (`data-boot-done`, `data-active-scene`, `data-phase`, `data-running`, `data-lab-ready`, `data-runs-count`, `data-last-run-id`): (1) bloqueio de controles em execução normal de 30 s (sem `perfTestFast`) e cancelamento imediato por `Esc`; (2) conclusão rápida, repetição por ID distinto, comparação, exportação JSON/CSV, reimportação e rejeição de arquivo incompatível; (3) integridade de saves, preferências e progresso histórico no IndexedDB, retorno ao menu sem canvas residual e abertura de Canas.

---

## 8. Oportunidades de Melhoria Registradas (Não Implementadas Nesta Etapa)

Observações identificadas pela leitura estática do motor atual (`c8d6274`) — a serem avaliadas **após** a coleta da linha de base real no PC do jogador:

1. **Ordenação e pool de sombras**: em `BattleScene.renderBattleFrame`, `shadowGraphics.clear()` e `fillEllipse(...)` redesenham uma elipse por miniatura a cada quadro, além de `hdDrawQueue.sort()` ordenar todas as tropas/oficiais/estandartes em todo quadro.
2. **Lookup de `getFormationOffsets` por quadro**: `getFormationOffsets(unit.formation, aliveVisualCount)` aloca e recalcula o vetor inteiro de offsets em todo quadro para cada unidade ativa, mesmo quando a formação e o efetivo não mudaram.
3. **Passo fixo de simulação**: substituir passo variável limitado (`dt = Math.min(delta / 1000, 0,12)`) por acumulador de passo fixo para maior determinismo temporal em combates com IA.
4. **Separação O(N²) entre unidades**: o laço duplo em `stepBattleSimulation` cresce quadraticamente com o número de formações (`96` formações geram `4.560` pares por subpasso).
5. **Reconstrução de gráficos de overlay/clima**: `overlayGraphics`, `barGraphics`, `riverAnimGraphics`, `weatherGraphics` e `lightingOverlay` executam `clear()` e comandos geométricos completos a cada quadro.
6. **Lookups lineares de alvos**: chamadas `visibleUnits.find(...)` e `battle.units.filter(...)` dentro de laços por unidade podem ser indexadas por `Map` em cenários táticos com dezenas de formações.
