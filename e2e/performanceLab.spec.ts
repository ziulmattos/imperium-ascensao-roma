import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';

interface IndexedDbSnapshot {
  saves: unknown[];
  userSettings: { soundEnabled?: boolean } | null;
  historicalProgress: Record<string, { victories?: number }> | null;
}

function attachErrorCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedUrls: string[] = [];

  page.on('response', (res) => {
    if (res.status() >= 400) failedUrls.push(`${res.status()} ${res.url()}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (!text.includes('fonts.googleapis.com') && !text.includes('fonts.gstatic.com')) {
        consoleErrors.push(text);
      }
    }
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  return {
    assertClean() {
      expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toHaveLength(0);
      expect(
        consoleErrors,
        `Console errors: ${consoleErrors.join('\n')}\nFailed URLs: ${failedUrls.join('\n')}`,
      ).toHaveLength(0);
      expect(failedUrls, `Failed URLs: ${failedUrls.join('\n')}`).toHaveLength(0);
    },
  };
}

async function readIndexedDbSnapshot(page: Page): Promise<IndexedDbSnapshot> {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('imperium_ascensao_roma_v1');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const readAll = (storeName: string) =>
      new Promise<unknown[]>((resolve, reject) => {
        if (!db.objectStoreNames.contains(storeName)) {
          resolve([]);
          return;
        }
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(req.result ?? []);
        req.onerror = () => reject(req.error);
      });
    const readSetting = (key: string) =>
      new Promise<unknown>((resolve, reject) => {
        if (!db.objectStoreNames.contains('settings')) {
          resolve(null);
          return;
        }
        const tx = db.transaction('settings', 'readonly');
        const req = tx.objectStore('settings').get(key);
        req.onsuccess = () => resolve(req.result?.value ?? null);
        req.onerror = () => reject(req.error);
      });

    const saves = await readAll('saves');
    const userSettings = (await readSetting('user_settings')) as { soundEnabled?: boolean } | null;
    const historicalProgress = (await readSetting('historical_progress')) as Record<
      string,
      { victories?: number }
    > | null;
    db.close();
    return { saves, userSettings, historicalProgress };
  });
}

async function seedHistoricalProgress(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('imperium_ascensao_roma_v1');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('settings', 'readwrite');
      tx.objectStore('settings').put({
        key: 'historical_progress',
        value: {
          zama_202: {
            battleId: 'zama_202',
            completed: true,
            victories: 1,
            attempts: 1,
            bestDifficulty: 'recruta',
            bestDurationSeconds: 95,
            bestCasualtiesPct: 18,
            lastPlayedAt: Date.now(),
          },
        },
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
}

async function waitForLabReady(page: Page): Promise<void> {
  await expect(page.getByTestId('perf-lab-screen')).toBeVisible();
  await expect(page.getByTestId('perf-top-bar')).toBeVisible();
  await expect(page.getByTestId('phaser-canvas-container')).toHaveAttribute('data-boot-done', 'true', {
    timeout: 30_000,
  });
  await expect(page.getByTestId('phaser-canvas-container')).toHaveAttribute(
    'data-active-scene',
    'BattleScene',
    { timeout: 30_000 },
  );
  await expect(page.getByTestId('perf-lab-screen')).toHaveAttribute('data-lab-ready', 'true', {
    timeout: 30_000,
  });
  await expect(page.getByTestId('phaser-canvas-container').locator('canvas')).toHaveCount(1);
}

test.describe('IMPERIUM — Laboratório de Performance (E2E)', () => {
  test('bloqueio de controles durante coleta normal (sem perfTestFast) e cancelamento com Esc', async ({
    page,
  }) => {
    const errors = attachErrorCollectors(page);

    await page.goto('/');
    await expect(page.getByTestId('main-menu-screen')).toBeVisible();
    await expect(page.getByTestId('app-version-label')).toContainText('Edição Imperial • 264 a.C.');
    await expect(page.getByTestId('app-version-label')).toContainText('v0.11.0');

    await page.getByTestId('btn-perf-lab').click();
    await waitForLabReady(page);

    const lab = page.getByTestId('perf-lab-screen');
    await page.getByTestId('btn-perf-mode-carga_grafica').click();
    await page.getByTestId('select-perf-graphics-load').selectOption('500');
    await page.getByTestId('select-perf-duration').selectOption('standard_30s');
    await page.getByTestId('btn-perf-start').click();

    // Execucao real (5 s aquecimento + 30 s medicao): permanece ativa ate o cancelamento
    await expect(lab).toHaveAttribute('data-running', 'true');
    await expect(lab).toHaveAttribute('data-phase', /^(loading|warmup|stabilizing|measuring)$/);
    await expect(page.getByTestId('btn-perf-start')).toBeDisabled();
    await expect(page.getByTestId('btn-perf-cancel')).toBeEnabled();
    await expect(page.getByTestId('tab-perf-live')).toBeVisible();

    await page.getByTestId('tab-perf-config').click();
    await expect(lab).toHaveAttribute('data-running', 'true');
    await expect(page.getByTestId('select-perf-graphics-load')).toBeDisabled();
    await expect(page.getByTestId('select-perf-duration')).toBeDisabled();
    await expect(page.getByTestId('btn-perf-mode-canas_referencia')).toBeDisabled();
    await expect(page.getByTestId('btn-perf-series')).toBeDisabled();

    await page.keyboard.press('Escape');
    await expect(lab).toHaveAttribute('data-running', 'false', { timeout: 15_000 });
    await expect(lab).toHaveAttribute('data-phase', 'cancelled', { timeout: 15_000 });
    await expect(lab).toHaveAttribute('data-runs-count', '1', { timeout: 15_000 });
    await expect(page.getByTestId('perf-phase-badge')).toContainText('Cancelado');
    await expect(page.getByTestId('perf-interrupt-banner')).toContainText('cancelada');

    // Controles voltam a funcionar apos cancelamento
    await expect(page.getByTestId('select-perf-graphics-load')).toBeEnabled();
    await expect(page.getByTestId('select-perf-duration')).toBeEnabled();
    await expect(page.getByTestId('btn-perf-start')).toBeEnabled();

    errors.assertClean();
  });

  test('execução rápida, repetição por ID, comparação, exportação JSON/CSV e importação com validação', async ({
    page,
  }) => {
    const errors = attachErrorCollectors(page);

    await page.goto('/?perfTestFast=1');
    await expect(page.getByTestId('main-menu-screen')).toBeVisible();
    await page.getByTestId('btn-perf-lab').click();
    await waitForLabReady(page);

    const lab = page.getByTestId('perf-lab-screen');
    await page.getByTestId('btn-perf-mode-carga_grafica').click();
    await page.getByTestId('select-perf-graphics-load').selectOption('500');
    await page.getByTestId('select-perf-duration').selectOption('quick_10s');
    await page.getByTestId('btn-perf-start').click();

    // Aguarda especificamente a execucao 1 concluir
    await expect(lab).toHaveAttribute('data-runs-count', '1', { timeout: 30_000 });
    await expect(lab).toHaveAttribute('data-running', 'false', { timeout: 30_000 });
    await expect(lab).toHaveAttribute('data-phase', 'completed', { timeout: 30_000 });
    const run1Id = (await lab.getAttribute('data-last-run-id')) ?? '';
    expect(run1Id.length).toBeGreaterThan(0);

    const run1Row = page.getByTestId('perf-runs-table').locator(`tbody tr[data-run-id="${run1Id}"]`);
    await expect(run1Row).toBeVisible();
    await expect(run1Row).toContainText('500 min.');
    await expect(page.getByTestId('perf-phase-badge')).toContainText('Concluído');

    // Repeticao deve gerar nova linha com ID distinto
    await page.getByTestId('btn-perf-repeat').click();
    await expect(lab).toHaveAttribute('data-runs-count', '2', { timeout: 30_000 });
    await expect(lab).toHaveAttribute('data-running', 'false', { timeout: 30_000 });
    await expect(lab).toHaveAttribute('data-phase', 'completed', { timeout: 30_000 });
    const run2Id = (await lab.getAttribute('data-last-run-id')) ?? '';
    expect(run2Id.length).toBeGreaterThan(0);
    expect(run2Id).not.toBe(run1Id);
    await expect(page.getByTestId('perf-runs-table').locator(`tbody tr[data-run-id="${run2Id}"]`)).toBeVisible();
    await expect(page.getByTestId('perf-runs-table').locator('tbody tr')).toHaveCount(2);

    // Comparacao lado a lado
    await page.getByTestId('btn-perf-compare').click();
    await expect(page.getByTestId('perf-comparison-panel')).toBeVisible();
    await expect(page.getByTestId('select-compare-a')).toBeVisible();
    await expect(page.getByTestId('select-compare-b')).toBeVisible();

    // Exportacao JSON
    const jsonDownloadPromise = page.waitForEvent('download');
    await page.getByTestId('btn-perf-export-json').click();
    const jsonDownload = await jsonDownloadPromise;
    expect(jsonDownload.suggestedFilename()).toMatch(/imperium-perf-.*\.json$/);
    const jsonPath = await jsonDownload.path();
    expect(jsonPath).toBeTruthy();
    const jsonText = fs.readFileSync(jsonPath!, 'utf8');
    const parsed = JSON.parse(jsonText);
    expect(parsed.format).toBe('imperium-perf-lab-report');
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.appVersion).toBe('0.11.0');
    expect(parsed.labVersion).toBe('0.9.6');
    expect(Array.isArray(parsed.runs)).toBe(true);
    expect(parsed.runs).toHaveLength(2);
    expect(parsed.runs[0].environment.appVersion).toBe('0.11.0');
    expect(parsed.runs[0].rawFrameIntervalsMs.length).toBeGreaterThan(0);
    expect(parsed.runEligibility).toHaveLength(2);

    // Exportacao CSV
    const csvDownloadPromise = page.waitForEvent('download');
    await page.getByTestId('btn-perf-export-csv').click();
    const csvDownload = await csvDownloadPromise;
    expect(csvDownload.suggestedFilename()).toMatch(/imperium-perf-.*\.csv$/);
    const csvPath = await csvDownload.path();
    const csvLines = fs.readFileSync(csvPath!, 'utf8').trim().split('\n');
    expect(csvLines).toHaveLength(parsed.runs.length + 1);
    expect(csvLines[0]).toContain('serie_id');
    expect(csvLines[0]).toContain('resolucao_solicitada');
    expect(csvLines[0]).toContain('elegivel_veredito');

    // Reimportacao valida e rejeicao de arquivo incompativel
    await page.getByTestId('input-perf-import-json').setInputFiles({
      name: 'ref-valida.json',
      mimeType: 'application/json',
      buffer: Buffer.from(jsonText, 'utf8'),
    });
    await expect(page.getByTestId('perf-import-status')).toContainText('importada');
    await expect(lab).toHaveAttribute('data-imported-count', '2');
    await expect(page.getByTestId('perf-runs-table').locator('tbody tr')).toHaveCount(4);

    await page.getByTestId('input-perf-import-json').setInputFiles({
      name: 'invalido.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"format":"invalido","schemaVersion":99}', 'utf8'),
    });
    await expect(page.getByTestId('perf-import-status')).toContainText('Formato incompatível');
    await expect(lab).toHaveAttribute('data-imported-count', '2');

    errors.assertClean();
  });

  test('integridade de saves, preferências e progresso histórico ao passar pelo laboratório e abrir Canas', async ({
    page,
  }) => {
    const errors = attachErrorCollectors(page);

    await page.goto('/?perfTestFast=1');
    await expect(page.getByTestId('main-menu-screen')).toBeVisible();

    // Cria save real via nova campanha e aguarda gravacao no IndexedDB
    await page.getByTestId('btn-new-campaign').click();
    await page.getByTestId('btn-start-campaign').click();
    await expect(page.getByTestId('top-command-bar')).toBeVisible();
    await expect(page.getByTestId('phaser-canvas-container')).toHaveAttribute(
      'data-boot-done',
      'true',
      { timeout: 30_000 },
    );
    await expect
      .poll(async () => (await readIndexedDbSnapshot(page)).saves.length, { timeout: 15_000 })
      .toBeGreaterThanOrEqual(1);

    await page.getByTestId('btn-open-menu').click();
    await expect(page.getByTestId('main-menu-screen')).toBeVisible();
    await expect(page.getByTestId('btn-continue-campaign')).toBeVisible();

    // Altera preferencia real e aguarda persistencia
    await page.getByTestId('btn-menu-settings').click();
    await expect(page.getByTestId('modal-settings')).toBeVisible();
    await page.getByTestId('btn-toggle-sound').click();
    await page.getByTestId('btn-close-modal-settings').click();
    await expect
      .poll(async () => (await readIndexedDbSnapshot(page)).userSettings?.soundEnabled, {
        timeout: 15_000,
      })
      .toBe(false);

    // Registra progresso historico e recarrega para validar leitura real no menu
    await seedHistoricalProgress(page);
    await page.reload();
    await expect(page.getByTestId('btn-continue-campaign')).toBeVisible();
    await expect(page.getByTestId('btn-historical-battles')).toContainText('1/8');

    const dbBefore = await readIndexedDbSnapshot(page);
    expect(dbBefore.saves.length).toBeGreaterThanOrEqual(1);
    expect(dbBefore.userSettings?.soundEnabled).toBe(false);
    expect(dbBefore.historicalProgress?.zama_202?.victories).toBe(1);

    // Entra no laboratorio, executa coleta curta e retorna ao menu sem canvas residual
    await page.getByTestId('btn-perf-lab').click();
    await waitForLabReady(page);

    const lab = page.getByTestId('perf-lab-screen');
    await page.getByTestId('btn-perf-mode-carga_grafica').click();
    await page.getByTestId('select-perf-graphics-load').selectOption('500');
    await page.getByTestId('select-perf-duration').selectOption('quick_10s');
    await page.getByTestId('btn-perf-start').click();
    await expect(lab).toHaveAttribute('data-runs-count', '1', { timeout: 30_000 });
    await expect(lab).toHaveAttribute('data-running', 'false', { timeout: 30_000 });
    await expect(lab).toHaveAttribute('data-phase', 'completed', { timeout: 30_000 });

    await page.getByTestId('btn-perf-back-menu').click();
    await expect(page.getByTestId('main-menu-screen')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);

    const dbAfter = await readIndexedDbSnapshot(page);
    expect(dbAfter).toEqual(dbBefore);

    // Reabre uma batalha historica normal (Canas) e valida cena ativa, titulo e canvas unico
    await page.getByTestId('btn-historical-battles').click();
    await expect(page.getByTestId('historical-battles-screen')).toBeVisible();
    await page.getByTestId('historical-battle-card-canas_216').click();
    await page.getByTestId('btn-launch-historical-battle').click();
    await expect(page.getByTestId('battle-top-bar')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('battle-top-bar')).toContainText('Batalha de Canas');
    await expect(page.getByTestId('btn-start-battle')).toBeVisible();
    await expect(page.getByTestId('phaser-canvas-container')).toHaveAttribute(
      'data-boot-done',
      'true',
      { timeout: 30_000 },
    );
    await expect(page.getByTestId('phaser-canvas-container')).toHaveAttribute(
      'data-active-scene',
      'BattleScene',
      { timeout: 30_000 },
    );
    await expect(page.getByTestId('phaser-canvas-container').locator('canvas')).toHaveCount(1);

    errors.assertClean();
  });
});
