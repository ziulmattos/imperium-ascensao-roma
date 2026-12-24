# Catálogo de Recursos Gráficos — IMPERIUM: A Ascensão de Roma

Este documento cataloga **todos os recursos gráficos** do projeto (integrados, derivados prontos para substituição *drop-in*, atlas procedurais HD 2D em runtime e expansões futuras), servindo como bíblia de produção para o estúdio e artistas.

> **Regras Globais de Direção de Arte**
> - Estilo unificado: **Realismo Histórico Estilizado** (pintura a óleo clássica + cartografia pintada à mão).
> - Iluminação: Sol quente mediterrâneo vindo do **noroeste (topo-esquerda)** para coerência de relevo e sombras.
> - Restrições obrigatórias em todos os prompts: `NO text, NO labels, NO numbers, NO watermarks, NO emojis, NO modern UI`.
> - Todos os caminhos no jogo usam referência relativa `./assets/images/...` (compatível com GitHub Pages e builds locais).

---

## 1. Ativos Integrados — Pinturas Originais HD (`public/assets/images/`)

| ID | Arquivo | Categoria | Uso no Jogo | Dimensões | Formato | Status |
|---|---|---|---|---|---|---|
| `hero_command` | `hero_command_room.jpg` | Cenário / Key Art | Fundo cinematográfico do Menu Principal e Nova Campanha | `1600×900` (16:9) | JPEG | Pintura IA HD Integrada |
| `port_rome_cmd` | `portrait_commander_rome.jpg` | Retrato | Comandante *Marco Aurélio Valério* (Nova Campanha / Legião I) | `1024×1024` (1:1) | JPEG | Pintura IA HD Integrada |
| `port_carthage` | `portrait_ruler_carthage.jpg` | Retrato | Governante *Amílcar Barca* e generais cartagineses | `1024×1024` (1:1) | JPEG | Pintura IA HD Integrada |
| `port_gaul` | `portrait_ruler_gaul.jpg` | Retrato | Governante *Breno dos Arvernos* e generais gauleses | `1024×1024` (1:1) | JPEG | Pintura IA HD Integrada |
| `port_macedon` | `portrait_ruler_macedon.jpg` | Retrato | Governante *Antígono II Gônatas* e generais macedônios (`v0.3.0`) | `1024×1024` (1:1) | JPEG (761 KB) | Pintura IA HD Integrada |
| `port_egypt` | `portrait_ruler_egypt.jpg` | Retrato | Governante *Ptolomeu II Filadelfo* e generais ptolomaicos (`v0.3.0`) | `1024×1024` (1:1) | JPEG (779 KB) | Pintura IA HD Integrada |
| `port_seleucid` | `portrait_ruler_seleucid.jpg` | Retrato | Governante *Antíoco I Sóter* e generais selêucidas (`v0.3.0`) | `1024×1024` (1:1) | JPEG (767 KB) | Pintura IA HD Integrada |
| `port_senator` | `portrait_senator_rome.jpg` | Retrato | Senador da Cúria Romana (`PoliticsModal`) | `1024×1024` (1:1) | JPEG | Pintura IA HD Integrada |
| `tex_ocean` | `tex_ocean_mediterranean.jpg` | Textura de Mapa | Base cartográfica do Mar Mediterrâneo (`mapDioramaBuilder.ts`) | `1344×756` (16:9) | JPEG (164 KB) | Pintura IA HD Integrada |
| `tex_land_med` | `tex_land_mediterranean.jpg` | Textura de Mapa | Bioma Itália, Hispânia, Macedônia, Grécia, Ásia Menor e Síria | `1344×756` (16:9) | JPEG (248 KB) | Pintura IA HD Integrada |
| `tex_land_north` | `tex_land_forest_north.jpg` | Textura de Mapa | Bioma Gália, Britânia, Germânia e Dácia | `1344×756` (16:9) | JPEG (236 KB) | Pintura IA HD Integrada |
| `bat_plains` | `battle_terrain_plains.jpg` | Terreno de Batalha | Arena panorâmica de planície (`BattleScene.ts`) | `1344×756` (16:9) | JPEG (271 KB) | Pintura IA HD Integrada |
| `bat_desert` | `battle_terrain_desert.jpg` | Terreno de Batalha | Arena panorâmica árida/desértica (`Norte da África`, `Egito`, `Judeia`, `Mesopotâmia`) (`v0.4.0`) | `1600×900` (16:9) | JPEG (304 KB) | Pintura IA HD Integrada |

### Prompts Individuais (Seção 1)
- **`battle_terrain_desert.jpg`**: *Top-down oblique 2.5D hand-painted historical strategy game battlefield terrain texture of ancient North Africa and Egypt desert, warm golden ochre sand dunes, sunlit wind-rippled desert earth, dry stony wadi, scattered pale limestone pebbles and sparse dry desert scrub, rich painterly illustration style like Total War Rome campaign battle map, uniform high-angle isometric tabletop lighting from top-left, no troops, no buildings, no text, no UI, no borders, no watermark.*
- **`portrait_ruler_macedon.jpg`**: *Museum-quality classical oil painting portrait of Antigonus II Gonatas, Hellenistic Macedonian king around 264 BC, weathered noble Greek features, short trimmed beard, royal white linen diadem ribbon around dark wavy hair, bronze Macedonian cuirass under deep royal purple chlamys cloak with subtle golden Vergina sunburst brooch, dramatic chiaroscuro war-room torchlight, dark moody background, painterly brushstrokes, zero text, zero watermark, zero frame borders.*
- **`portrait_ruler_egypt.jpg`**: *Museum-quality classical oil painting portrait of Ptolemy II Philadelphus, Ptolemaic Greek-Egyptian pharaoh around 264 BC, clean-shaven regal Hellenistic face, ornate gold and lapis lazuli nemes-inspired diadem crown, golden breastplate over royal ivory and deep lapis blue mantle with bronze clasps, warm Alexandria palace candlelight, painterly brushstrokes, dramatic chiaroscuro dark background, zero text, zero watermark, zero frame borders.*
- **`portrait_ruler_seleucid.jpg`**: *Museum-quality classical oil painting portrait of Antiochus I Soter, Seleucid emperor around 264 BC, commanding mature Greek-Syrian features with determined gaze, short dark beard, royal golden diadem over dark curls, burnished bronze scale armor draped in saffron-copper and burnt umber imperial cloak with small bronze anchor clasp, warm Antioch palace torchlight, rich classical oil painting brushstrokes, dark atmospheric background, zero text, zero watermark, zero frame borders.*
- **`hero_command_room.jpg`**: *Classical oil painting of an Ancient Roman military command room at Mediterranean golden sunset, grand travertine marble balcony overlooking the sea and cypress trees, carved marble war table covered with an aged Mediterranean map scroll and bronze compass, crimson velvet imperial drapery, golden Aquila eagle standard on a pedestal, burning bronze oil candelabrum, warm chiaroscuro lighting, stylized historical realism, ultra detailed, NO text, NO modern objects, NO watermarks.*
- **`portrait_commander_rome.jpg`**: *Classical historical oil painting portrait of a young Roman Republic legion commander, sculpted bronze muscle cuirass with eagle motif, draped imperial crimson wool paludamentum with gold fibula clasp, determined noble gaze, short dark Roman haircut, warm chiaroscuro candlelight inside a stone military pavilion, painterly brushwork, NO text, NO helmet covering face, NO watermark.*
- **`portrait_ruler_carthage.jpg`**: *Classical historical oil painting portrait of Hamilcar Barca, Carthaginian general and suffete, weathered bronze lamellar armor over deep Mediterranean indigo tunic, gold torque and signet accents, dark beard, intense strategic expression, warm sunset harbor light in background, stylized historical realism, NO text, NO watermark.*
- **`portrait_ruler_gaul.jpg`**: *Classical historical oil painting portrait of Brennus of the Arverni, Celtic Gallic war chief, braided auburn hair and mustache, bronze horned-free torc necklace, riveted chainmail over forest-green wool cloak with plaid trim, carved oak shield rim behind shoulder, misty highland light, painterly realism, NO text, NO watermark.*
- **`portrait_senator_rome.jpg`**: *Classical historical oil painting portrait of a dignified elder Roman senator in the Curia, draped ivory wool toga with broad Tyrian purple laticlavius stripe, carved marble Corinthian columns bathed in warm afternoon sunlight, authoritative contemplative expression, oil paint texture, NO text, NO watermark.*
- **`tex_ocean_mediterranean.jpg`**: *Top-down hand-painted historical cartography texture of the ancient Mediterranean Sea, deep cobalt and Prussian blue water with subtle turquoise shallow-water bathymetry swirls, gentle painted wave brushstrokes, faint aged nautical vellum patina, warm golden atmospheric sheen, seamless repeatable painterly style like Total War Rome campaign map, NO islands, NO continents, NO ships, NO compass, NO grid lines, NO borders, NO text, NO labels, NO numbers.*
- **`tex_land_mediterranean.jpg`**: *Top-down aerial hand-painted historical relief map texture of ancient Italy and Mediterranean hills, stylized historical realism oil painting, golden wheat plains, terracotta soil patches, muted olive-green groves, subtle limestone ridges with soft directional sunlight from the northwest, rich painterly brushwork, low contrast uniform composition suitable as a strategy map terrain fill, NO coastlines, NO water, NO roads, NO cities, NO borders, NO text, NO labels, NO clouds.*
- **`tex_land_forest_north.jpg`**: *Top-down aerial hand-painted historical relief map texture of ancient Gaul and Germania temperate highlands, stylized historical realism oil painting, deep moss olive green meadows, dense dark pine forest canopy textures, rich earth tones, subtle rolling hill shading lit softly from the northwest, painterly brushstrokes, uniform low contrast suitable as a grand strategy map surface, NO water, NO rivers, NO roads, NO towns, NO borders, NO text, NO labels, NO clouds.*
- **`battle_terrain_plains.jpg`**: *Ancient Mediterranean battlefield plain seen from high elevated isometric top-down strategy game angle, stylized historical realism digital painting, sunlit golden dry grass meadows, trampled dirt patches, subtle ancient cart ruts, sparse olive shrubs only near outer edges, warm late afternoon sunlight casting gentle diagonal shadows, wide open flat central combat area, painterly texture inspired by Rome Total War, NO soldiers, NO armies, NO banners, NO buildings, NO text, NO UI.*

---

## 2. Ativos Derivados HD — Prompts Prontos para Drop-in (`public/assets/images/`)

Estes 7 arquivos já estão integrados em produção como **composições fotopictóricas otimizadas via PIL** derivadas das pinturas a óleo acima (devido a limite temporário de cota da geração de imagens na etapa `v0.2.0`). Quando novos renders dedicados forem gerados, basta substituir cada arquivo mantendo o mesmo nome — **sem alterar uma única linha de código**.

| ID | Arquivo | Categoria | Uso no Jogo | Dimensões | Formato | Status |
|---|---|---|---|---|---|---|
| `tex_land_arid` | `tex_land_arid_africa.jpg` | Textura de Mapa | Bioma Norte da África e Hispânia | `1600×900` | JPEG (358 KB) | Composição Derivada HD — Prompt Pronto para Drop-in |
| `bat_hills` | `battle_terrain_hills.jpg` | Terreno de Batalha | Arena panorâmica de colinas (`Gália Cisalpina`, `Sicília`, `Hispânia`) | `1600×900` | JPEG (423 KB) | Composição Derivada HD — Prompt Pronto para Drop-in |
| `bat_forest` | `battle_terrain_forest.jpg` | Terreno de Batalha | Arena panorâmica florestal (`Gália`, `Germânia`) | `1600×900` | JPEG (261 KB) | Composição Derivada HD — Prompt Pronto para Drop-in |
| `tex_parchment` | `tex_parchment_grain.jpg` | Textura de UI | Fibra orgânica sutil de `.surface-parchment` e `.surface-marble` | `1024×576` | JPEG (23 KB) | Composição Derivada HD — Prompt Pronto para Drop-in |
| `port_scipio` | `portrait_general_scipio.jpg` | Retrato | General *Lúcio Cornélio Cipião* (Legião II Campânia) | `512×512` | JPEG (48 KB) | Composição Derivada HD — Prompt Pronto para Drop-in |
| `bg_victory` | `victory_triumph.jpg` | Cena / Key Art | Fundo de `BattleReportModal` (vitória) e `EndGameScreen` (vitória) | `1280×720` | JPEG (181 KB) | Composição Derivada HD — Prompt Pronto para Drop-in |
| `bg_defeat` | `defeat_ruins.jpg` | Cena / Key Art | Fundo de `BattleReportModal` (derrota) e `EndGameScreen` (derrota) | `1280×720` | JPEG (140 KB) | Composição Derivada HD — Prompt Pronto para Drop-in |

### Prompts Individuais de Substituição Drop-in (Seção 2)
- **`tex_land_arid_africa.jpg`** (`1600×900`, `16:9`, JPEG): *Top-down aerial hand-painted historical relief map texture of ancient North Africa and Iberian plateaus, stylized historical realism oil painting, warm ochre earth, dry sandstone hills, dusty golden dunes blended with sparse olive Mediterranean scrubland, soft relief hillshading illuminated from the northwest, uniform painterly texture suitable as a strategy game terrain fill, NO ocean, NO cities, NO roads, NO borders, NO text, NO labels, NO clouds.*
- **`battle_terrain_hills.jpg`** (`1600×900`, `16:9`, JPEG): *Ancient Mediterranean rocky highland battlefield seen from high elevated isometric top-down strategy game angle, stylized historical realism digital painting, dry golden-ochre grass, sunlit limestone outcrops and gentle terraced ridges, warm afternoon sunlight with soft cinematic shadows, wide open playable center terrain, painterly ground texture inspired by historical strategy games, NO soldiers, NO buildings, NO armies, NO text, NO UI.*
- **`battle_terrain_forest.jpg`** (`1600×900`, `16:9`, JPEG): *Wide clearing inside an ancient Gallic temperate forest seen from high elevated isometric top-down strategy game angle, stylized historical realism digital painting, emerald-moss and golden-ochre meadow grass, damp dark soil paths, mossy boulders and dense oak/pine canopy framing only the outer perimeter, dappled warm sunlight filtering across open center combat space, NO soldiers, NO armies, NO buildings, NO text, NO UI.*
- **`tex_parchment_grain.jpg`** (`1024×576`, `16:9`, JPEG): *Seamless subtle antique Roman parchment and vellum paper texture, warm ivory-sand tone (#F2E6CA to #E4D1A6), delicate organic linen fibers, ultra-low contrast uniform background ideal for crisp dark serif typography overlay, NO dark blotches, NO tears, NO curled edges, NO text, NO ink stamps.*
- **`portrait_general_scipio.jpg`** (`1024×1024`→`512×512`, `1:1`, JPEG): *Classical historical oil painting portrait of a veteran Roman general in his mid-40s (Lucius Cornelius Scipio), silver-streaked short dark hair, square weathered jaw with battle scar on cheek, polished iron and bronze lorica musculata cuirass, deep crimson cloak fastened on right shoulder, cool silver twilight camp illumination contrasting with warm torch rim light, looking slightly to the left, NO text, NO helmet, NO watermark.*
- **`victory_triumph.jpg`** (`1280×720`, `16:9`, JPEG): *Epic classical historical oil painting of a Roman Triumph entering the Forum at golden sunset, towering white marble triumphal arch, disciplined legions marching with gleaming golden Aquila standards and fluttering crimson banners, laurel petals drifting through warm sunlit dust rays, cheering crowd silhouettes along marble colonnades, triumphant cinematic atmosphere, NO text, NO watermark.*
- **`defeat_ruins.jpg`** (`1280×720`, `16:9`, JPEG): *Dramatic classical historical oil painting of an ancient Roman military defeat at stormy twilight, a shattered crimson scutum shield and fallen bronze Aquila standard planted on a rocky hillside, distant rising smoke and drifting embers beneath brooding slate-blue and burnt-orange clouds, solemn somber mood, painterly realism, NO gore, NO text, NO watermark.*

---

## 3. Ativos Procedurais HD em Runtime (Canvas2D / Atlas WebGL)

Gerados no `BootScene` por [`mapSpriteFactory.ts`](file:///home/antigravity/imperium/src/scenes/art/mapSpriteFactory.ts), [`mapDioramaBuilder.ts`](file:///home/antigravity/imperium/src/scenes/art/mapDioramaBuilder.ts) e [`battleSpriteFactory.ts`](file:///home/antigravity/imperium/src/scenes/art/battleSpriteFactory.ts), empacotados para alto desempenho (meta de **60 FPS** via `Blitter` em 1 draw call na batalha):

| Textura / Frame | Dimensões | Uso | Notas Técnicas |
|---|---|---|---|
| `map_diorama_base` | `3200×2000` | Mapa real completo do Mediterrâneo (`v0.3.0`) | Costas e 56 rios reais da **Natural Earth 50m** (domínio público) + Tibre, *Terra Incognita* hachurada, texturas espelhadas 2×2 sem emendas, águas rasas/espuma apenas no litoral externo, vales férteis (Nilo/Tigre/Eufrates), rotas por polilinha, rótulos latinos e rosa dos ventos |
| `city_rome`, `city_roman`, `city_carthage`, `city_gaul`, `city_macedon`, `city_egypt`, `city_seleucid` | `128×128` (PNG alpha) | Miniaturas de cidades 2.5D | Roma com Coliseu/Templo/aqueduto; Cartago púnica; Gália oppidum; Macedônia acrópole púrpura; Egito obelisco/pirâmide; Selêucidas cidadela em terraços |
| `map_port` | `64×64` (PNG alpha) | Marcadores de porto | Molhe de pedra, farol com chama dourada e embarcação atracada |
| `ship_roman`, `ship_carthage`, `ship_gaul`, `ship_macedon`, `ship_egypt`, `ship_seleucid` | `64×64` (PNG alpha) | Navios mercantes/trirremes | Casco de madeira, fileira de remos e vela quadrada com faixa heráldica de cada potência |
| `tree_cypress_cluster`, `tree_pine_cluster`, `tree_olive_cluster`, `tree_palm_cluster` | `64×64` (PNG alpha) | Bosques animados no mapa | Sombra projetada + copas mediterrâneas, nórdicas e palmeiras de oásis/Nilo com oscilação ao vento |
| `cloud_volumetric`, `cloud_shadow_soft` | `320×180` (PNG alpha) | Atmosfera em paralaxe | Camada superior luminosa + sombra deslocada no solo |
| `dust_particle` | `24×24` (PNG alpha) | Poeira de marchas | Gradiente radial macio em tom areia dourada |
| `battle_sprites_atlas` | Atlas único `2048px` (`CanvasTexture`) | Todas as ~450–600 figuras em batalha (`v0.4.0`) | Frames `_R`/`_L` HD para **6 facções** × 9 tropas × poses (`march0..3`, `fight0/1`, `testudo`, `fallen`), sarissas macedônicas, catafractários selêucidas, guerreiros *woad* gauleses, oficiais/centuriões (`officer_*`), *Signifers* + bandeiras 4 quadros (`banner_*_0..3`), projéteis (`arrow`, `javelin`, `stone`), VFX (`dust`, `dust_sand`, `spark`, `slash`, `leaf`, `crater`) e árvores (`cypress`, `pine`, `oak`, `olive`, `palm`) |

---

## 4. Catálogo Planejado — Expansões Futuras (Fases 7, 8 e 9)

### 4.1 Retratos das 9 Categorias de Tropas (`256×256` ou `512×512`, `1:1`, JPEG/WebP)
| Arquivo | Unidade | Prompt Individual |
|---|---|---|
| `unit_legionarios.jpg` | Legionários | *Historical oil painting bust card of a Roman Republican legionary holding pilum javelin and curved red scutum shield with golden thunderbolt wings, Montefortino bronze helmet with horsehair plume, dusty sunlit Italian plain behind, NO text.* |
| `unit_infantaria_pesada.jpg` | Infantaria Pesada | *Historical oil painting bust card of ancient heavy armored infantryman in bronze breastplate and mail shirt holding heavy spear and bossed shield, stern battle-hardened expression, warm golden rim light, NO text.* |
| `unit_infantaria_leve.jpg` | Infantaria Leve | *Historical oil painting bust card of ancient Roman velite skirmisher wearing wolf-skin cloak over bronze helmet, holding light javelins and round parma shield, dynamic sunlit hillside background, NO text.* |
| `unit_arqueiros.jpg` | Arqueiros | *Historical oil painting bust card of ancient Mediterranean composite-bow archer drawing bowstring, leather bracers and quiver over olive-ochre tunic, dusty golden afternoon sky, NO text.* |
| `unit_cavalaria.jpg` | Cavalaria | *Historical oil painting card of Roman Equites cavalryman mounted on muscular bay warhorse, raised lance and crimson cloak billowing, dust cloud kicked up behind hooves, golden sunlight, NO text.* |
| `unit_lanceiros.jpg` | Lanceiros | *Historical oil painting card of disciplined ancient spear phalanx front rank, tall ash spears angled forward over interlocked bronze-rimmed shields, heroic low-angle lighting, NO text.* |
| `unit_auxiliares.jpg` | Unidades Auxiliares | *Historical oil painting card of provincial auxiliary warrior wearing ring-mail vest, oval painted wooden shield and bundle of short throwing darts, warm coastal horizon, NO text.* |
| `unit_elefantes_guerra.jpg` | Elefantes de Guerra | *Epic historical oil painting card of a Carthaginian armored war elephant wearing crimson and bronze caparison with wooden archer tower on back, dust erupting around tusks under scorching North African sun, NO text.* |
| `unit_maquinas_cerco.jpg` | Máquinas de Cerco | *Historical oil painting card of an ancient Roman wooden torsion ballista and onager siege engine manned by engineers on a timber platform overlooking stone fortifications at sunset, NO text.* |

### 4.2 Ilustrações das 9 Construções Provinciais (`512×320`, `16:10`, JPEG/WebP)
| Arquivo | Construção | Prompt Individual |
|---|---|---|
| `bldg_estradas.jpg` | Estradas | *Architectural oil illustration of a newly paved Roman Via Appia basalt stone road winding through golden Tuscan hills with cypress trees and stone milestone, warm sunlight, NO text.* |
| `bldg_aquedutos.jpg` | Aquedutos | *Architectural oil illustration of a monumental multi-tiered Roman limestone aqueduct crossing a sunlit valley carrying glistening water, tiny ox carts below, NO text.* |
| `bldg_mercados.jpg` | Mercados | *Architectural oil illustration of a lively ancient Roman Forum market colonnade with terracotta stalls, amphorae, linen awnings, silk bolts and warm golden afternoon shadows, NO text.* |
| `bldg_portos.jpg` | Portos | *Architectural oil illustration of a fortified ancient Mediterranean harbor with stone mole, glowing masonry lighthouse, docked wooden triremes and cargo warehouses, NO text.* |
| `bldg_quarteis.jpg` | Quartéis | *Architectural oil illustration of an ancient Roman castra military barracks courtyard, tiled roofs, wooden training dummies, stacked shields and crimson pennants, NO text.* |
| `bldg_muralhas.jpg` | Muralhas | *Architectural oil illustration of imposing Roman ashlar stone city walls with arched gatehouse, crenellated battlements and timber watchtowers glowing in sunset light, NO text.* |
| `bldg_fazendas.jpg` | Fazendas | *Architectural oil illustration of an ancient Roman villa rustica surrounded by terraced golden wheat fields, stone granary, olive groves and cypress windbreaks, NO text.* |
| `bldg_templos.jpg` | Templos | *Architectural oil illustration of a grand classical Roman marble temple with Corinthian portico, bronze double doors, carved pediment and smoking altar brazier, NO text.* |
| `bldg_anfiteatros.jpg` | Anfiteatros | *Architectural oil illustration of a majestic ancient Roman stone amphitheater filled with sunlit tiered travertine arches, crimson velarium sun-sails overhead, NO text.* |

### 4.3 Regiões da Campanha Completa (14 Províncias) e Novos Sistemas
| Arquivo | Sistema / Região | Dimensões | Prompt Individual Resumido |
|---|---|---|---|
| `map_mediterranean_full.jpg` | Mapa completo (Itália, Gália, Hispânia, Britânia, Germânia, Grécia, Macedônia, Egito, Norte da África, Ásia Menor, Síria, Judeia, Mesopotâmia, Dácia) | `4096×2048` (PNG/WebP) | *Hand-painted relief cartography of the entire ancient Mediterranean basin from Britannia and Hispania to Mesopotamia and Egypt, unified northwest sunlight, no labels or borders.* |
| `naval_battle_sea.jpg` | Batalhas navais / frotas (Fase 8) | `1920×1080` (JPEG) | *Top-down elevated view of deep sapphire ancient Mediterranean sea with foam crests and sunlit currents, wide arena for trireme ramming combat, NO ships, NO text.* |
| `siege_city_backdrop.jpg` | Cercos urbanos (Fase 8) | `1920×1080` (JPEG) | *Isometric elevated painting of an ancient fortified Mediterranean stone city perimeter, siege ramps, outer ditch and dry earth plain, NO soldiers, NO text.* |
| `arena_chariot_circus.jpg` | Corridas de bigas / arenas (Fase 8) | `1600×900` (JPEG) | *Epic golden-hour oil painting of a Roman Circus Maximus chariot track with marble spina obelisk and packed travertine stands, NO text.* |
| `ui_brass_ornament.png` | Cantoneira arquitetônica 9-slice | `128×128` (PNG alpha) | *Ornate ancient Roman cast bronze acanthus leaf corner ornament with aged gold patina, isolated flat top-down view on transparent background, NO text.* |
