import { openImperiumDB, SAVES_STORE, SETTINGS_STORE } from './indexedDb';
import type {
  CampaignState,
  GameSettings,
  HistoricalBattleRecord,
  SaveRecord,
  SaveSlotMeta,
} from '@/core/types';

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  soundVolume: 0.45,
  atmosphereEnabled: true,
  showTips: true,
  defaultBattleSpeed: 1,
};

function wrapReq<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Erro de leitura/escrita no IndexedDB.'));
  });
}

export async function saveGame(
  slotId: string,
  name: string,
  state: CampaignState,
  isAutoSave = false,
): Promise<SaveSlotMeta> {
  const db = await openImperiumDB();
  const territoriesOwned = Object.values(state.territories).filter((t) => t.ownerId === 'rome').length;
  const record: SaveRecord = {
    id: slotId,
    name: name.trim() || `Campanha — Turno ${state.turn}`,
    updatedAt: Date.now(),
    isAutoSave,
    turn: state.turn,
    yearBC: state.yearBC,
    season: state.season,
    difficulty: state.difficulty,
    territoriesOwned,
    treasury: state.factions.rome.treasury,
    state: structuredClone(state),
  };

  const tx = db.transaction(SAVES_STORE, 'readwrite');
  await wrapReq(tx.objectStore(SAVES_STORE).put(record));
  const { state: _ignored, ...meta } = record;
  return meta;
}

export async function loadGame(slotId: string): Promise<SaveRecord | null> {
  const db = await openImperiumDB();
  const tx = db.transaction(SAVES_STORE, 'readonly');
  const result = await wrapReq<SaveRecord | undefined>(tx.objectStore(SAVES_STORE).get(slotId));
  return result ?? null;
}

export async function listSaves(): Promise<SaveSlotMeta[]> {
  const db = await openImperiumDB();
  const tx = db.transaction(SAVES_STORE, 'readonly');
  const records = await wrapReq<SaveRecord[]>(tx.objectStore(SAVES_STORE).getAll());
  return records
    .map(({ state: _ignored, ...meta }) => meta)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteSave(slotId: string): Promise<void> {
  const db = await openImperiumDB();
  const tx = db.transaction(SAVES_STORE, 'readwrite');
  await wrapReq(tx.objectStore(SAVES_STORE).delete(slotId));
}

export async function saveSettings(settings: GameSettings): Promise<void> {
  const db = await openImperiumDB();
  const tx = db.transaction(SETTINGS_STORE, 'readwrite');
  await wrapReq(tx.objectStore(SETTINGS_STORE).put({ key: 'user_settings', value: settings }));
}

export async function loadSettings(): Promise<GameSettings> {
  const db = await openImperiumDB();
  const tx = db.transaction(SETTINGS_STORE, 'readonly');
  const res = await wrapReq<{ key: string; value: GameSettings } | undefined>(
    tx.objectStore(SETTINGS_STORE).get('user_settings'),
  );
  return { ...DEFAULT_SETTINGS, ...(res?.value ?? {}) };
}

export async function saveHistoricalProgress(
  records: Record<string, HistoricalBattleRecord>,
): Promise<void> {
  const db = await openImperiumDB();
  const tx = db.transaction(SETTINGS_STORE, 'readwrite');
  await wrapReq(tx.objectStore(SETTINGS_STORE).put({ key: 'historical_progress', value: records }));
}

export async function loadHistoricalProgress(): Promise<Record<string, HistoricalBattleRecord>> {
  const db = await openImperiumDB();
  const tx = db.transaction(SETTINGS_STORE, 'readonly');
  const res = await wrapReq<
    { key: string; value: Record<string, HistoricalBattleRecord> } | undefined
  >(tx.objectStore(SETTINGS_STORE).get('historical_progress'));
  return res?.value ?? {};
}
