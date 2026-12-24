# IMPERIUM — A Ascensão de Roma

Jogo de estratégia histórica ambientado na Roma Antiga, totalmente em português brasileiro (`pt-BR`), combinando campanha em turnos sazonais, administração territorial, diplomacia, progressão política e batalhas táticas em tempo real.

## Stack Tecnológica

- **Linguagem:** TypeScript (`strict mode`)
- **Renderização 2.5D:** Phaser 3
- **Interface e Menus:** React 19 + Tailwind CSS v4
- **Estado:** Zustand
- **Persistência Local:** IndexedDB
- **Build e Dev Server:** Vite
- **Testes:** Vitest (unitários) e Playwright (E2E)

O jogo roda integralmente no navegador, sem necessidade de servidor externo, autenticação ou APIs pagas.

## Como Executar Localmente

```bash
npm install
npm run dev
```

Outros comandos úteis:

```bash
npm run typecheck   # Verifica tipos TypeScript em modo estrito
npm run build       # Gera build de produção em dist/
npm run preview     # Pré-visualiza o build de produção
npm run test        # Executa os testes unitários (Vitest)
npm run test:e2e    # Executa a suíte E2E (Playwright)
```

## Escopo do MVP (`v0.1.0`)

- Mapa estratégico 2.5D com 8 territórios interconectados (Roma, Campânia, Gália Cisalpina, Gália, Germânia, Sicília, Norte da África e Hispânia) e névoa de guerra.
- Sistema de turnos sazonais em 10 etapas, economia completa, 4 políticas tributárias e 9 construções.
- Recrutamento de 9 categorias de tropas, nomeação de generais, postura, divisão e reunião de legiões.
- Batalhas táticas em tempo real em campo isométrico 2.5D com 7 formações, pathfinding A*, modificadores de flanco/retaguarda/elevação/floresta/clima, pausa e velocidades `0.5x`–`3x`.
- Diplomacia com 8 ações, carreira política, missões do Senado, eventos históricos e IA estratégica por perfil.
- Salvamento manual, auto-save sazonal e configurações persistidas em IndexedDB.
- Condições de campanha: **Vitória** ao controlar 6 dos 8 territórios e manter Roma por 3 turnos consecutivos; **Derrota** ao perder Roma.

## Documentação

- [GAME_DESIGN_DOCUMENT.md](./GAME_DESIGN_DOCUMENT.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [ROADMAP.md](./ROADMAP.md)
- [ART_DIRECTION.md](./ART_DIRECTION.md)
- [GAME_BALANCE.md](./GAME_BALANCE.md)
- [TASKS.md](./TASKS.md)
- [CHANGELOG.md](./CHANGELOG.md)
