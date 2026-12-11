import { useCallback, useState } from 'react';

const empty = { received: false, synchronizing: false, features: {}, state: null, clock: null, broadcast: null };
const commandInterval = 300;

export function remainingSeconds(endsAt, clock, now = performance.now()) {
  if (!endsAt || !clock) return null;
  return Math.max(0, Math.ceil((Date.parse(endsAt) - clock.serverTime - (now - clock.receivedAt)) / 1000));
}

function readClock(serverNow) {
  const serverTime = Date.parse(serverNow);
  return Number.isFinite(serverTime) ? { serverTime, receivedAt: performance.now() } : null;
}

export function useLiveState() {
  const [snapshot, setSnapshot] = useState(empty);
  const bind = useCallback((socket, scheduleId) => {
    let ready = false;
    let features = {};
    let version = -1;
    let requiredVersion = -1;
    let queuedChange;
    let lastCommand = -Infinity;
    let pending;
    let retry;

    function send(event, complete) {
      const request = { complete };
      pending = request;
      lastCommand = performance.now();
      socket.timeout(5000).emit(event, { scheduleId }, (error, response) => {
        if (pending !== request) return;
        pending = null;
        complete(error ? 'Không nhận được phản hồi. Vui lòng thử lại.' : '', response?.data ?? response);
      });
    }

    function scheduleFetch(delay = 0) {
      clearTimeout(retry);
      if (!ready || pending || requiredVersion <= version) return;
      retry = setTimeout(() => {
        if (!ready || pending || requiredVersion <= version) return;
        send('live-state:get', (error, state) => {
          if (!error) apply(state);
          scheduleFetch(1000);
        });
      }, Math.max(delay, commandInterval - (performance.now() - lastCommand)));
    }

    function apply(state) {
      if (state?.scheduleId !== scheduleId || state.version < version) return;
      version = state.version;
      if (version >= requiredVersion) clearTimeout(retry);
      const clock = readClock(state.serverNow);
      setSnapshot((previous) => ({
        ...previous,
        state,
        clock: clock ?? previous.clock,
        synchronizing: version < requiredVersion,
        broadcast: state.breakout ? previous.broadcast : null,
      }));
    }

    function changed(event) {
      if (event?.scheduleId !== scheduleId) return;
      if (!ready) {
        const incoming = event.state?.version ?? event.version;
        const queued = queuedChange?.state?.version ?? queuedChange?.version ?? -1;
        if (incoming > queued || (incoming === queued && event.state)) queuedChange = event;
        return;
      }
      if (event.state) apply(event.state);
      else if (event.version > version) {
        requiredVersion = Math.max(requiredVersion, event.version);
        setSnapshot((previous) => ({ ...previous, synchronizing: true }));
        scheduleFetch();
      }
    }

    function broadcast(event) {
      if (ready && features.breakout === true && event?.scheduleId === scheduleId)
        setSnapshot((previous) => previous.state?.breakout ? { ...previous, broadcast: event } : previous);
    }

    function unavailable() {
      ready = false;
      queuedChange = null;
      clearTimeout(retry);
      if (pending) {
        const request = pending;
        pending = null;
        request.complete('Mất kết nối lớp học. Vui lòng thử lại.');
      }
    }

    socket.on('live-state:changed', changed);
    socket.on('breakout:broadcast', broadcast);
    setSnapshot(empty);

    return {
      joined(result) {
        ready = true;
        features = result.features ?? {};
        version = result.liveState?.version ?? -1;
        requiredVersion = version;
        setSnapshot({
          received: true,
          synchronizing: false,
          features,
          state: result.liveState ?? null,
          clock: readClock(result.serverNow ?? result.liveState?.serverNow),
          broadcast: null,
        });
        if ((queuedChange?.state?.version ?? queuedChange?.version) > version) changed(queuedChange);
        queuedChange = null;
      },
      unavailable,
      exception(error) {
        if (!ready || !pending) return false;
        const request = pending;
        pending = null;
        request.complete(typeof error === 'string' ? error : error?.message || 'Không thể thực hiện thao tác.');
        return true;
      },
      help() {
        if (!ready || features.breakout !== true)
          return Promise.resolve('Mất kết nối lớp học. Vui lòng thử lại.');
        if (pending || performance.now() - lastCommand < commandInterval)
          return Promise.resolve('Thao tác quá nhanh, vui lòng thử lại');
        return new Promise((resolve) => send('breakout:help', (error) => {
          resolve(error);
          scheduleFetch();
        }));
      },
      clear() {
        unavailable();
        setSnapshot(empty);
      },
      dispose() {
        unavailable();
        socket.off?.('live-state:changed', changed);
        socket.off?.('breakout:broadcast', broadcast);
      },
    };
  }, []);
  return { snapshot, bind };
}
