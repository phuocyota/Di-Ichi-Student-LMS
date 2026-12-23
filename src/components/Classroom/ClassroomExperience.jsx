import { ClassroomWhiteboard } from './ClassroomWhiteboard.jsx';
import { ClassroomLesson } from './ClassroomLesson.jsx';
import './classroom.css';
import { BookOpen, PenLine, Radio, MessageSquare, Sparkles } from 'lucide-react';
import { ClassroomStage } from './ClassroomStage.jsx';
import { ClassroomPanels } from './ClassroomPanels.jsx';
import { ConnectionBanner } from './ConnectionBanner.jsx';
import { useCallback, useEffect, useState } from 'react';
import {
  ControlBar,
  LayoutContextProvider,
  RoomAudioRenderer,
  StartAudio,
  useRoomContext,
  useParticipants,
  useTracks,
} from '@livekit/components-react';
import { Hand } from 'lucide-react';
import { Track } from 'livekit-client';
import { useClassroomSocket } from '../../hooks/useClassroomSocket.js';
import ClassroomBoard from './ClassroomBoard.jsx';
import { effectsEnabled } from '../../classroom-effects/capability.js';
import { EffectsPanel } from '../../classroom-effects/EffectsPanel.jsx';
import { useCameraEffects } from '../../classroom-effects/useCameraEffects.js';
import { ToolsOverlay } from '../../classroom-tools/ToolsOverlay.jsx';
import { BreakoutAudio } from '../../classroom-tools/BreakoutAudio.jsx';
import { BreakoutBanner } from '../../classroom-tools/BreakoutBanner.jsx';
import { useBreakoutSubscriptions } from '../../classroom-tools/useBreakoutSubscriptions.js';

function ClassroomExperience({ joinData, onLeave, onEnded, onDeviceError, effectsPreferences }) {
  const [showLesson, setShowLesson] = useState(false);
  const [sidePanel, setSidePanel] = useState(null);
  const closePanel = useCallback(() => setSidePanel(null), []);
  const [boardOpen, setBoardOpen] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const closeBoard = useCallback(() => setBoardOpen(false), []);
  const room = useRoomContext();
  const [permissions, setPermissions] = useState(joinData.permissions);
  const [handRaised, setHandRaised] = useState(false);
  const openLesson = useCallback(() => setShowLesson(true), []);
  const onPresentationChange = useCallback((active) => {
    setPresenting(active);
    if (!active) setShowLesson(false);
  }, []);
  const onPermissionChanged = useCallback((next) => setPermissions(next), []);
  const { socket, connected, engagement, requestBreakoutHelp } = useClassroomSocket({
    scheduleId: joinData.scheduleId,
    identity: joinData.identity,
    onPermissionChanged,
    onEnded,
  });
  const participants = useParticipants();
  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  );

  const { features, state, clock, broadcast, received, synchronizing } = engagement ?? {};
  const breakout = features?.breakout === true ? state?.breakout : null;
  const { group, canReceive } = useBreakoutSubscriptions(room, breakout, joinData.identity, joinData.hostIdentity);
  // Chỉ hiển thị media từ xa sau khi biết chính sách chia nhóm hiện hành.
  const waitingForMediaPolicy = received === false || (features?.breakout === true && synchronizing);
  const canShowMedia = (identity) => waitingForMediaPolicy ? identity === joinData.identity : canReceive(identity);
  const visibleTracks = waitingForMediaPolicy || breakout ? tracks.filter(({ participant }) => canShowMedia(participant.identity)) : tracks;
  const visibleParticipants = waitingForMediaPolicy || breakout ? participants.filter(({ identity }) => canShowMedia(identity)) : participants;
  const helpSent = group && breakout.helpRequests.some(({ roomId, userId }) =>
    roomId === group.id && `user-${userId}` === joinData.identity,
  );
  const faceDenied = state?.settings?.studentEffectsAllowed === false;
  const faceAllowed = Boolean(received && !synchronizing && !faceDenied);
  const [showEffects, setShowEffects] = useState(false);
  const camera = room.localParticipant.getTrackPublication?.(Track.Source.Camera);
  const effects = useCameraEffects({ preferences: effectsPreferences, track: camera?.videoTrack, faceAllowed, faceDenied });

  useEffect(() => {
    if (!permissions.canUseMic)
      void room.localParticipant.setMicrophoneEnabled(false);
    if (!permissions.canUseCamera)
      void room.localParticipant.setCameraEnabled(false);
    if (!permissions.canShareScreen)
      void room.localParticipant.setScreenShareEnabled(false);
  }, [permissions, room]);

  useEffect(() => {
    if (!socket || !connected) return;
    const replay = (event) => {
      if (!event || event.role === 'teacher')
        socket.emit('classroom:raise-hand', {
          scheduleId: joinData.scheduleId,
          raised: handRaised,
        });
    };
    replay();
    socket.on('classroom:participant-joined', replay);
    return () => socket.off('classroom:participant-joined', replay);
  }, [socket, connected, handRaised, joinData.scheduleId]);
  function toggleHand() {
    if (connected) setHandRaised((raised) => !raised);
  }

  return (
    <LayoutContextProvider>
      <div
        className="live-classroom flex flex-col bg-slate-950 text-white"
        data-lk-theme="default"
      >
        <ConnectionBanner />
        <header className="live-header flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <p className="live-eyebrow">
              <Radio size={14} aria-hidden="true" /> Lớp học trực tuyến
            </p>
            <h1 className="live-title text-xl font-black">
              {joinData.className || joinData.displayName}
            </h1>
            <p className="text-xs font-semibold text-slate-400">
              {visibleParticipants.length} người tham gia ·{' '}
              <span
                className={
                  connected ? 'live-status' : 'live-status live-status--waiting'
                }
              >
                {connected ? 'Đã kết nối' : 'Đang kết nối lại'}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {presenting && (
              <span className="live-presentation-badge" role="status">
                Giáo viên đang trình chiếu
              </span>
            )}
          </div>
        </header>
        {features?.tools === true && <ToolsOverlay activity={state?.activity} clock={clock} />}
        {breakout && <BreakoutBanner breakout={breakout} group={group} clock={clock}
          connected={connected && !synchronizing} broadcast={broadcast} helpSent={helpSent} onHelp={requestBreakoutHelp} />}
        <div className="live-room-content flex min-h-0 flex-1">
          <main className="live-main flex min-w-0 flex-1 flex-col">
            <div
              className={`live-meeting-stage${showLesson ? ' live-meeting-stage--presenting' : ''}`}
            >
              <div
                id="live-lesson-workspace"
                className="live-lesson-focus"
                hidden={!showLesson}
              >
                <ClassroomLesson
                  socket={socket}
                  connected={connected}
                  joinData={joinData}
                  onPresent={openLesson}
                  onPresentationChange={onPresentationChange}
                />
              </div>
              <div
                className="live-camera-zone"
                aria-label={showLesson ? 'Video người tham gia' : 'Phòng học'}
              >
                {showLesson && (
                  <p className="live-camera-heading">Người tham gia</p>
                )}
                <ClassroomStage
                  tracks={visibleTracks}
                  hostIdentity={joinData.hostIdentity}
                  socket={socket}
                  scheduleId={joinData.scheduleId}
                  connected={connected}
                  canWrite={Boolean(permissions.canWriteBoard)}
                  compact={showLesson}
                />
              </div>
            </div>
            {!waitingForMediaPolicy && (breakout ? <BreakoutAudio canReceive={canReceive} /> : <RoomAudioRenderer />)}
            <StartAudio label="Bật âm thanh" />
            <ClassroomWhiteboard open={boardOpen} onClose={closeBoard}>
              <ClassroomBoard
                socket={socket}
                scheduleId={joinData.scheduleId}
                permissions={permissions}
              />
            </ClassroomWhiteboard>
          </main>
          <div
            id="live-side-panel"
            className="live-side-panel"
            hidden={!sidePanel}
          >
            <ClassroomPanels
              visible={Boolean(sidePanel)}
              activeTab={sidePanel || 'chat'}
              onTabChange={setSidePanel}
              onClose={closePanel}
            />
          </div>
        </div>
        <footer className="live-controls" aria-label="Điều khiển lớp học">
          {showEffects && permissions.canUseCamera && <div id="live-camera-effects" className="live-inroom-effects">
            <EffectsPanel preferences={effectsPreferences} effects={effects} faceAllowed={faceAllowed} />
          </div>}
          <div className="live-toolbar-actions">
            <div className="live-media-controls">
              {' '}
              <ControlBar
                variation="verbose"
                controls={{
                  microphone: permissions.canUseMic,
                  camera: permissions.canUseCamera,
                  screenShare: permissions.canShareScreen,
                  chat: false,
                  settings: true,
                  leave: false,
                }}
                onDeviceError={({ error }) => onDeviceError(error.message)}
              />
            </div>
            <div className="live-meeting-tools" aria-label="Công cụ lớp học">
              {effectsEnabled && effectsPreferences && permissions.canUseCamera && <button type="button"
                className="live-tool-button" aria-expanded={showEffects} aria-controls="live-camera-effects"
                onClick={() => setShowEffects((open) => !open)}><Sparkles size={18} aria-hidden="true" /> Hiệu ứng</button>}
              <button
                type="button"
                className="live-tool-button"
                aria-expanded={boardOpen}
                aria-controls="live-whiteboard"
                onClick={() => setBoardOpen(true)}
              >
                <PenLine size={18} aria-hidden="true" /> Bảng trắng
              </button>
              <button
                type="button"
                className="live-tool-button"
                aria-pressed={showLesson}
                onClick={() => {
                  setShowLesson((value) => !value);
                }}
              >
                <BookOpen size={18} aria-hidden="true" />{' '}
                {showLesson ? 'Ẩn giáo án' : 'Mở giáo án'}
              </button>
            </div>

            {joinData.role === 'student' ? (
              <button
                type="button"
                onClick={toggleHand}
                disabled={!connected}
                aria-pressed={handRaised}
                className={`live-tool-button flex items-center gap-2 rounded-xl px-4 py-3 font-black ${handRaised ? 'bg-brand text-brand-ink' : 'bg-slate-700'}`}
              >
                <Hand className="h-5 w-5" />
                {handRaised ? 'Hạ tay' : 'Giơ tay'}
              </button>
            ) : null}
            <div className="live-panel-controls">
              <button
                type="button"
                className="live-tool-button"
                aria-expanded={sidePanel === 'chat'}
                aria-controls="live-side-panel"
                onClick={() =>
                  setSidePanel((value) => (value === 'chat' ? null : 'chat'))
                }
              >
                <MessageSquare size={21} aria-hidden="true" /> Trò chuyện
              </button>
            </div>
          </div>
          <div className="live-exit-controls">
            {' '}
            <button
              type="button"
              onClick={onLeave}
              className="rounded-2xl bg-red-500 px-4 py-2 font-black"
            >
              Rời lớp
            </button>
          </div>
        </footer>
      </div>
    </LayoutContextProvider>
  );
}

export default ClassroomExperience;
