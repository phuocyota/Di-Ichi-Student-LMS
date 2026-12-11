import { useCallback, useLayoutEffect, useRef } from 'react';
import { RoomEvent } from 'livekit-client';

export function studentRoom(breakout, identity) {
  return breakout?.rooms.find((group) => group.userIds.some((id) => `user-${id}` === identity)) ?? null;
}

export function canReceiveBreakoutMedia(breakout, group, identity, hostIdentity, remoteIdentity) {
  if (!breakout || remoteIdentity === identity) return true;
  if (hostIdentity && remoteIdentity === hostIdentity)
    return breakout.teacherRoomId === (group?.id ?? null);
  return group?.userIds.some((id) => `user-${id}` === remoteIdentity) ?? false;
}

export function useBreakoutSubscriptions(room, breakout, identity, hostIdentity) {
  const group = studentRoom(breakout, identity);
  const canReceive = useCallback(
    (remoteIdentity) => canReceiveBreakoutMedia(breakout, group, identity, hostIdentity, remoteIdentity),
    [breakout, group, identity, hostIdentity],
  );

  const policy = useRef(canReceive);
  const synchronize = useRef(null);
  useLayoutEffect(() => {
    policy.current = canReceive;
    synchronize.current?.();
  }, [canReceive]);

  const open = Boolean(breakout);
  useLayoutEffect(() => {
    if (!open) return;
    const blocked = new Map();
    const sync = () => {
      const current = new Set();
      for (const participant of room.remoteParticipants.values()) {
        for (const publication of participant.trackPublications.values()) {
          current.add(publication);
          if (policy.current(participant.identity)) {
            if (blocked.get(publication)) publication.setSubscribed(true);
            blocked.delete(publication);
          } else {
            if (!blocked.has(publication)) blocked.set(publication, publication.isDesired);
            if (publication.isDesired) publication.setSubscribed(false);
          }
        }
      }
      for (const publication of blocked.keys()) {
        if (!current.has(publication)) blocked.delete(publication);
      }
    };
    const events = [RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected,
      RoomEvent.TrackPublished, RoomEvent.TrackUnpublished, RoomEvent.Reconnected];
    synchronize.current = sync;
    for (const event of events) room.on(event, sync);
    sync();
    return () => {
      synchronize.current = null;
      for (const event of events) room.off(event, sync);
      for (const [publication, wasDesired] of blocked) {
        if (wasDesired) publication.setSubscribed(true);
      }
    };
  }, [open, room]);
  return { group, canReceive };
}
