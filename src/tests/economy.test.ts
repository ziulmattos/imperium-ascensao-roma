import { describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '@/core/createInitialState';
import {
  calculateFactionEconomy,
  canBuildInTerritory,
  getTerritoryEconomy,
  recomputeTerritoryMetrics,
  setTerritoryTaxLevel,
  startBuildingConstruction,
} from '@/economy/economySystem';

describe('Sistema Econômico', () => {
  it('calcula receitas maiores com impostos altos e menores com impostos baixos', () => {
    const base = createInitialCampaignState('legado');
    const low = setTerritoryTaxLevel(base, 'roma', 'baixa');
    const high = setTerritoryTaxLevel(base, 'roma', 'alta');
    const extort = setTerritoryTaxLevel(base, 'roma', 'extorsiva');

    const ecoLow = getTerritoryEconomy(low, low.territories.roma);
    const ecoHigh = getTerritoryEconomy(high, high.territories.roma);
    const ecoExt = getTerritoryEconomy(extort, extort.territories.roma);

    expect(ecoHigh.taxIncome).toBeGreaterThan(ecoLow.taxIncome);
    expect(ecoExt.taxIncome).toBeGreaterThan(ecoHigh.taxIncome);
  });

  it('impede construção duplicada, porto em província não costeira e obra sem tesouro', () => {
    const state = createInitialCampaignState('legado');
    expect(canBuildInTerritory(state, 'roma', 'quarteis').ok).toBe(false);

    // Gália Cisalpina não é costeira
    const cisalpinaState = structuredClone(state);
    cisalpinaState.territories.cisalpina.ownerId = 'rome';
    expect(canBuildInTerritory(cisalpinaState, 'cisalpina', 'portos').ok).toBe(false);

    // Tesouro insuficiente
    const poor = structuredClone(state);
    poor.factions.rome.treasury = 50;
    expect(canBuildInTerritory(poor, 'roma', 'mercados').ok).toBe(false);
  });

  it('inicia construção, desconta tesouro e impede segunda obra simultânea', () => {
    const state = createInitialCampaignState('legado');
    const before = state.factions.rome.treasury;
    const res = startBuildingConstruction(state, 'roma', 'mercados');
    expect(res.ok).toBe(true);
    expect(res.state.factions.rome.treasury).toBe(before - 320);
    expect(res.state.territories.roma.buildingQueue?.buildingId).toBe('mercados');
    expect(canBuildInTerritory(res.state, 'roma', 'fazendas').ok).toBe(false);
  });

  it('calcula saldo financeiro imperial e balanço de alimentos corretamente', () => {
    const state = createInitialCampaignState('legado');
    const eco = calculateFactionEconomy(state, 'rome');
    expect(eco.taxIncome).toBeGreaterThan(0);
    expect(eco.militaryExpense).toBeGreaterThan(0);
    expect(eco.adminExpense).toBe(64); // 2 territórios * 32
    expect(eco.netBalance).toBe(
      eco.taxIncome +
        eco.tradeIncome +
        eco.tributeIncome -
        eco.militaryExpense -
        eco.adminExpense -
        eco.infraExpense -
        eco.occupationExpense -
        eco.tributeExpense,
    );
  });

  it('eleva risco de revolta e reduz felicidade com imposto extorsivo', () => {
    const state = createInitialCampaignState('legado');
    const ext = setTerritoryTaxLevel(state, 'campania', 'extorsiva');
    const next = recomputeTerritoryMetrics(ext.territories.campania);
    expect(next.happiness).toBeLessThan(state.territories.campania.happiness);
    expect(next.revoltRisk).toBeGreaterThan(state.territories.campania.revoltRisk);
  });
});
