# IMPERIUM — A Ascensão de Roma
## Documento de Design de Jogo (GDD)

**Versão:** 0.1.0 (Fase 0 + Primeiro MVP Jogável)  
**Idioma Oficial:** Português Brasileiro (`pt-BR`)  
**Plataforma Alvo:** Navegador desktop (local, sem servidor externo ou API paga)  
**Resoluções Alvo:** `1920x1080`, `2560x1440`, `3440x1440`, `3840x2160`

---

## 1. Visão e Pilares de Design

**IMPERIUM — A Ascensão de Roma** é um jogo de estratégia histórica que resgata a profundidade tática e a clareza de leitura dos clássicos militares dos anos 90, unindo campanha em turnos por estações do ano e batalhas táticas em tempo real com pausa ativa.

### Pilares Fundamentais
1. **Clareza de Sala de Comando:** toda informação crítica (tesouro, saldo sazonal, alimentos, ameaças de fronteira, progresso de vitória) está visível em linguagem diegética romana — mármore, bronze, ouro envelhecido e pergaminho.
2. **Decisões com Consequências Reais:** impostos altos alimentam as legiões mas corroem a lealdade; marchas rápidas cansam a tropa; avançar sem proteger os flancos expõe a formação a cargas devastadoras.
3. **Acessibilidade sem Perder Profundidade:** no MVP o jogador pode comandar imediatamente a Itália desde o primeiro turno, recrutar tropas, construir obras, negociar tratados e conduzir batalhas completas sem microgerenciamento punitivo.
4. **Arquitetura Evolutiva:** dados de balanceamento em JSON e camadas estritamente separadas permitem expandir de 8 territórios no MVP para as 14 regiões do Mediterrâneo antigo e futuras mecânicas (frotas, cercos, espionagem, tecnologia).

---

## 2. Loop Principal de Jogo

```
Mapa Estratégico (Turnos Sazonais)
  ├─ Administrar províncias (tributos, obras, guarnições)
  ├─ Gerir economia, diplomacia e missões do Senado
  ├─ Recrutar e reorganizar legiões
  ├─ Mover exércitos por estradas e rotas marítimas
  │     └─ Encontro inimigo ──► Campo de Batalha Tático (Tempo Real)
  │                                ├─ Pré-batalha (posicionamento e formações)
  │                                ├─ Combate (pausa, velocidade 0.5x–3x, flancos, cargas)
  │                                └─ Relatório de Batalha (baixas, XP, conquista)
  └─ Encerrar Turno (10 etapas sazonais + IA adversária + Relatório)
```

---

## 3. Mapa Estratégico

### 3.1 Campanha Completa (Visão Pós-MVP — 14 Regiões)
Itália, Gália, Hispânia, Britânia, Germânia, Grécia, Macedônia, Egito, Norte da África, Ásia Menor, Síria, Judeia, Mesopotâmia e Dácia.

### 3.2 Primeiro MVP Jogável (8 Territórios Interconectados)
| ID | Território | Facção Inicial | Tipo | Conexões |
|---|---|---|---|---|
| `roma` | Roma (Lácio) | República de Roma | Capital | `cisalpina`, `campania` |
| `campania` | Campânia | República de Roma | Costeiro / Porto | `roma`, `sicilia` |
| `cisalpina` | Gália Cisalpina | Confederação Gaulesa | Interior / Fronteira | `roma`, `galia`, `germania` |
| `galia` | Gália | Confederação Gaulesa | Capital | `cisalpina`, `germania`, `hispania` |
| `germania` | Germânia | Confederação Gaulesa | Florestal / Fronteira | `cisalpina`, `galia` |
| `sicilia` | Sicília | República de Cartago | Ilha / Porto | `campania`, `cartago`, `hispania` |
| `cartago` | Norte da África (Cartago) | República de Cartago | Capital / Porto | `sicilia`, `hispania` |
| `hispania` | Hispânia | República de Cartago | Costeiro / Porto | `cartago`, `sicilia`, `galia` |

Cada território mantém os 11 atributos: população, riqueza, produção agrícola, capacidade de recrutamento, felicidade, lealdade, cultura, tributação, infraestrutura, guarnição militar e risco de revolta.

---

## 4. Facções do MVP

- **República de Roma (Jogador):** vermelho imperial (`#8B1E1E`) e ouro envelhecido (`#C9A227`). Foco em infantaria disciplinada (`Legionários`), engenharia e administração.
- **República de Cartago (IA Comercial/Marítima):** azul mediterrâneo (`#1F5B7A`) e dourado (`#D8B44B`). Governante: *Amílcar Barca*. Força naval/comercial, cavalaria e elefantes de guerra.
- **Confederação Gaulesa (IA Expansionista/Guerreira):** verde oliva (`#3F6238`) e bronze (`#C29B59`). Governante: *Breno dos Arvernos*. Infantaria feroz, cavalaria leve e emboscadas em florestas.

---

## 5. Sistema de Turnos (10 Etapas)

Cada turno representa uma estação do ano (`Primavera`, `Verão`, `Outono`, `Inverno`), iniciando em `264 a.C.` (Primavera):
1. Arrecadação de impostos e receitas comerciais.
2. Produção de recursos (alimentos e infraestrutura).
3. Pagamento de manutenção militar, despesas administrativas e custos de ocupação.
4. Consumo de alimentos pela população e exércitos.
5. Crescimento populacional e ajuste de felicidade/lealdade.
6. Avanço e conclusão de obras provinciais.
7. Conclusão de recrutamentos enfileirados.
8. Execução das decisões e movimentos das facções adversárias (IA).
9. Eventos históricos/aleatórios e checagem de missões do Senado.
10. Verificação de revoltas, acontecimentos diplomáticos e condições de vitória/derrota.

---

## 6. Economia e Infraestrutura

- **Políticas Tributárias por Província:** Baixa (`0.75x` receita, `+8` felicidade), Normal (`1.0x`), Alta (`1.35x`, `-8` felicidade), Extorsiva (`1.7x`, `-18` felicidade e risco acelerado de revolta).
- **9 Construções Disponíveis:** Estradas, Aquedutos, Mercados, Portos (apenas territórios costeiros), Quartéis, Muralhas, Fazendas, Templos e Anfiteatros.

---

## 7. Sistema Militar e Batalhas Táticas

### 7.1 Categorias de Tropas (9 classes)
Legionários (exclusiva de Roma), Infantaria Pesada, Infantaria Leve, Arqueiros, Cavalaria, Lanceiros, Unidades Auxiliares, Elefantes de Guerra (exclusiva de Cartago) e Máquinas de Cerco.

### 7.2 Formações (7 opções)
Linha, Coluna, Cunha, Formação Defensiva, Testudo, Flancos Reforçados e Reserva Estratégica.

### 7.3 Fatores Táticos
Ângulo de ataque (frontal `1.0x`, flanco `1.30x`, retaguarda `1.60x`), elevação (`+15%` terreno elevado), cobertura florestal (`-25%` dano de projéteis), clima (`Ensolarado`, `Chuva`, `Neblina`), fadiga, experiência, disciplina, moral com colapso/fuga (`routing`), superioridade numérica e aura do comandante.

---

## 8. Diplomacia, Política e Condições de Vitória

- **Ações Diplomáticas:** Declarar guerra, negociar paz, formar aliança, acordo comercial, passagem militar, oferecer presente, cobrar tributo e propor vassalagem.
- **Carreira Política:** Tribuno Militar → Questor → Pretor → Cônsul → Procônsul → Imperator, acompanhada por 6 indicadores (prestígio militar, popularidade, influência no Senado, lealdade das tropas, reputação diplomática e prosperidade econômica) e missões do Senado.
- **Vitória no MVP:** controlar **6 dos 8 territórios** e manter **Roma por 3 turnos consecutivos** (ou conquistar todos os 8 territórios sem resistência inimiga).
- **Derrota no MVP:** perda do território de **Roma**.
- **Visão de Expansão Futura (Pós-MVP):** batalhas navais, frotas, corridas de bigas, arenas de gladiadores, cercos urbanos, espionagem, árvore de tecnologias e outras civilizações jogáveis.
