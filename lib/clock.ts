export function nowMs(): number {
  return performance.now();
}

export function elapsedMs(started: number): number {
  return Math.max(0, Math.round(nowMs() - started));
}

export function isoNow(): string {
  return new Date().toISOString();
}
