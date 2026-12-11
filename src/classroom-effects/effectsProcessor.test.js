import { expect, it, vi } from 'vitest';
import { createPerformanceMonitor, effectiveEffects } from './effectsProcessor.js';

it('degrades makeup, then stickers, then blur after consecutive slow frames', () => {
  const selection = { background: 'garden', makeup: 0.5, sticker: 'cat' };
  let level = 0;
  const monitor = createPerformanceMonitor((next) => { level = next; });
  const slowFrames = (start, end) => {
    for (let at = start; at < end; at += 60) monitor(at, 60, level, effectiveEffects(selection, level));
  };
  slowFrames(0, 1500);
  monitor(1500, 20, level, selection);
  slowFrames(1560, 4500);
  expect(level).toBe(0);
  slowFrames(4500, 4560);
  expect(effectiveEffects(selection, level)).toEqual({ background: 'garden', makeup: 0, sticker: 'cat' });
  slowFrames(4560, 7560);
  expect(effectiveEffects(selection, level)).toEqual({ background: 'blur-light', makeup: 0, sticker: '' });
  slowFrames(7560, 10560);
  expect(effectiveEffects(selection, level)).toEqual({ background: 'none', makeup: 0, sticker: '' });
});

it('keeps raw video active without auto-degrading an empty selection', () => {
  const degrade = vi.fn();
  const monitor = createPerformanceMonitor(degrade);
  const selection = { background: 'none', makeup: 0, sticker: '' };
  for (let at = 0; at < 6000; at += 60) monitor(at, 60, 0, selection);
  expect(degrade).not.toHaveBeenCalled();
});
