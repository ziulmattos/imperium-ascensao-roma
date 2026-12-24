# Roadmap de Desenvolvimento — IMPERIUM: A Ascensão de Roma

## FASE 0 — Arquitetura e Documentação *(Concluída neste ciclo)*
- Definição de stack (`TypeScript strict`, `Phaser 3`, `React`, `Tailwind v4`, `Zustand`, `IndexedDB`, `Vitest`, `Playwright`).
- Documentação completa (`GDD`, `ARCHITECTURE`, `ROADMAP`, `ART_DIRECTION`, `GAME_BALANCE`, `TASKS`, `CHANGELOG`).
- Definição de dados JSON parametrizáveis e localização centralizada em `pt-BR`.

## FASE 1 — Menu e Mapa Estratégico *(MVP)*
- Menu principal com arte de sala de comando romana, Nova Campanha e Seleção de Dificuldade.
- Mapa 2.5D do Mediterrâneo Ocidental com 8 territórios interconectados, relevo, florestas, rios, estradas, rotas comerciais, névoa de guerra, zoom contínuo, pan e tooltip.

## FASE 2 — Economia e Administração Territorial *(MVP)*
- Livro-razão imperial (tributos, comércio, manutenção, administração, ocupação, saldo).
- Política tributária por província (Baixa, Normal, Alta, Extorsiva).
- Construção das 9 infraestruturas (estradas, aquedutos, mercados, portos, quartéis, muralhas, fazendas, templos, anfiteatros).
- Processamento de alimentos, crescimento populacional, felicidade, lealdade e risco de revolta.

## FASE 3 — Recrutamento e Movimentação Militar *(MVP)*
- Catálogo das 9 categorias de tropas (incluindo Legionários e Elefantes de Guerra).
- Nomeação de generais, postura militar, divisão/fusão de exércitos.
- Movimentação entre províncias adjacentes com animação e poeira de marcha.

## FASE 4 — Batalhas em Tempo Real *(MVP)*
- Campo isométrico 2.5D com colinas, árvores, riacho/vau e clima dinâmico.
- Pré-batalha com posicionamento livre e 7 formações.
- Combate RT com pausa (`Espaço`), velocidades `0.5x` a `3x`, pathfinding A*, colisão/separação, flancos, retaguarda, cargas de cavalaria, projéteis e fuga por moral.
- Relatório pós-batalha com baixas, experiência, saque e conquista territorial.

## FASE 5 — Diplomacia e Inteligência Artificial *(MVP)*
- 8 ações diplomáticas completas com avaliação de personalidade e força relativa.
- IA estratégica diferenciada (Cartago comercial/marítima; Gália expansionista/guerreira).
- IA tática responsiva nas batalhas.

## FASE 6 — Progressão Política *(MVP Base)*
- 6 indicadores políticos, carreira (Tribuno Militar a Imperator) e missões do Senado.
- Eventos históricos/aleatórios com escolhas ramificadas.
- Expansão futura: guerra civil completa, intrigas entre famílias senatoriais e eleições consulares.

## FASE 7 — Refinamento Gráfico *(Pós-MVP)*
- Ilustrações dedicadas para cada tipo de tropa e eventos históricos.
- Spritesheets em alta definição substituindo os vetores procedurais de soldados.
- Animações extras de clima, fumaça de batalha e trilha sonora orquestral original.

## FASE 8 — Expansões e Funcionalidades Adicionais *(Pós-MVP)*
- Expansão do mapa de 8 para as 14 regiões históricas do Mediterrâneo Antigo.
- Novas civilizações jogáveis (Cartago, Gália, Grécia, Egito).
- Batalhas navais e gestão de frotas.
- Cercos detalhados com aríetes, torres e onagros contra muralhas.
- Corridas de bigas e administração de arenas de gladiadores.
- Rede de espionagem e árvore de tecnologias.

## FASE 9 — Otimização e Distribuição *(Pós-MVP)*
- Profiling de renderização para `3840x2160` com grandes exércitos.
- Empacotamento PWA offline e build desktop opcional.
- Revisão final de acessibilidade, balanceamento comunitário e telemetria local.
