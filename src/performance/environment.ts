import Phaser from 'phaser';
import type {
  PerfDimensions,
  PerfEnvironmentInfo,
  PerfResolutionPresetId,
} from './types';

export const RESOLUTION_PRESETS: Record<PerfResolutionPresetId, PerfDimensions | null> = {
  native: null,
  '1920x1080': { width: 1920, height: 1080 },
  '2560x1440': { width: 2560, height: 1440 },
  '3440x1440': { width: 3440, height: 1440 },
};

const SOFTWARE_GL_REGEX =
  /swiftshader|llvmpipe|software|microsoft basic render|mesa offscreen|lavapipe/i;

function readGlobalString(getter: () => string, fallback: string | null): string | null {
  try {
    const val = getter();
    return typeof val === 'string' && val.length > 0 ? val : fallback;
  } catch {
    return fallback;
  }
}

function readGlobalBool(getter: () => boolean): boolean | null {
  try {
    const val = getter();
    return typeof val === 'boolean' ? val : null;
  } catch {
    return null;
  }
}

function parseBrowserLabel(ua: string): string {
  if (!ua) return 'Desconhecido';
  const edg = ua.match(/Edg\/([\d.]+)/);
  if (edg) return `Edge ${edg[1]}`;
  const opr = ua.match(/OPR\/([\d.]+)/);
  if (opr) return `Opera ${opr[1]}`;
  const chrome = ua.match(/Chrome\/([\d.]+)/);
  if (chrome) return `Chrome ${chrome[1]}`;
  const firefox = ua.match(/Firefox\/([\d.]+)/);
  if (firefox) return `Firefox ${firefox[1]}`;
  const safari = ua.match(/Version\/([\d.]+).*Safari/);
  if (safari) return `Safari ${safari[1]}`;
  return ua.slice(0, 48);
}

/**
 * Alterna a instancia unica do Phaser entre RESIZE (Nativa) e FIT com buffer exato
 * nos presets fixos (1920x1080, 2560x1440, 3440x1440), preservando proporcao.
 */
export function applyResolutionPreset(
  game: Phaser.Game | null,
  preset: PerfResolutionPresetId,
): void {
  if (!game || !game.scale || !game.canvas) return;
  const target = RESOLUTION_PRESETS[preset];

  if (target) {
    game.scale.scaleMode = Phaser.Scale.FIT;
    game.scale.autoCenter = Phaser.Scale.CENTER_BOTH;
    game.scale.displaySize.setAspectMode(Phaser.Scale.FIT);
    game.scale.getParentBounds();
    game.scale.displaySize.setParent(game.scale.parentSize);
    game.scale.setGameSize(target.width, target.height);
    return;
  }

  game.scale.scaleMode = Phaser.Scale.RESIZE;
  game.scale.autoCenter = Phaser.Scale.NO_CENTER;
  game.scale.displaySize.setAspectMode(Phaser.Scale.NONE);
  game.canvas.style.marginLeft = '';
  game.canvas.style.marginTop = '';
  game.canvas.style.width = '';
  game.canvas.style.height = '';
  game.scale.getParentBounds();
  game.scale.refresh();
}

export function readJsHeapMb(): { usedMb: number; totalMb: number; limitMb: number | null } | null {
  if (typeof performance === 'undefined') return null;
  const perf = performance as Performance & {
    memory?: {
      usedJSHeapSize?: number;
      totalJSHeapSize?: number;
      jsHeapSizeLimit?: number;
    };
  };
  const mem = perf.memory;
  if (!mem || typeof mem.usedJSHeapSize !== 'number') return null;
  const toMb = (b: number) => b / (1024 * 1024);
  return {
    usedMb: toMb(mem.usedJSHeapSize),
    totalMb: typeof mem.totalJSHeapSize === 'number' ? toMb(mem.totalJSHeapSize) : toMb(mem.usedJSHeapSize),
    limitMb: typeof mem.jsHeapSizeLimit === 'number' ? toMb(mem.jsHeapSizeLimit) : null,
  };
}

export function readEffectiveBufferDimensions(game: Phaser.Game | null): PerfDimensions {
  if (!game || !game.canvas) {
    return { width: 0, height: 0 };
  }
  const renderer = game.renderer as (Phaser.Renderer.WebGL.WebGLRenderer & { gl?: WebGLRenderingContext | null }) | null;
  const gl = renderer?.gl;
  if (gl && typeof gl.drawingBufferWidth === 'number' && typeof gl.drawingBufferHeight === 'number') {
    return { width: gl.drawingBufferWidth, height: gl.drawingBufferHeight };
  }
  return { width: game.canvas.width, height: game.canvas.height };
}

export function inspectEnvironment(
  game: Phaser.Game | null,
  preset: PerfResolutionPresetId,
): PerfEnvironmentInfo {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const dpr = typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) ? window.devicePixelRatio : 1;
  const viewportCss: PerfDimensions =
    typeof window !== 'undefined'
      ? { width: Math.round(window.innerWidth), height: Math.round(window.innerHeight) }
      : { width: 0, height: 0 };
  const requestedResolution = RESOLUTION_PRESETS[preset];

  let rendererType: PerfEnvironmentInfo['rendererType'] = 'Desconhecido';
  let webglVendor: string | null = null;
  let webglRenderer: string | null = null;
  let softwareRenderingDetected: boolean | null = null;
  let canvasDisplayCss: PerfDimensions = { width: 0, height: 0 };

  if (game && game.canvas) {
    const rect = game.canvas.getBoundingClientRect();
    canvasDisplayCss = {
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    };

    if (game.renderer?.type === Phaser.WEBGL) {
      rendererType = 'WebGL';
      const gl = (game.renderer as Phaser.Renderer.WebGL.WebGLRenderer).gl;
      if (gl) {
        try {
          const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
          if (debugExt) {
            webglVendor = String(gl.getParameter(debugExt.UNMASKED_VENDOR_WEBGL) ?? '') || null;
            webglRenderer = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) ?? '') || null;
          } else {
            webglVendor = String(gl.getParameter(gl.VENDOR) ?? '') || null;
            webglRenderer = String(gl.getParameter(gl.RENDERER) ?? '') || null;
          }
        } catch {
          webglVendor = null;
          webglRenderer = null;
        }
      }
      if (webglRenderer) {
        softwareRenderingDetected = SOFTWARE_GL_REGEX.test(webglRenderer);
      }
    } else if (game.renderer?.type === Phaser.CANVAS) {
      rendererType = 'Canvas';
      softwareRenderingDetected = true;
    }
  }

  const effectiveDrawingBuffer = readEffectiveBufferDimensions(game);
  let resolutionMismatch = false;
  let resolutionMismatchNote: string | null = null;

  if (requestedResolution) {
    if (
      effectiveDrawingBuffer.width !== requestedResolution.width ||
      effectiveDrawingBuffer.height !== requestedResolution.height
    ) {
      resolutionMismatch = true;
      resolutionMismatchNote = `Resolução solicitada ${requestedResolution.width}×${requestedResolution.height}, mas buffer efetivo está em ${effectiveDrawingBuffer.width}×${effectiveDrawingBuffer.height}. Registro bruto preservado para diagnóstico e excluído de vereditos para ${requestedResolution.width}×${requestedResolution.height}.`;
    } else if (
      canvasDisplayCss.width > 0 &&
      (canvasDisplayCss.width < effectiveDrawingBuffer.width ||
        canvasDisplayCss.height < effectiveDrawingBuffer.height)
    ) {
      resolutionMismatchNote = `Buffer real renderizado em ${effectiveDrawingBuffer.width}×${effectiveDrawingBuffer.height} e exibido reduzido proporcionalmente em ${canvasDisplayCss.width}×${canvasDisplayCss.height} (não é ampliação CSS).`;
    }
  } else if (Math.abs(dpr - 1) > 0.01 && viewportCss.width > 0) {
    resolutionMismatchNote = `DPR ${dpr.toFixed(2)}: Phaser.Scale.RESIZE renderiza em pixels CSS (${effectiveDrawingBuffer.width}×${effectiveDrawingBuffer.height}), abaixo dos pixels físicos (${Math.round(viewportCss.width * dpr)}×${Math.round(viewportCss.height * dpr)}).`;
  }

  const navWithMem = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
  const hw =
    typeof navigator !== 'undefined' && typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : null;
  const memGb = typeof navWithMem?.deviceMemory === 'number' ? navWithMem.deviceMemory : null;
  const isHeadless =
    /HeadlessChrome/i.test(ua) ||
    (typeof navigator !== 'undefined' && Boolean((navigator as Navigator & { webdriver?: boolean }).webdriver));

  return {
    timestampIso: new Date().toISOString(),
    gitRevision: readGlobalString(() => __IMPERIUM_GIT_REVISION__, null),
    gitDirty: readGlobalBool(() => __IMPERIUM_GIT_DIRTY__),
    appVersion: readGlobalString(() => __IMPERIUM_APP_VERSION__, '0.10.0') ?? '0.10.0',
    labVersion: readGlobalString(() => __IMPERIUM_LAB_VERSION__, '0.9.6') ?? '0.9.6',
    buildMode: readGlobalString(() => __IMPERIUM_BUILD_MODE__, 'test') ?? 'test',
    userAgent: ua,
    browserLabel: parseBrowserLabel(ua),
    hardwareConcurrency: hw,
    deviceMemoryGb: memGb,
    rendererType,
    webglVendor,
    webglRenderer,
    softwareRenderingDetected,
    isHeadless,
    viewportCss,
    dpr,
    requestedResolution,
    effectiveDrawingBuffer,
    canvasDisplayCss,
    resolutionMismatch,
    resolutionMismatchNote,
    engineDeltaNote:
      'Motor atual utiliza passo variável dt = Math.min(delta / 1000, 0,12). Quedas bruscas podem alterar a evolução temporal de combates com IA entre repetições.',
  };
}
