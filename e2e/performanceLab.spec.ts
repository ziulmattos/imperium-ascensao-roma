import { expect, test } from '@playwright/test';
import fs from 'node:fs';

async function readIndexedDbSnapshot(page: import('@playwright/test').Page): Promise<{
  saves: unknown[];
  settings: unknown[];
}> {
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
    const saves = await readAll('saves');
    const settings = await readAll('settings');
    db.close();
    return { saves, settings };
  });
}

test.describe('IMPERIUM — Laboratório de Performance (E2E)', () => {
  test('menu, teste curto, bloqueio de config, cancelamento, repetição, comparação, exportação/importação, integridade de saves e batalha normal', async ({
    page,
  }) => {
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

    // Abre com temporizacao reduzida exclusiva para testes automatizados
    await page.goto('/?perfTestFast=1');
    await expect(page.getByTestId('main-menu-screen')).toBeVisible();
    await expect(page.getByTestId('btn-perf-lab')).toBeVisible();

    // Captura estado do IndexedDB antes do laboratorio (criando um save via campanha primeiro para testar preservacao real)
    await page.getByTestId('btn-new-campaign').click();
    await page.getByTestId('btn-start-campaign').click();
    await expect(page.getByTestId('top-command-bar')).toBeVisible();
    await page.waitForTimeout(500);
    await page.getByTestId('btn-open-menu').click();
    await expect(page.getByTestId('main-menu-screen')).toBeVisible();

    const dbBefore = await readIndexedDbSnapshot(page);
    expect(dbBefore.saves.length).toBeGreaterThanOrEqual(1);

    // 1. Abrir Laboratorio de Performance
    await page.getByTestId('btn-perf-lab').click();
    await expect(page.getByTestId('perf-lab-screen')).toBeVisible();
    await expect(page.getByTestId('perf-top-bar')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(1);
    await page.waitForTimeout(800);

    // 2. Configurar Carga Grafica 500 + Teste rapido e iniciar
    await page.getByTestId('btn-perf-mode-carga_grafica').click();
    await page.getByTestId('select-perf-graphics-load').selectOption('500');
    await page.getByTestId('select-perf-duration').selectOption('quick_10s');
    await page.getByTestId('btn-perf-start').click();

    // Verificar bloqueio de mudanca de configuracao durante coleta
    await expect(page.getByTestId('btn-perf-start')).toBeDisabled();
    await expect(page.getByTestId('tab-perf-live')).toBeVisible();
    await page.getByTestId('tab-perf-config').click();
    await expect(page.getByTestId('select-perf-graphics-load')).toBeDisabled();
    await page.getByTestId('tab-perf-live').click();

    // Aguardar conclusao (redireciona para aba Resultados)
    await expect(page.getByTestId('perf-runs-table')).toBeVisible({ timeout: 25_000 });
    await expect(page.getByTestId('perf-runs-table')).toContainText('500 min.');
    await expect(page.getByTestId('perf-phase-badge')).toContainText('Concluído');

    // 3. Testar cancelamento com tecla Escape
    await page.getByTestId('tab-perf-config').click();
    await page.getByTestId('select-perf-duration').selectOption('standard_30s');
    await page.getByTestId('btn-perf-start').click();
    await page.waitForTimeout(250);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('perf-phase-badge')).toContainText('Cancelado', { timeout: 10_000 });
    await expect(page.getByTestId('perf-interrupt-banner')).toContainText('cancelada');

    // 4. Testar Repetir (executa novamente a ultima config e adiciona mais uma linha)
    await page.getByTestId('btn-perf-repeat').click();
    await expect(page.getByTestId('perf-phase-badge')).toContainText('Concluído', { timeout: 25_000 });

    // 5. Comparar lado a lado
    await page.getByTestId('btn-perf-compare').click();
    await expect(page.getByTestId('perf-comparison-panel')).toBeVisible();
    await expect(page.getByTestId('select-compare-a')).toBeVisible();
    await expect(page.getByTestId('select-compare-b')).toBeVisible();

    // 6. Exportar JSON e CSV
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
    expect(Array.isArray(parsed.runs)).toBe(true);
    expect(parsed.runs.length).toBeGreaterThanOrEqual(2);
    expect(parsed.runs[0].rawFrameIntervalsMs.length).toBeGreaterThan(0);

    const csvDownloadPromise = page.waitForEvent('download');
    await page.getByTestId('btn-perf-export-csv').click();
    const csvDownload = await csvDownloadPromise;
    expect(csvDownload.suggestedFilename()).toMatch(/imperium-perf-.*\.csv$/);
    const csvPath = await csvDownload.path();
    const csvLines = fs.readFileSync(csvPath!, 'utf8').trim().split('\n');
    expect(csvLines.length).toBe(parsed.runs.length + 1);

    // 7. Reimportar JSON valido e rejeitar arquivo incompativel de forma segura
    await page.getByTestId('input-perf-import-json').setInputFiles({
      name: 'ref-valida.json',
      mimeType: 'application/json',
      buffer: Buffer.from(jsonText, 'utf8'),
    });
    await expect(page.getByTestId('perf-import-status')).toContainText('importada');

    await page.getByTestId('input-perf-import-json').setInputFiles({
      name: 'invalido.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{"format":"invalido","schemaVersion":99}', 'utf8'),
    });
    await expect(page.getByTestId('perf-import-status')).toContainText('Formato incompatível');

    // 8. Voltar ao menu (sem canvas residual) e conferir integridade do IndexedDB
    await page.getByTestId('btn-perf-back-menu').click();
    await expect(page.getByTestId('main-menu-screen')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);

    const dbAfter = await readIndexedDbSnapshot(page);
    expect(dbAfter).toEqual(dbBefore);

    // 9. Abrir uma batalha historica normal (Canas) e confirmar exatamente 1 canvas do Phaser e HUD intacto
    await page.getByTestId('btn-historical-battles').click();
    await page.getByTestId('historical-battle-card-canas_216').click();
    await page.getByTestId('btn-launch-historical-battle').click();
    await expect(page.getByTestId('battle-top-bar')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('battle-top-bar')).toContainText('Batalha de Canas');
    await expect(page.getByTestId('phaser-canvas-container').locator('canvas')).toHaveCount(1);

    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toHaveLength(0);
    expect(
      consoleErrors,
      `Console errors: ${consoleErrors.join('\n')}\nFailed URLs: ${failedUrls.join('\n')}`,
    ).toHaveLength(0);
  });
});
