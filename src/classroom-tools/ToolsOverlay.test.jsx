import React from 'react';
import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ToolsOverlay } from './ToolsOverlay.jsx';
import { BreakoutBanner } from './BreakoutBanner.jsx';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('counts down from the server clock and plays one sound at zero', () => {
  vi.useFakeTimers({ toFake: ['performance', 'setInterval', 'clearInterval'] });
  const start = vi.fn();
  const resume = vi.fn(async () => {});
  const gain = { connect: vi.fn(), gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() } };
  vi.stubGlobal('AudioContext', class {
    state = 'running';
    resume = resume;
    close = async () => {};
    createGain = () => gain;
    createOscillator = () => ({ frequency: {}, connect: () => gain, start, stop: vi.fn() });
  });
  const end = '2026-12-11T09:00:05.000Z';
  render(<ToolsOverlay activity={{ kind: 'timer', status: 'running', endsAt: end, remainingSec: 30 }}
    clock={{ serverTime: Date.parse(end) - 3000, receivedAt: performance.now() }} />);
  act(() => window.dispatchEvent(new Event('pointerdown')));
  expect(resume).toHaveBeenCalled();
  expect(screen.getByRole('timer')).toHaveTextContent('00:03');
  act(() => vi.advanceTimersByTime(3000));
  expect(screen.getByRole('timer')).toHaveTextContent('00:00');
  expect(screen.getByText('Hết giờ')).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(1000));
  expect(start).toHaveBeenCalledOnce();
});

it('renders only the server dice and wheel results', () => {
  const { rerender } = render(<ToolsOverlay activity={{ kind: 'dice', values: [2, 6, 1], rollId: 'roll' }} />);
  expect([...screen.getByRole('status').children].map((node) => node.textContent)).toEqual(['2', '6', '1']);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  rerender(<ToolsOverlay activity={{ kind: 'wheel', pickedName: 'An', spinId: 'spin' }} />);
  expect(screen.getByRole('status')).toHaveTextContent('An');
});

it('shows broadcast as plain text and gives only assigned students a help button', async () => {
  const onHelp = vi.fn(async () => 'Tính năng chưa được bật');
  const props = { connected: true, breakout: { endsAt: null }, broadcast: { message: '<em>Chào nhóm</em>' }, onHelp };
  const { rerender } = render(<BreakoutBanner {...props} group={null} />);
  expect(screen.getByText('Phòng chính')).toBeInTheDocument();
  expect(screen.getByText('<em>Chào nhóm</em>')).toBeInTheDocument();
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  rerender(<BreakoutBanner {...props} group={{ name: 'Nhóm xanh' }} />);
  await act(async () => screen.getByRole('button', { name: 'Gọi giáo viên' }).click());
  expect(screen.getByText('Tính năng chưa được bật')).toBeInTheDocument();
  expect(onHelp).toHaveBeenCalledOnce();
});
