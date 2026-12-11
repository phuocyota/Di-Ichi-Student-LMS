import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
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

it('removes makeup and stickers from the active processor immediately while preserving background', async () => {
  let processor;
  const track = {
    setProcessor: vi.fn(async (next) => { processor = next; }),
    getProcessor: () => processor,
    stopProcessor: vi.fn(async () => { processor = null; }),
  };
  const update = vi.fn();
  const { rerender, unmount } = renderHook(
    ({ denied }) => useCameraEffects({
      preferences: { selection: { background: 'hills', sticker: 'stars', makeup: 70 }, update },
      track,
      faceAllowed: !denied,
      faceDenied: denied,
    }),
    { initialProps: { denied: false } },
  );
  await act(async () => {});
  expect(processor.selection).toMatchObject({ background: 'hills', sticker: 'stars', makeup: .7 });
  rerender({ denied: true });
  expect(processor.update).toHaveBeenLastCalledWith(expect.objectContaining({ background: 'hills', sticker: '', makeup: 0 }));
  expect(update).toHaveBeenCalledWith({ sticker: '', makeup: 0 });
  expect(track.setProcessor).toHaveBeenCalledOnce();
  expect(track.stopProcessor).not.toHaveBeenCalled();
  unmount();
  await act(async () => {});
  expect(track.stopProcessor).toHaveBeenCalledOnce();
});

it('uses the raw track after an asynchronous processor failure', async () => {
  let processor;
  const track = {
    setProcessor: vi.fn(async (next) => { processor = next; }),
    getProcessor: () => processor,
    stopProcessor: vi.fn(async () => { processor = null; }),
  };
  const { result } = renderHook(() => useCameraEffects({
    preferences: { selection: { background: 'blur-light', makeup: 0, sticker: '' } },
    track,
  }));
  await act(async () => {});
  await act(async () => processor.onStatus('Không tải được hiệu ứng.', true));
  expect(result.current.supported).toBe(false);
  expect(track.stopProcessor).toHaveBeenCalledOnce();
});
