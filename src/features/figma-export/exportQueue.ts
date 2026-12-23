let queueChain: Promise<void> = Promise.resolve();
let onFrameSettledCallback: (() => void) | null = null;
let settledCount = 0;

export function resetExportProgressTracker(cb?: () => void) {
  settledCount = 0;
  onFrameSettledCallback = cb ?? null;
}

export function getSettledFrameCount() {
  return settledCount;
}

export function incrementSettledFrameCount(): number {
  settledCount += 1;
  onFrameSettledCallback?.();
  return settledCount;
}

export function enqueueExportMount(task: () => Promise<void>): void {
  queueChain = queueChain.then(task).catch(() => {});
}
