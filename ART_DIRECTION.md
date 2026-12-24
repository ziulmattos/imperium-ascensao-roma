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

## 4. Diretrizes de Renderização 2.5D

### 4.1 Mapa Estratégico
- Mar com gradiente radial profundo, ondas procedurais contínuas, linhas náuticas sutis e rosa dos ventos clássica.
- Territórios com chanfro litorâneo 2.5D, sombra projetada sobre a água, fronteiras políticas dinâmicas e textura cartográfica sutil.
- Cadeias montanhosas sombreadas, grupos de pinheiros/ciprestes balançando ao vento, rios sinuosos com brilho, estradas romanas em pedra e rotas comerciais animadas.
- Névoa de guerra suave em tom sépia/pergaminho envelhecido (sem escurecer totalmente a geografia).

### 4.2 Campo de Batalha Tático
- Perspectiva 2.5D inclinada com profundidade (`y` ordena desenho).
- Colinas com anéis topográficos sombreados indicando vantagem de elevação.
- Soldados desenhados individualmente (14–28 por unidade) com sombra oval, animação de marcha/ataque/defesa/retirada, escudos na cor da facção, bandeira tremulando e formação `Testudo` claramente reconhecível com teto de escudos fechados.
- Partículas douradas de poeira, projéteis em arco parabólico com sombra no solo, chuva/neblina dinâmica conforme o clima.

---

## 5. Assets Originais e Organização para Substituição Futura

Os recursos gráficos ficam centralizados em `public/assets/images/`:
- `hero_command_room.jpg` — Pintura clássica da sala de comando romana (Menu Principal / Nova Campanha).
- `portrait_commander_rome.jpg` — Retrato do comandante romano.
- `portrait_ruler_carthage.jpg` — Retrato de Amílcar Barca (Cartago).
- `portrait_ruler_gaul.jpg` — Retrato de Breno dos Arvernos (Gália).
- `portrait_senator_rome.jpg` — Retrato do senador da Cúria Romana.

Todos os ícones de HUD são componentes SVG originais em `src/components/icons/RomanIcons.tsx`, facilmente substituíveis por ícones ilustrados em fases futuras sem alterar os componentes de negócio.

---

## 6. Resoluções Suportadas

Layout fluido de tela cheia (`100vw × 100vh`) com `Phaser.Scale.RESIZE`:
- `1920x1080` (Full HD — referência principal)
- `2560x1440` (QHD)
- `3440x1440` (Ultrawide 21:9)
- `3840x2160` (4K UHD)
