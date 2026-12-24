import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createInitialCampaignState } from '@/core/createInitialState';
import { resetDBCacheForTests } from '@/storage/indexedDb';
import {
  deleteSave,
  listSaves,
  loadGame,
  loadSettings,
  saveGame,
  saveSettings,
} from '@/storage/saveManager';

describe('Persistência IndexedDB', () => {
  beforeEach(() => {
    resetDBCacheForTests();
  });

  it('salva, lista, carrega e exclui campanhas no IndexedDB', async () => {
    const state = createInitialCampaignState('consul', 'Júlio César');
    state.turn = 5;
    state.factions.rome.treasury = 2400;

    await saveGame('slot_test_1', 'Invasão da Gália', state, false);
    const list = await listSaves();
    expect(list.some((s) => s.id === 'slot_test_1' && s.turn === 5)).toBe(true);

    const loaded = await loadGame('slot_test_1');
    expect(loaded).not.toBeNull();
    expect(loaded?.state.commanderName).toBe('Júlio César');
    expect(loaded?.state.factions.rome.treasury).toBe(2400);

    await deleteSave('slot_test_1');
    const afterDelete = await loadGame('slot_test_1');
    expect(afterDelete).toBeNull();
  });

  it('persiste configurações do usuário', async () => {
    await saveSettings({
      soundEnabled: false,
      soundVolume: 0.25,
      atmosphereEnabled: true,
      showTips: false,
      defaultBattleSpeed: 3,
    });
    const loaded = await loadSettings();
    expect(loaded.soundEnabled).toBe(false);
    expect(loaded.soundVolume).toBe(0.25);
    expect(loaded.defaultBattleSpeed).toBe(3);
  });
});
