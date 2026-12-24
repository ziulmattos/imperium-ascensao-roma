export interface RngStep {
  value: number;
  nextState: number;
}

/** Gerador pseudoaleatório determinístico mulberry32 para simulação reproduzível. */
export function nextRandom(state: number): RngStep {
  let t = (state + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return {
    value,
    nextState: (state + 0x6d2b79f5) | 0,
  };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
