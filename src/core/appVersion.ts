export const APP_VERSION_FALLBACK = '0.11.0';
export const PERF_LAB_TASK_VERSION = '0.9.6';

export function getAppVersion(): string {
  try {
    const val = __IMPERIUM_APP_VERSION__;
    return typeof val === 'string' && val.length > 0 ? val : APP_VERSION_FALLBACK;
  } catch {
    return APP_VERSION_FALLBACK;
  }
}

export function getLabVersion(): string {
  try {
    const val = __IMPERIUM_LAB_VERSION__;
    return typeof val === 'string' && val.length > 0 ? val : PERF_LAB_TASK_VERSION;
  } catch {
    return PERF_LAB_TASK_VERSION;
  }
}
