import { EventEmitter } from 'node:events';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { RoomEvent } from 'livekit-client';
import { useBreakoutSubscriptions } from './useBreakoutSubscriptions.js';

afterEach(cleanup);

function publication(isDesired = true) {
  return { isDesired, setSubscribed: vi.fn(function (next) { this.isDesired = next; }) };
}

it('filters group media, handles visits and new tracks, and restores subscriptions on close', () => {
  const room = new EventEmitter();
  const peer = publication();
  const other = publication();
  const alreadyOff = publication(false);
  const teacher = publication();
  const remote = (identity, tracks) => ({ identity, trackPublications: new Map(tracks.map((track, index) => [index, track])) });
  room.remoteParticipants = new Map([
    ['peer', remote('user-peer', [peer])],
    ['other', remote('user-other', [other, alreadyOff])],
    ['host', remote('user-host', [teacher])],
  ]);
  const breakout = {
    rooms: [{ id: 'a', userIds: ['student', 'peer'] }, { id: 'b', userIds: ['other'] }],
    teacherRoomId: 'b',
  };
  const { result, rerender } = renderHook(
    ({ state, identity }) => useBreakoutSubscriptions(room, state, identity, 'user-host'),
    { initialProps: { state: breakout, identity: 'user-student' } },
  );

  expect(result.current.group.id).toBe('a');
  expect(result.current.canReceive('user-peer')).toBe(true);
  expect(result.current.canReceive('user-host')).toBe(false);
  expect(teacher.setSubscribed).toHaveBeenCalledExactlyOnceWith(false);
  expect(other.setSubscribed).toHaveBeenCalledExactlyOnceWith(false);
  expect(peer.setSubscribed).not.toHaveBeenCalled();

  rerender({ state: { ...breakout, teacherRoomId: 'a' }, identity: 'user-student' });
  expect(teacher.setSubscribed).toHaveBeenLastCalledWith(true);
  expect(other.setSubscribed).toHaveBeenCalledTimes(1);

  const newAudioTrack = publication();
  room.remoteParticipants.get('other').trackPublications.set('screen-audio', newAudioTrack);
  act(() => room.emit(RoomEvent.TrackPublished));
  expect(newAudioTrack.setSubscribed).toHaveBeenCalledExactlyOnceWith(false);

  rerender({ state: { ...breakout, teacherRoomId: null }, identity: 'user-late' });
  expect(result.current.group).toBeNull();
  expect(result.current.canReceive('user-host')).toBe(true);
  expect(result.current.canReceive('user-peer')).toBe(false);
  expect(result.current.canReceive('user-late')).toBe(true);

  rerender({ state: null, identity: 'user-late' });
  expect(peer.setSubscribed).toHaveBeenLastCalledWith(true);
  expect(other.setSubscribed).toHaveBeenLastCalledWith(true);
  expect(newAudioTrack.setSubscribed).toHaveBeenLastCalledWith(true);
  expect(alreadyOff.setSubscribed).not.toHaveBeenCalled();
  expect(room.listenerCount(RoomEvent.TrackPublished)).toBe(0);
});
