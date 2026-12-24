# Direção de Arte — IMPERIUM: A Ascensão de Roma

## 1. Conceito Central: A Sala de Comando do General

Toda a experiência visual evoca uma **sala de comando militar romana ao entardecer mediterrâneo**: tábuas de mármore esculpido, pergaminho envelhecido estendido sobre mesa de madeira escura, brasões de bronze fundido, lacres de cera carmesim e tecidos vermelho imperial banhados por luz dourada quente.

**Anti-padrões explicitamente proibidos:**
- Nenhum visual de dashboard SaaS moderno, cartões brancos planos ou tipografia geométrica genérica.
- Nenhum emoji como elemento gráfico de interface ou mapa.
- Nenhum destaque roxo/neon sobre fundo escuro.

---

## 2. Paleta Oficial

| Papel | Nome | Hex | Uso |
|---|---|---|---|
| Primária | Vermelho Imperial | `#8B1E1E` / `#5A1111` | Facção de Roma, botões de ação decisiva, estandartes, selos de cera |
| Destaque | Dourado Envelhecido | `#C9A227` / `#D8B44B` | Molduras nobres, seleções, ícones de prestígio e progresso |
| Estrutura | Bronze | `#8C6239` / `#5E3E22` | Bordas chanfradas, botões secundários, detalhes de mapa |
| Superfície Clara | Mármore e Marfim | `#F7F2E7` / `#EAE2D3` | Painéis provinciais, livros-razão e tipografia clara |
| Leitura Longa | Pergaminho | `#F0E3C4` / `#E2CFA3` | Eventos históricos, relatórios e tooltips cartográficos |
| Água | Azul Mediterrâneo | `#286187` / `#102B40` | Mar batimétrico, ondas suaves, facção Cartago (`#1F5B7A`) |
| Vegetação | Verde Oliva | `#586F3E` / `#3E502B` | Planícies, florestas mediterrâneas, facção Gália (`#3F6238`) |
| Fundo Noturno | Madeira / Obsidiana | `#1E1813` / `#14100D` | Barras de comando superiores/inferiores e contraste |

---

## 3. Tipografia

- **Títulos e Botões Monumentais:** `Cinzel` (`400, 600, 700, 900`), espaçamento entre letras `0.04em`–`0.08em`.
- **Leitura, Relatórios e Tabelas:** `EB Garamond` (`400, 500, 600, 700`), algarismos claros e excelente legibilidade em pergaminho e mármore.
- **Fallbacks locais:** `Trajan Pro`, `Palatino Linotype`, `Georgia`, `serif`.

---

## 4. Diretrizes de Renderização 2.5D (v0.2.0 — Maquete Viva)

### 4.1 Mapa Estratégico (Diorama Cartográfico Real — Natural Earth 50m • `v0.3.0`)
- Dimensões `3200×2000` com **linhas costeiras e 56 rios históricos reais** (Natural Earth 50m em domínio público + Rio Tibre), cobrindo as **14 regiões do Mediterrâneo Antigo (264 a.C.)** e continentes envoltórios (*Terra Incognita*) em sépia hachurado.
- Mar com textura cartográfica espelhada 2×2 sem emendas (`tex_ocean_mediterranean.jpg`), batimetria turquesa e espuma **exclusivamente no litoral externo**, linhas náuticas douradas, rótulos latinos clássicos (`MARE NOSTRUM`, `PONTUS EUXINUS`, `MARE AEGAEUM`, etc.) e rosa dos ventos no Atlântico.
- Texturas de relevo pintadas por bioma (`tex_land_mediterranean.jpg`, `tex_land_forest_north.jpg`, `tex_land_arid_africa.jpg`) com ladrilhamento espelhado, vales férteis verdejantes no Nilo/Delta/Tigre/Eufrates, sombra 2.5D e falésias costeiras.
- Cordilheiras multi-picos esculpidas com cumes nevados, bosques de ciprestes/pinheiros/oliveiras/palmeiras ao vento, estradas romanas pavimentadas e rotas marítimas reais com **embarcações das 6 facções e esteira em V**.
- Nuvens volumétricas em 2 camadas (sombra paralaxe + nuvem luminosa), brilho solar mediterrâneo sutil e névoa de guerra em sépia suave.
- Miniaturas arquitetônicas próprias para cada civilização (`city_rome`, `city_roman`, `city_carthage`, `city_gaul`, `city_macedon`, `city_egypt`, `city_seleucid`), evoluindo com muralhas, aqueduto e anfiteatro.

### 4.2 Campo de Batalha Tático (60 FPS em Lote `Blitter`)
- Terreno panorâmico pintado à mão (`battle_terrain_plains.jpg`, `battle_terrain_hills.jpg`, `battle_terrain_forest.jpg`) estendido além das bordas da arena para eliminar faixas vazias em Full HD e **Ultrawide `3440×1440`**.
- **Centenas de soldados (~450–600 figuras simultâneas)** renderizados a partir de atlas único `CanvasTexture` (`battle_sprites_atlas`) via `Phaser.GameObjects.Blitter` (1 draw call WebGL), com frames direcionais `_R`/`_L`, escudos históricos diferenciados e estandartes animados para as **6 potências** (águia romana, sol púnico, Sol de Vergina macedônio, disco solar ptolomaico, âncora selêucida, emblema gaulês).
- `RenderTexture` persistente carimba soldados caídos, flechas cravadas e crateras de impacto no solo.
- Efeitos atmosféricos e VFX: poeira de marcha/carga, faíscas metálicas douradas nos choques, salvas múltiplas de flechas com rastro e sombra, vento com pólen/folhas, bancos móveis de **neblina translúcida**, chuva inclinada com relâmpagos sutis e iluminação solar dinâmica.
- Cores reais da facção inimiga aplicadas tanto nos estandartes/escudos quanto na barra superior de equilíbrio de forças (`BattleHUD`).

---

## 5. Assets Originais e Catálogo Completo

Todos os recursos gráficos residem em `public/assets/images/` e são catalogados integralmente (com dimensões, formatos, nomes de arquivo, status e prompts individuais) em [`ART_ASSET_CATALOG.md`](ART_ASSET_CATALOG.md):
- **Key Art & Cenas:** `hero_command_room.jpg`, `victory_triumph.jpg`, `defeat_ruins.jpg`.
- **Retratos (6 Potências + Cipião + Senador):** `portrait_commander_rome.jpg`, `portrait_general_scipio.jpg`, `portrait_ruler_carthage.jpg`, `portrait_ruler_gaul.jpg`, `portrait_ruler_macedon.jpg`, `portrait_ruler_egypt.jpg`, `portrait_ruler_seleucid.jpg`, `portrait_senator_rome.jpg`.
- **Texturas Cartográficas e Terrenos de Batalha:** `tex_ocean_mediterranean.jpg`, `tex_land_mediterranean.jpg`, `tex_land_forest_north.jpg`, `tex_land_arid_africa.jpg`, `battle_terrain_plains.jpg`, `battle_terrain_hills.jpg`, `battle_terrain_forest.jpg`, `tex_parchment_grain.jpg`.

Todos os ícones de HUD são componentes SVG originais em `src/components/icons/RomanIcons.tsx` (incluindo `SaveIcon` remodelado como códice/pergaminho selado e `HeavyArmorIcon` distinto para infantaria pesada), com molduras arquitetônicas `.roman-ornate-frame` e zero emojis.

---

## 6. Resoluções Suportadas

Layout fluido de tela cheia (`100vw × 100vh`) com `Phaser.Scale.RESIZE` e reenquadramento automático:
- `1280×720` (Notebooks compactos)
- `1920×1080` (Full HD — referência principal)
- `2560×1440` (QHD)
- `3440×1440` (Ultrawide 21:9 — prioridade visual)
- `3840×2160` (4K UHD)
