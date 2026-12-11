import { EventEmitter } from 'node:events';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { remainingSeconds, useLiveState } from './useLiveState.js';

const now = '2026-12-11T09:00:00.000Z';
const state = (version) => ({ scheduleId: 'class', version, serverNow: now, settings: {}, activity: null, breakout: null });

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it('uses the server timestamp and monotonic elapsed time rather than the local clock', () => {
  const clock = { serverTime: Date.parse(now), receivedAt: 6000 };
  expect(remainingSeconds('2026-12-11T09:00:10.000Z', clock, 8150)).toBe(8);
  expect(remainingSeconds('2026-12-11T09:00:10.000Z', clock, 18000)).toBe(0);
  expect(remainingSeconds(null, clock)).toBeNull();
});

it('bootstraps join and reconnect, fetches a version-only update, and ignores stale events', async () => {
  vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] });
  const socket = new EventEmitter();
  const emit = vi.fn();
  socket.timeout = vi.fn(() => ({ emit }));
  const { result } = renderHook(useLiveState);
  let live;
  act(() => {
    live = result.current.bind(socket, 'class');
    live.joined({ liveState: state(1), features: { tools: true, breakout: false }, serverNow: now });
  });
  expect(result.current.snapshot.state.version).toBe(1);
  act(() => socket.emit('live-state:changed', { scheduleId: 'other', state: state(9) }));
  act(() => socket.emit('live-state:changed', { scheduleId: 'class', version: 3 }));
  expect(result.current.snapshot.synchronizing).toBe(true);
  await act(() => vi.advanceTimersByTimeAsync(300));
  expect(emit).toHaveBeenCalledExactlyOnceWith('live-state:get', { scheduleId: 'class' }, expect.any(Function));
  const get = emit.mock.calls[0][2];
  act(() => socket.emit('live-state:changed', { scheduleId: 'class', state: state(4) }));
  act(() => get(null, state(3)));
  expect(result.current.snapshot.state.version).toBe(4);
  expect(result.current.snapshot.synchronizing).toBe(false);
  act(() => live.unavailable());
  act(() => socket.emit('live-state:changed', { scheduleId: 'class', state: state(5) }));
  expect(result.current.snapshot.state.version).toBe(4);
  act(() => live.joined({ liveState: state(6), features: { tools: false, breakout: true }, serverNow: now }));
  expect(result.current.snapshot.features.tools).toBe(false);
  expect(result.current.snapshot.state.version).toBe(6);
  act(() => live.clear());
  expect(result.current.snapshot.state).toBeNull();
  act(() => live.dispose());
  expect(socket.listenerCount('live-state:changed')).toBe(0);
});

it('emits only breakout:help for students with breakout enabled and surfaces the server error', async () => {
  const socket = new EventEmitter();
  const emit = vi.fn();
  socket.timeout = () => ({ emit });
  const { result } = renderHook(useLiveState);
  let live;
  act(() => {
    live = result.current.bind(socket, 'class');
    live.joined({ features: { breakout: false } });
  });
  expect(await live.help()).toBeTruthy();
  expect(emit).not.toHaveBeenCalled();
  act(() => live.joined({ features: { breakout: true }, liveState: { ...state(1), breakout: { status: 'open' } } }));
  act(() => socket.emit('breakout:broadcast', { scheduleId: 'class', message: '<b>Đổi lượt</b>', from: 'Giáo viên', at: now }));
  expect(result.current.snapshot.broadcast.message).toBe('<b>Đổi lượt</b>');
  const resultPromise = live.help();
  expect(emit).toHaveBeenCalledExactlyOnceWith('breakout:help', { scheduleId: 'class' }, expect.any(Function));
  expect(await live.help()).toBe('Thao tác quá nhanh, vui lòng thử lại');
  expect(live.exception({ message: 'Tính năng chưa được bật' })).toBe(true);
  expect(await resultPromise).toBe('Tính năng chưa được bật');
  live.dispose();
});
