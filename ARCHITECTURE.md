# Arquitetura Técnica — IMPERIUM: A Ascensão de Roma

## 1. Princípios Arquitetônicos

O projeto adota **separação estrita de responsabilidades** entre:
- **Simulação pura (`TypeScript` sem dependência de DOM, React ou Phaser):** determinística, testável com Vitest e serializável diretamente em JSON/IndexedDB.
- **Renderização 2.5D (`Phaser 3`):** apenas projeta o estado atual, executa animações, partículas, câmera e captura interações espaciais (pan, zoom, seleção de territórios/unidades).
- **Interface Administrativa e Menus (`React 19 + Tailwind CSS v4`):** HUD de sala de comando romana, painéis provinciais, diplomacia, finanças, relatórios e modais.
- **Estado de Aplicação (`Zustand`):** ponte reativa entre os módulos puros, as cenas Phaser e os componentes React.
- **Persistência Local (`IndexedDB`):** salvamento manual, auto-save sazonal e configurações do jogador.

---

## 2. Estrutura de Diretórios

```
src/
  core/           # Tipos centrais, PRNG determinístico, fábrica de estado inicial
  engine/         # TurnEngine (10 passos), VictoryEngine
  campaign/       # Névoa de guerra, pathfinding estratégico (BFS/Dijkstra)
  economy/        # Cálculo tributário, comércio, alimentos, obras, revoltas
  military/       # Recrutamento, generais, reorganização e movimentação de legiões
  battle/         # Formações (7), pathfinding A*, resolvedor de combate, IA tática e motor RT
  diplomacy/      # Avaliador de relações e 8 ações diplomáticas
  politics/       # Patentes, 6 indicadores políticos e missões do Senado
  ai/             # IA estratégica por perfil (comercial/expansionista) e dificuldade
  systems/        # Sistema de áudio procedural (Web Audio API)
  store/          # Store Zustand (gameStore.ts)
  scenes/         # Cenas Phaser 3: BootScene, StrategicMapScene, BattleScene
  components/     # Interfaces React (menu, HUD, painéis, modais, ícones SVG)
  data/           # JSONs de balanceamento (territórios, facções, tropas, obras, formações, eventos)
  localization/   # Textos centralizados em pt-BR (pt-BR.ts + helper t())
  storage/        # Camada IndexedDB (indexedDb.ts, saveManager.ts)
  tests/          # Testes unitários Vitest
e2e/              # Testes de integração Playwright + captura de screenshots
public/assets/    # Ilustrações originais geradas (hero e retratos clássicos)
```

---

## 3. Fluxo de Dados Unidirecional

```
[Entrada do Usuário (React / Phaser)]
          │
          ▼
  [Ações em gameStore (Zustand)]
          │
          ▼
  [Módulos Puros de Domínio (economy / military / diplomacy / battle / turnEngine)]
          │
          ▼
  [Novo Estado Imutável (CampaignState / BattleState)]
          ├──► React HUD & Modais (re-render reativo)
          ├──► Phaser 3 Scenes (atualizam gráficos, bandeiras, animações)
          └──► IndexedDB (auto-save / save manual / settings)
```

---

## 4. Contrato de Batalha Tática em Tempo Real

1. O motor `BattleEngine` (`src/battle/battleEngine.ts`) mantém a simulação independente da taxa de quadros usando passo fixo (`dt` limitado a `<= 0.05s`).
2. Cada unidade militar é simulada como uma entidade tática única (`BattleUnit`) com posição `(x, y)`, direção (`facing`), formação (`FormationId`), moral, fadiga, experiência, disciplina e contagem de soldados vivos.
3. A cena `BattleScene` traduz cada unidade em 14 a 28 sprites/soldados vetoriais animados dispostos de acordo com `getFormationOffsets(formation, visualCount)`. Assim preserva-se fluidez acima de 60 FPS mesmo em batalhas extensas.
4. Ao finalizar a batalha, `applyBattleOutcome(campaignState, battleResult)` devolve sobreviventes, experiência, saques, prestígio militar e eventual transferência de domínio territorial.

---

## 5. Contrato de Persistência (IndexedDB)

Banco: `imperium_ascensao_roma_v1`
- Object store `saves` (chave `id`): `{ id, name, updatedAt, isAutoSave, turn, yearBC, season, difficulty, territoriesOwned, treasury, state }`.
- Object store `settings` (chave `key`): `{ key: 'user_settings', value: GameSettings }`.

Como `CampaignState` contém exclusivamente objetos planos, strings, números, arrays e booleanos (sem instâncias de classes ou referências Phaser), toda campanha pode ser salva e restaurada de forma fiel e instantânea.

---

## 6. Ganchos para Expansões Futuras (`ExpansionHooks`)

O tipo `CampaignState` reserva o campo opcional `expansions` para futuras fases (sem implementação ativa no MVP):
- `fleets`: frotas navais e batalhas marítimas.
- `technologies`: árvore de tecnologias civis e militares.
- `espionage`: agentes e operações secretas.
- `arenas`: gladiadores e corridas de bigas.
- `sieges`: cercos prolongados de cidades fortificadas.

Isso garante evolução orgânica sem quebrar saves ou o núcleo de simulação.
