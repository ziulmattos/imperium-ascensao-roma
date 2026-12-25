import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SHOTS_DIR = path.resolve(process.cwd(), 'screenshots');

test.describe('IMPERIUM — A Ascensão de Roma (E2E MVP)', () => {
  test.beforeAll(() => {
    fs.mkdirSync(SHOTS_DIR, { recursive: true });
  });

  test('fluxo completo de campanha, administração, diplomacia, batalha em tempo real, IndexedDB e responsividade', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const failedUrls: string[] = [];
    const pageErrors: string[] = [];

    page.on('response', (res) => {
      if (res.status() >= 400) {
        failedUrls.push(`${res.status()} ${res.url()}`);
      }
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

    // 1. Menu Principal
    await page.goto('/');
    await expect(page.getByTestId('main-menu-screen')).toBeVisible();
    await expect(page.getByText('IMPERIUM')).toBeVisible();
    await expect(page.getByText('A Ascensão de Roma')).toBeVisible();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(SHOTS_DIR, '01_menu_principal.png') });

    // 2. Nova Campanha e seleção de dificuldade
    await page.getByTestId('btn-new-campaign').click();
    await expect(page.getByTestId('new-campaign-screen')).toBeVisible();
    await page.getByTestId('input-commander-name').fill('Publio Cornélio');
    await page.getByTestId('btn-difficulty-recruta').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOTS_DIR, '02_nova_campanha.png') });

    await page.getByTestId('btn-start-campaign').click();
    await expect(page.getByTestId('top-command-bar')).toBeVisible();
    await expect(page.getByTestId('phaser-canvas-container')).toBeVisible();

    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box?.width).toBeGreaterThan(1000);
    expect(box?.height).toBeGreaterThan(600);

    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SHOTS_DIR, '03_mapa_estrategico.png') });

    // 3. Administração Provincial: tributo, obra e recrutamento
    await expect(page.getByTestId('territory-drawer')).toBeVisible();
    await page.getByTestId('btn-tax-alta').click();
    await page.getByTestId('tab-territory-buildings').click();
    await page.getByTestId('btn-build-mercados').click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SHOTS_DIR, '04_administracao_provincial.png') });

    await page.getByTestId('tab-territory-recruit').click();
    await page.getByTestId('btn-recruit-infantaria_leve').click();
    await page.waitForTimeout(200);

    // Checar que passar o mouse na TopBar não mantém tooltip preso
    await page.mouse.move(960, 400);
    await page.waitForTimeout(150);
    await page.mouse.move(960, 24);
    await page.waitForTimeout(150);
    await expect(page.getByTestId('map-tooltip')).toHaveCount(0);

    // 4. Finanças e Diplomacia
    await page.getByTestId('btn-nav-finance').click();
    await expect(page.getByTestId('modal-finance')).toBeVisible();
    await expect(page.getByTestId('modal-finance')).not.toContainText('-0 den.');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(SHOTS_DIR, '06_financas.png') });
    await page.getByTestId('btn-close-modal-finance').click();

    await page.getByTestId('btn-nav-diplomacy').click();
    await expect(page.getByTestId('modal-diplomacy')).toBeVisible();
    for (const rId of ['carthage', 'gaul', 'macedon', 'egypt', 'seleucid']) {
      await expect(page.getByTestId(`diplomacy-card-${rId}`)).toBeVisible();
    }
    await expect(page.getByTestId('btn-diplo-egypt-tradeAgreement')).toBeDisabled();
    await page.getByTestId('btn-diplo-gaul-sendGift').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOTS_DIR, '05_diplomacia.png') });
    await page.getByTestId('btn-close-modal-diplomacy').click();

    // 5. Senado e Militar
    await page.getByTestId('btn-nav-politics').click();
    await expect(page.getByTestId('modal-politics')).toBeVisible();
    await page.getByTestId('btn-close-modal-politics').click();

    await page.getByTestId('btn-nav-military').click();
    await expect(page.getByTestId('modal-military')).toBeVisible();
    await page.getByTestId('btn-close-modal-military').click();

    // 6. Encerrar Turno e Relatório Sazonal
    await page.getByTestId('btn-end-turn').click();
    const eventVisible = await page.getByTestId('modal-event').isVisible().catch(() => false);
    if (eventVisible) {
      await page.locator('[data-testid^="btn-event-choice-"]').first().click();
    }
    await expect(page.getByTestId('modal-turn-report')).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOTS_DIR, '10_relatorio_turno.png') });
    await page.getByTestId('btn-close-turn-report-cta').click();

    // 7. Salvar manualmente no IndexedDB e testar recarregamento
    await page.getByTestId('btn-nav-save').click();
    await expect(page.getByTestId('modal-save-load')).toBeVisible();
    await page.getByTestId('input-save-name').fill('Campanha Teste E2E');
    await page.getByTestId('btn-save-new').click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(SHOTS_DIR, '11_salvar_carregar.png') });
    await page.getByTestId('btn-close-modal-save-load').click();

    // 8. Batalha Tática em Tempo Real (Legião I ataca Gália com confirmação de guerra)
    await expect(page.getByTestId('army-panel')).toBeVisible();
    await page.getByTestId('btn-move-to-galia').click();
    await expect(page.getByTestId('modal-war-confirm')).toBeVisible();
    await page.getByTestId('btn-confirm-war').click();
    await expect(page.getByTestId('battle-top-bar')).toBeVisible();
    await page.getByTestId('btn-order-select-all').click();
    await page.getByTestId('btn-formation-testudo').click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOTS_DIR, '07_batalha_pre_combate.png') });

    await page.getByTestId('btn-start-battle').click();
    await page.getByTestId('btn-order-select-all').click();
    await page.getByTestId('btn-formation-linha').click();
    await page.getByTestId('btn-battle-speed-3').click();
    await page.getByTestId('btn-order-attack').click();
    await page.getByTestId('btn-order-fire-arrows').click();
    await page.getByTestId('btn-order-charge').click();
    await page.waitForTimeout(2600);
    await page.screenshot({ path: path.join(SHOTS_DIR, '08_batalha_combate.png') });

    // Aguardar ou pausar/retomar e concluir batalha
    await page.getByTestId('btn-battle-pause').click();
    await page.getByTestId('btn-battle-pause').click();
    await expect(page.getByTestId('modal-battle-report')).toBeVisible({ timeout: 75_000 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOTS_DIR, '09_relatorio_batalha.png') });
    await page.getByTestId('btn-return-to-map').click();
    await expect(page.getByTestId('top-command-bar')).toBeVisible();

    // 9. Recarregar página e verificar persistência real do IndexedDB
    await page.reload();
    await expect(page.getByTestId('btn-continue-campaign')).toBeVisible();
    await page.getByTestId('btn-load-campaign').click();
    await expect(page.getByText('Campanha Teste E2E')).toBeVisible();
    await page.getByTestId('modal-save-load').locator('[data-testid^="btn-load-"]').first().click();
    await expect(page.getByTestId('top-command-bar')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('top-command-bar')).toContainText('Turno 2');

    // 10. Checar layout de notebook 1280x712 (sem corte no topo nem em EXTORSIVA)
    await page.setViewportSize({ width: 1280, height: 712 });
    await page.waitForTimeout(350);
    const victoryBox = await page.getByTestId('hud-victory-progress').boundingBox();
    expect(victoryBox).not.toBeNull();
    expect((victoryBox!.x + victoryBox!.width)).toBeLessThanOrEqual(1280);
    await expect(page.getByTestId('btn-tax-extorsiva')).toBeVisible();
    const extorsivaOverflow = await page.getByTestId('btn-tax-extorsiva').evaluate(
      (el) => el.scrollWidth > el.clientWidth + 1,
    );
    expect(extorsivaOverflow).toBe(false);
    const topBarOverflow = await page.getByTestId('top-command-bar').evaluate(
      (el) => el.scrollWidth > el.clientWidth + 1,
    );
    expect(topBarOverflow).toBe(false);
    await page.screenshot({ path: path.join(SHOTS_DIR, '12_notebook_1280x712.png') });

    // 11. Checar responsividade nas resoluções solicitadas (sem overflow horizontal)
    for (const vp of [
      { width: 1280, height: 712 },
      { width: 1920, height: 1080 },
      { width: 2560, height: 1440 },
      { width: 3440, height: 1440 },
      { width: 3840, height: 2160 },
    ]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(250);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasOverflow).toBe(false);
      if (vp.width === 3440 && vp.height === 1440) {
        await page.screenshot({ path: path.join(SHOTS_DIR, '13_ultrawide_3440x1440.png') });
      }
    }

    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toHaveLength(0);
    expect(
      consoleErrors,
      `Console errors: ${consoleErrors.join('\n')}\nFailed URLs: ${failedUrls.join('\n')}`,
    ).toHaveLength(0);
  });

  test('módulo avulso de Batalhas Históricas: filtros, responsividade, combate, relatório e replay', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const failedUrls: string[] = [];
    const pageErrors: string[] = [];

    page.on('response', (res) => {
      if (res.status() >= 400) {
        failedUrls.push(`${res.status()} ${res.url()}`);
      }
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

    await page.goto('/');
    await expect(page.getByTestId('btn-historical-battles')).toBeVisible();
    await page.getByTestId('btn-historical-battles').click();
    await expect(page.getByTestId('historical-battles-screen')).toBeVisible();
    await expect(page.getByTestId('historical-progress-badge')).toContainText('0 / 8');

    // Filtros por potência e seleção de Zama / Nilo
    await page.getByTestId('btn-filter-faction-carthage').click();
    await expect(page.getByTestId('historical-battle-card-zama_202')).toBeVisible();
    await page.getByTestId('historical-battle-card-zama_202').click();
    await expect(page.getByText('Públio Cornélio Cipião Africano')).toBeVisible();

    await page.getByTestId('btn-filter-faction-all').click();
    await page.getByTestId('historical-battle-card-nilo_47').click();
    await expect(page.getByTestId('btn-launch-historical-battle')).toBeVisible();

    // Checagem responsiva sem overflow horizontal (1280x712, 1920x1080, 3440x1440)
    for (const vp of [
      { width: 1280, height: 712 },
      { width: 1920, height: 1080 },
      { width: 3440, height: 1440 },
    ]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(200);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(hasOverflow).toBe(false);
      await expect(page.getByTestId('btn-launch-historical-battle')).toBeVisible();
    }

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.getByTestId('btn-hist-diff-recruta').click();
    await page.getByTestId('btn-launch-historical-battle').click();
    await expect(page.getByTestId('battle-top-bar')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('battle-top-bar')).toContainText('Batalha do Nilo');
    await expect(page.getByTestId('btn-exit-historical-battle')).toBeVisible();
    await expect(page.getByTestId('battle-war-plan-panel')).toBeVisible();

    // Plano estratégico pré-batalha: doutrina, ordem por arma e agendamento sem iniciar combate
    await page.getByTestId('btn-doctrine-martelo_bigorna').click();
    await page.getByTestId('btn-select-arm-cavalry').click();
    await page.getByTestId('btn-arm-strategy-cavalry-flanquear_norte').click();
    await page.getByTestId('btn-order-attack').click();
    await expect(page.getByTestId('btn-start-battle')).toBeVisible();

    await page.getByTestId('btn-start-battle').click();
    await expect(page.getByTestId('btn-ability-tocar_cornu')).toBeVisible();

    // Retirada total abre relatório histórico com Desfecho Histórico e Jogar Novamente
    await page.getByTestId('btn-order-select-all').click();
    await page.getByTestId('btn-order-retreat').click();
    await expect(page.getByTestId('modal-battle-report')).toBeVisible();
    await expect(page.getByText('Desfecho Histórico')).toBeVisible();

    // Replay reinicia BattleScene limpo
    await page.getByTestId('btn-replay-historical').click();
    await expect(page.getByTestId('modal-battle-report')).toHaveCount(0);
    await expect(page.getByTestId('btn-start-battle')).toBeVisible();

    // Sair de volta ao catálogo e menu principal
    await page.getByTestId('btn-exit-historical-battle').click();
    await expect(page.getByTestId('historical-battles-screen')).toBeVisible();
    await page.getByTestId('btn-back-to-menu').click();
    await expect(page.getByTestId('main-menu-screen')).toBeVisible();

    expect(pageErrors, `Page errors: ${pageErrors.join('\n')}`).toHaveLength(0);
    expect(
      consoleErrors,
      `Console errors: ${consoleErrors.join('\n')}\nFailed URLs: ${failedUrls.join('\n')}`,
    ).toHaveLength(0);
  });
});
