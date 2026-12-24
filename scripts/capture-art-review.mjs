import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(process.cwd(), process.argv[2] || 'screenshots/before');
const baseURL = process.argv[3] || 'http://localhost:5173';
fs.mkdirSync(outDir, { recursive: true });

const systemChrome = '/usr/bin/google-chrome';
const useSystemChrome = fs.existsSync(systemChrome);

async function measureFrameDeltas(page, frames = 20) {
  return page.evaluate(
    (n) =>
      new Promise((resolve) => {
        const deltas = [];
        let last = performance.now();
        let count = 0;
        function step(now) {
          deltas.push(now - last);
          last = now;
          count++;
          if (count >= n) {
            const avg = deltas.reduce((a, b) => a + b, 0) / Math.max(1, deltas.length);
            resolve({ avgMs: Number(avg.toFixed(1)), approxFps: Number((1000 / Math.max(1, avg)).toFixed(1)) });
          } else {
            requestAnimationFrame(step);
          }
        }
        requestAnimationFrame(step);
      }),
    frames,
  );
}

async function run() {
  const consoleErrors = [];
  const pageErrors = [];
  const failedUrls = [];

  const browser = await chromium.launch({
    headless: true,
    ...(useSystemChrome
      ? {
          executablePath: systemChrome,
          args: [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-webgl',
            '--ignore-gpu-blocklist',
            '--no-sandbox',
          ],
        }
      : {
          args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
        }),
  });

  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    const page = await context.newPage();

    page.on('response', (res) => {
      if (res.status() >= 400) failedUrls.push(`${res.status()} ${res.url()}`);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const txt = msg.text();
        if (!txt.includes('fonts.googleapis.com') && !txt.includes('fonts.gstatic.com')) {
          consoleErrors.push(txt);
        }
      }
    });
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    const shot = async (name, waitMs = 350) => {
      if (waitMs > 0) await page.waitForTimeout(waitMs);
      await page.screenshot({ path: path.join(outDir, name) });
      console.log(`captured ${name}`);
    };

    // 1. Menu Principal (1920x1080)
    await page.goto(baseURL, { waitUntil: 'networkidle' });
    await page.getByTestId('main-menu-screen').waitFor({ state: 'visible', timeout: 15000 });
    await shot('01_menu_1920x1080.png', 700);

    // 2. Configurações (1920x1080)
    await page.getByTestId('btn-menu-settings').click();
    await page.getByTestId('modal-settings').waitFor({ state: 'visible' });
    await shot('02_configuracoes_1920x1080.png', 300);
    await page.getByTestId('btn-close-modal-settings').click();

    // 3. Nova Campanha (1920x1080)
    await page.getByTestId('btn-new-campaign').click();
    await page.getByTestId('new-campaign-screen').waitFor({ state: 'visible' });
    await shot('03_nova_campanha_1920x1080.png', 400);

    // 4. Mapa Estratégico (1920x1080)
    await page.getByTestId('btn-start-campaign').click();
    await page.getByTestId('top-command-bar').waitFor({ state: 'visible' });
    await page.getByTestId('phaser-canvas-container').waitFor({ state: 'visible' });
    await shot('04_mapa_1920x1080.png', 1800);
    const mapPerf = await measureFrameDeltas(page, 18);
    console.log('map_perf_1920x1080:', JSON.stringify(mapPerf));

    // Capturar mapa em Ultrawide 3440x1440 antes dos modais
    await page.setViewportSize({ width: 3440, height: 1440 });
    await page.waitForTimeout(900);
    await page.getByTestId('btn-center-rome').click();
    await shot('12_mapa_3440x1440.png', 900);

    // Voltar para Full HD para modais
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(600);

    // 5. Modal Militar
    await page.getByTestId('btn-nav-military').click();
    await page.getByTestId('modal-military').waitFor({ state: 'visible' });
    await shot('05_militar_1920x1080.png', 300);
    await page.getByTestId('btn-close-modal-military').click();

    // 6. Modal Senado / Política
    await page.getByTestId('btn-nav-politics').click();
    await page.getByTestId('modal-politics').waitFor({ state: 'visible' });
    await shot('06_senado_1920x1080.png', 300);
    await page.getByTestId('btn-close-modal-politics').click();

    // 7. Modal Finanças
    await page.getByTestId('btn-nav-finance').click();
    await page.getByTestId('modal-finance').waitFor({ state: 'visible' });
    await shot('07_financas_1920x1080.png', 300);
    await page.getByTestId('btn-close-modal-finance').click();

    // 8. Modal Diplomacia
    await page.getByTestId('btn-nav-diplomacy').click();
    await page.getByTestId('modal-diplomacy').waitFor({ state: 'visible' });
    await shot('08_diplomacia_1920x1080.png', 300);
    await page.getByTestId('btn-close-modal-diplomacy').click();

    // 9. Modal Confirmação de Guerra
    await page.getByTestId('btn-move-to-cisalpina').click();
    await page.getByTestId('modal-war-confirm').waitFor({ state: 'visible' });
    await shot('09_guerra_confirmacao_1920x1080.png', 300);

    // 10. Campo de Batalha Pré-Combate (1920x1080)
    await page.getByTestId('btn-confirm-war').click();
    await page.getByTestId('battle-top-bar').waitFor({ state: 'visible' });
    await shot('10_batalha_pre_1920x1080.png', 1500);

    // 11. Campo de Batalha Combate Ativo (1920x1080)
    await page.getByTestId('btn-start-battle').click();
    await page.getByTestId('btn-order-select-all').click();
    await page.getByTestId('btn-battle-speed-2').click();
    await page.getByTestId('btn-order-attack').click();
    await page.getByTestId('btn-order-fire-arrows').click();
    await page.getByTestId('btn-order-charge').click();
    await shot('11_batalha_combate_1920x1080.png', 3500);
    const battlePerf = await measureFrameDeltas(page, 18);
    console.log('battle_perf_1920x1080:', JSON.stringify(battlePerf));

    // 13. Campo de Batalha Ultrawide (3440x1440) durante combate
    await page.setViewportSize({ width: 3440, height: 1440 });
    await shot('13_batalha_3440x1440.png', 1000);

    console.log(
      'summary:',
      JSON.stringify({
        outDir,
        baseURL,
        consoleErrors,
        pageErrors,
        failedUrls,
      }),
    );

    if (pageErrors.length > 0 || consoleErrors.length > 0 || failedUrls.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
