import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { loadEffects } from './effectsPreferences.js';
import { useCameraEffects } from './useCameraEffects.js';

vi.mock('./capability.js', () => ({ cameraEffectsSupported: () => true, effectsEnabled: true }));
vi.mock('./effectsProcessor.js', () => ({
  effectsLoadError: 'Không tải được hiệu ứng.',
  EffectsProcessor: class {
    update = vi.fn();
    destroy = vi.fn();
    constructor(selection, onStatus) {
      this.selection = selection;
      this.onStatus = onStatus;
    }
  },
}));

afterEach(cleanup);

it.each([
  [{ makeup: 70, sticker: 'stars', background: 'hills' }, 'hills'],
  [{ makeup: 70, sticker: 'stars' }, 'none'],
])('loads only the background from legacy preferences %j', async (saved, background) => {
  const key = 'classroom-camera-effects:student';
  localStorage.setItem(key, JSON.stringify(saved));
  try {
    const selection = loadEffects('student');
    expect(selection).toEqual({ background });
    const track = { setProcessor: vi.fn(), getProcessor: vi.fn() };
    const { result } = renderHook(() => useCameraEffects({ preferences: { selection }, track, preview: true }));
    await act(async () => {});
    if (background === 'none') {
      expect(track.setProcessor).not.toHaveBeenCalled();
      expect(result.current.previewProcessor).toBeUndefined();
    } else {
      expect(track.setProcessor.mock.calls[0][0].selection.background).toBe(background);
      expect(result.current.previewProcessor.selection.background).toBe(background);
    }
  } finally {
    localStorage.removeItem(key);
  }
});

it('attaches lazily and keeps the same processor through none until the track changes', async () => {
  let processor;
  const track = {
    setProcessor: vi.fn(async (next) => { processor = next; }),
    getProcessor: () => processor,
    stopProcessor: vi.fn(async () => { processor = null; }),
  };
  const nextTrack = { ...track, setProcessor: vi.fn() };
  const { rerender } = renderHook(
    ({ background, track }) => useCameraEffects({
      preferences: { selection: { background } },
      track,
    }),
    { initialProps: { background: 'none', track } },
  );
  expect(track.setProcessor).not.toHaveBeenCalled();
  await act(async () => rerender({ background: 'garden', track }));
  const attached = processor;

  await act(async () => rerender({ background: 'none', track }));
  expect(attached.update).toHaveBeenLastCalledWith(expect.objectContaining({ background: 'none' }));
  await act(async () => rerender({ background: 'hills', track }));
  expect(attached.update).toHaveBeenLastCalledWith(expect.objectContaining({ background: 'hills' }));
  expect(processor).toBe(attached);
  expect(track.setProcessor).toHaveBeenCalledOnce();
  expect(track.stopProcessor).not.toHaveBeenCalled();

  await act(async () => rerender({ background: 'none', track: nextTrack }));
  expect(track.stopProcessor).toHaveBeenCalledOnce();
  expect(nextTrack.setProcessor).not.toHaveBeenCalled();
});

it('uses the raw track after an asynchronous processor failure', async () => {
  let processor;
  const track = {
    setProcessor: vi.fn(async (next) => { processor = next; }),
    getProcessor: () => processor,
    stopProcessor: vi.fn(async () => { processor = null; }),
  };
  const { result } = renderHook(() => useCameraEffects({
    preferences: { selection: { background: 'blur-light' } },
    track,
  }));
  await act(async () => {});
  await act(async () => processor.onStatus('Không tải được hiệu ứng.', true));
  expect(result.current.supported).toBe(false);
  expect(track.stopProcessor).toHaveBeenCalledOnce();
});
