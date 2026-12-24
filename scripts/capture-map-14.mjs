import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve(process.cwd(), process.argv[2] || 'screenshots/map14');
const baseURL = process.argv[3] || 'http://localhost:5173';
fs.mkdirSync(outDir, { recursive: true });

const systemChrome = '/usr/bin/google-chrome';
const useSystemChrome = fs.existsSync(systemChrome);

async function measureFrameDeltas(page, frames = 16) {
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

async function dragMap(page, dx, dy) {
  const cx = 960;
  const cy = 540;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + dx, cy + dy, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(350);
}

async function zoomMap(page, deltaY, steps = 4) {
  await page.mouse.move(960, 540);
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, deltaY);
    await page.waitForTimeout(90);
  }
  await page.waitForTimeout(350);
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

    await page.goto(baseURL, { waitUntil: 'networkidle' });
    await page.getByTestId('btn-new-campaign').click();
    await page.getByTestId('btn-start-campaign').click();
    await page.getByTestId('top-command-bar').waitFor({ state: 'visible', timeout: 25000 });
    await page.waitForTimeout(1800);

    // 1. Full HD 1920x1080 com drawer aberto
    await page.screenshot({ path: path.join(outDir, '01_mapa14_drawer_1920x1080.png') });
    console.log('captured 01_mapa14_drawer_1920x1080.png');

    // 2. Full HD 1920x1080 mapa inteiro limpo (fechar drawer)
    await page.getByTestId('btn-close-territory-drawer').click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(outDir, '02_mapa14_inteiro_1920x1080.png') });
    console.log('captured 02_mapa14_inteiro_1920x1080.png');
    const perf = await measureFrameDeltas(page, 16);
    console.log('map14_perf_1920x1080:', JSON.stringify(perf));

    // 3. Zoom Mediterrâneo Ocidental
    await zoomMap(page, -180, 4);
    await dragMap(page, 380, -40);
    await page.mouse.move(10, 10);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(outDir, '03_mapa14_ocidental_zoom.png') });
    console.log('captured 03_mapa14_ocidental_zoom.png');

    // 4. Zoom Mediterrâneo Oriental
    await dragMap(page, -760, 120);
    await dragMap(page, -480, 80);
    await page.mouse.move(10, 10);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(outDir, '04_mapa14_oriental_zoom.png') });
    console.log('captured 04_mapa14_oriental_zoom.png');

    // 5. Diplomacia com todas as 5 potências rivais
    await page.getByTestId('btn-nav-diplomacy').click();
    await page.getByTestId('modal-diplomacy').waitFor({ state: 'visible' });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(outDir, '05_diplomacia_5_rivais.png') });
    console.log('captured 05_diplomacia_5_rivais.png');
    await page.getByTestId('btn-close-modal-diplomacy').click();

    // 6. Ultrawide 3440x1440 mapa inteiro
    await page.mouse.move(10, 10);
    await page.setViewportSize({ width: 3440, height: 1440 });
    await page.waitForTimeout(1100);
    await page.screenshot({ path: path.join(outDir, '06_mapa14_3440x1440.png') });
    console.log('captured 06_mapa14_3440x1440.png');

    console.log(
      'summary:',
      JSON.stringify({ outDir, consoleErrors, pageErrors, failedUrls }),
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
