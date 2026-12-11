import '@testing-library/jest-dom/vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Room } from 'livekit-client';
import { RoomContext } from '@livekit/components-react';
import ClassroomExperience from './ClassroomExperience.jsx';

globalThis.React = React;
const mock = vi.hoisted(() => ({
  room: { localParticipant: {} },
  engagement: undefined,
}));

vi.mock('@livekit/components-react', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useRoomContext: () => mock.room,
    useParticipants: () => [],
    useTracks: () => [],
    RoomAudioRenderer: () => null,
    StartAudio: () => null,
    // Exercise the real ControlBar and its internal Settings toggle.
    ControlBar: ({ controls }) => <actual.ControlBar variation="textOnly" saveUserChoices={false} controls={{
      ...controls, microphone: false, camera: false, screenShare: false,
    }} />,
  };
});
vi.mock('../../hooks/useClassroomSocket.js', () => ({
  useClassroomSocket: () => ({ socket: null, connected: false, engagement: mock.engagement }),
}));
vi.mock('./ClassroomStage.jsx', () => ({ ClassroomStage: () => null }));
vi.mock('./ClassroomPanels.jsx', () => ({ ClassroomPanels: () => null }));
vi.mock('./ConnectionBanner.jsx', () => ({ ConnectionBanner: () => null }));
vi.mock('./ClassroomBoard.jsx', () => ({ default: () => null }));
afterEach(() => { cleanup(); mock.engagement = undefined; mock.room = { localParticipant: {} }; vi.unstubAllGlobals(); });

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
    addListener: vi.fn(), removeListener: vi.fn(),
  }));
});

it('provides LiveKit layout context when a student opens the classroom settings', () => {
  const room = new Room();
  render(<RoomContext.Provider value={room}><ClassroomExperience joinData={{
    scheduleId: 'schedule-1',
    identity: 'student-1',
    role: 'student',
    className: 'Lớp tiếng Nhật',
    permissions: { canUseMic: true, canUseCamera: true, canShareScreen: true },
  }} onLeave={vi.fn()} onEnded={vi.fn()} onDeviceError={vi.fn()} /></RoomContext.Provider>);

  expect(screen.getByRole('heading', { name: 'Lớp tiếng Nhật' })).toBeInTheDocument();
  const settings = screen.getByRole('button', { name: /settings/i });
  expect(settings).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(settings);
  expect(settings).toHaveAttribute('aria-pressed', 'true');
});


it('requires socket join flags to render tools and breakout and hides the face panel on policy change', () => {
  const room = new Room();
  const joinData = {
    scheduleId: 'schedule-1', identity: 'user-student', hostIdentity: 'user-host',
    role: 'student', features: { tools: true, breakout: true },
    permissions: { canUseMic: true, canUseCamera: true, canShareScreen: true },
  };
  const preferences = { selection: { background: 'hills', makeup: 0, sticker: '' }, update: vi.fn() };
  const activity = { kind: 'dice', values: [1, 4], rollId: 'r1' };
  const breakout = {
    endsAt: null, rooms: [{ id: 'a', name: 'Nhóm A', userIds: ['student'] }], teacherRoomId: null, helpRequests: [],
  };
  mock.room = room;
  const experience = () => <RoomContext.Provider value={room}><ClassroomExperience
    joinData={joinData} effectsPreferences={preferences} onLeave={vi.fn()} onEnded={vi.fn()} onDeviceError={vi.fn()}
  /></RoomContext.Provider>;
  const { rerender } = render(experience());
  expect(screen.queryByText('Kết quả xúc xắc')).not.toBeInTheDocument();
  expect(screen.queryByText('Nhóm A')).not.toBeInTheDocument();

  mock.engagement = { received: true, features: { tools: false, breakout: false }, state: { activity, breakout } };
  rerender(experience());
  expect(screen.queryByText('Kết quả xúc xắc')).not.toBeInTheDocument();
  expect(screen.queryByText('Nhóm A')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Hiệu ứng' }));
  expect(screen.getByLabelText('Nhãn dán')).toBeInTheDocument();

  mock.engagement = {
    received: true, features: { tools: true, breakout: true },
    state: { activity, breakout, settings: { studentEffectsAllowed: false } },
  };
  rerender(experience());
  expect(screen.getByText('Kết quả xúc xắc')).toBeInTheDocument();
  expect(screen.getByText('Nhóm A')).toBeInTheDocument();
  expect(screen.queryByLabelText('Nhãn dán')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Hình nền')).toHaveValue('hills');
});
