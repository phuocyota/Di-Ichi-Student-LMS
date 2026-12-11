import React from 'react';
import { AudioTrack, useTracks } from '@livekit/components-react';
import { Track } from 'livekit-client';

export function BreakoutAudio({ canReceive }) {
  const tracks = useTracks([Track.Source.Microphone, Track.Source.ScreenShareAudio, Track.Source.Unknown], {
    updateOnlyOn: [],
    onlySubscribed: true,
  });
  return <div style={{ display: 'none' }}>
    {tracks.filter(({ participant, publication }) =>
      !participant.isLocal && publication.kind === Track.Kind.Audio && canReceive(participant.identity),
    ).map((trackRef) => <AudioTrack key={trackRef.publication.trackSid} trackRef={trackRef} />)}
  </div>;
}
