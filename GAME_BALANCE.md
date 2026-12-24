# Balanceamento do Jogo — IMPERIUM: A Ascensão de Roma

Todos os parâmetros abaixo residem em `src/data/*.json` e podem ser ajustados sem alterar código de simulação.

---

## 1. Dificuldades

| Dificuldade | Tesouro Inicial | Mod. IA Renda | Mod. IA Combate | Mod. Combate Jogador | Agressividade IA |
|---|---:|---:|---:|---:|---:|
| Recruta | 1.600 den. | `0.85x` | `0.90x` | `1.12x` | Baixa (`0.75x`) |
| Legado | 1.200 den. | `1.00x` | `1.00x` | `1.00x` | Média (`1.00x`) |
| Cônsul | 950 den. | `1.20x` | `1.12x` | `0.94x` | Alta (`1.25x`) |

---

## 2. Políticas Tributárias

| Nível | Multiplicador de Imposto | Felicidade/Turno | Risco de Revolta Extra |
|---|---:|---:|---:|
| Baixa | `0.75x` | `+8` | `-6` |
| Normal | `1.00x` | `0` | `0` |
| Alta | `1.35x` | `-8` | `+8` |
| Extorsiva | `1.70x` | `-18` | `+18` |

---

## 3. Construções (9 Infraestruturas)

| Obra | Custo | Prazo | Manutenção | Principais Benefícios |
|---|---:|---:|---:|---|
| Estradas | 280 | 2 turnos | 10 | +35 comércio, +1 mobilidade de entrada/saída |
| Aquedutos | 420 | 3 turnos | 18 | +14 felicidade, +100 crescimento pop., +10 riqueza |
| Mercados | 320 | 2 turnos | 12 | +95 receita tributária/comercial, +25 riqueza |
| Portos | 380 | 2 turnos | 15 | +120 comércio marítimo (exige costa), +15 riqueza |
| Quartéis | 340 | 2 turnos | 20 | +120 capacidade de recrutamento, +1 XP inicial |
| Muralhas | 450 | 3 turnos | 16 | +40% defesa de guarnição, -6 risco de revolta |
| Fazendas | 240 | 1 turno | 8 | +180 alimentos, +40 crescimento pop. |
| Templos | 300 | 2 turnos | 12 | +10 felicidade, +10 lealdade, +4 prestígio |
| Anfiteatros | 520 | 3 turnos | 25 | +18 felicidade, +12 lealdade, -10 risco revolta |

---

## 4. Categorias de Tropas (9 Unidades)

| Unidade | Soldados | Ataque | Defesa | Vel. | Disciplina | Moral | Alcance | Custo | Manut. | Exclusiva |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Legionários | 160 | 18 | 20 | 56 | 90 | 88 | 0 | 260 | 45 | Roma |
| Infantaria Pesada | 140 | 16 | 17 | 50 | 76 | 78 | 0 | 210 | 36 | Todas |
| Infantaria Leve | 150 | 12 | 10 | 74 | 66 | 68 | 0 | 120 | 20 | Todas |
| Arqueiros | 120 | 13 | 7 | 62 | 70 | 64 | 290 | 160 | 26 | Todas |
| Cavalaria | 80 | 20 | 13 | 108 | 74 | 80 | 0 | 280 | 48 | Todas |
| Lanceiros | 140 | 14 | 18 | 54 | 78 | 76 | 0 | 150 | 26 | Todas |
| Auxiliares | 130 | 13 | 12 | 66 | 72 | 72 | 120 | 140 | 22 | Todas |
| Elefantes de Guerra | 24 | 34 | 24 | 64 | 65 | 85 | 0 | 480 | 82 | Cartago |
| Máquinas de Cerco | 40 | 28 | 6 | 30 | 80 | 70 | 380 | 360 | 55 | Todas |

---

## 5. Formações Táticas (7 Opções)

| Formação | Ataque | Defesa | Def. Projétil | Velocidade | Carga | Moral |
|---|---:|---:|---:|---:|---:|---:|
| Linha | `1.00x` | `1.00x` | `1.00x` | `1.00x` | `1.00x` | `+0` |
| Coluna | `0.95x` | `0.85x` | `0.90x` | `1.22x` | `1.15x` | `+2` |
| Cunha | `1.18x` | `0.88x` | `0.90x` | `1.08x` | `1.38x` | `+6` |
| Defensiva | `0.82x` | `1.28x` | `1.15x` | `0.78x` | `0.70x` | `+8` |
| Testudo | `0.68x` | `1.32x` | `2.10x` | `0.62x` | `0.60x` | `+10` |
| Flancos Reforçados | `1.08x` | `1.12x` | `1.05x` | `0.92x` | `1.05x` | `+4` |
| Reserva Estratégica | `0.92x` | `1.16x` | `1.10x` | `1.06x` | `0.95x` | `+12` |

---

## 6. Multiplicadores de Combate

- **Flanco:** `1.30x` dano, impacto de moral `-6`.
- **Retaguarda:** `1.60x` dano, impacto de moral `-12`.
- **Elevação favorável:** `+15%` ataque.
- **Floresta (defensor):** `-25%` dano de projéteis; cavalaria sofre `-20%` eficácia em floresta.
- **Chuva:** `-22%` precisão/alcance de arqueiros, `+25%` fadiga acumulada.
- **Neblina:** `-30%` precisão de projéteis.
- **Vitória no MVP:** `>= 6` de `8` territórios e manter `roma` por `3` turnos consecutivos.
- **Derrota no MVP:** perda do território `roma`.
