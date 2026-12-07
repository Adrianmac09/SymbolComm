export const MASTERY_WINDOW = 5;
export const MASTERY_RATE = 0.8;

export type TrialRecord = {
  stage: number;
  correct: boolean;
  ms: number;
  at: string;
  prompt: string;
};

export function trialsForStage(trials: TrialRecord[], stage: number): TrialRecord[] {
  return trials.filter((trial) => trial.stage === stage);
}

export function everMastered(trials: TrialRecord[]): boolean {
  if (trials.length < MASTERY_WINDOW) return false;
  for (let index = MASTERY_WINDOW - 1; index < trials.length; index += 1) {
    const window = trials.slice(index - (MASTERY_WINDOW - 1), index + 1);
    const correct = window.filter((trial) => trial.correct).length;
    if (correct / MASTERY_WINDOW >= MASTERY_RATE) return true;
  }
  return false;
}

export function stageUnlocked(trials: TrialRecord[], stage: number): boolean {
  if (stage <= 1) return true;
  return everMastered(trialsForStage(trials, stage - 1));
}

export function recentScore(trials: TrialRecord[]): { correct: number; total: number } {
  const recent = trials.slice(-MASTERY_WINDOW);
  return {
    correct: recent.filter((trial) => trial.correct).length,
    total: recent.length,
  };
}

export function averageMs(trials: TrialRecord[]): number | null {
  if (trials.length === 0) return null;
  const total = trials.reduce((sum, trial) => sum + trial.ms, 0);
  return Math.round(total / trials.length);
}
