import { useEffect, useRef, useState } from "react";
import { createRealtimeSocket } from "../services/realtime.js";
import { disposeRealtimeSocket } from "../services/socketSession.js";
import { useLiveState } from "../classroom-tools/useLiveState.js";
import { subscribeSocket } from "../services/socketSubscription.js";
export function useClassroomSocket({
  scheduleId,
  identity,
  onPermissionChanged,
  onEnded,
}) {
  const [socket, setSocket] = useState(null),
    [connected, setConnected] = useState(false);
  const { snapshot: engagement, bind } = useLiveState();
  const liveState = useRef(null);
  const latest = useRef(onPermissionChanged);
  const ended = useRef(onEnded);
  useEffect(() => {
    latest.current = onPermissionChanged;
    ended.current = onEnded;
  });
  useEffect(() => {
    if (!scheduleId) return;
    const client = createRealtimeSocket("classroom");
    const live = bind(client, scheduleId);
    liveState.current = live;
    setSocket(client);
    const unavailable = () => {
      live.unavailable();
      client.classroomReady = false;
      setConnected(false);
    };
    const stop = subscribeSocket(client, {
      event: "classroom:join",
      payload: { scheduleId },
      statusEvent: "classroom:transport-status",
      accept: (result) => result?.scheduleId === scheduleId,
      onUnavailable: unavailable,
      handleException: live.exception,
      onReady: (result) => {
        live.joined(result);
        client.classroomReady = true;
        setConnected(true);
        if (result.permissions) latest.current?.(result.permissions);
        client.emit("board:snapshot-request", { scheduleId });
      },
    });
    client.on("classroom:ended", (event) => {
      if (event?.scheduleId === scheduleId) {
        stop();
        unavailable();
        live.clear();
        ended.current?.();
      }
    });
    client.on("classroom:permission-changed", (event) => {
      if (event?.scheduleId === scheduleId && event.identity === identity)
        latest.current?.(event.permissions);
    });
    return () => {
      stop();
      live.dispose();
      liveState.current = null;
      disposeRealtimeSocket(client);
      setSocket(null);
      setConnected(false);
    };
  }, [bind, identity, scheduleId]);
  return {
    socket, connected, engagement,
    requestBreakoutHelp: () => liveState.current?.help() ?? Promise.resolve('Mất kết nối lớp học. Vui lòng thử lại.'),
  };
}
