import React, { useEffect, useRef } from 'react';
import { formatCountdown, useCountdown } from './useCountdown.js';

function useTimerSound(activity, remaining) {
  const audio = useRef(null);
  const wasCounting = useRef(false);

  useEffect(() => {
    function unlock() {
      try {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        audio.current ??= new Context();
        void audio.current.resume().catch(() => {});
      } catch { /* Thiết bị vẫn hiển thị đồng hồ khi không thể phát âm thanh. */ }
    }
    if (navigator.userActivation?.hasBeenActive) unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      void audio.current?.close().catch(() => {});
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    const zero = activity?.kind === 'timer' && remaining === 0 && activity.status !== 'paused';
    if (zero && wasCounting.current && audio.current?.state === 'running') {
      const context = audio.current;
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.frequency.value = 660;
      gain.gain.setValueAtTime(0.12, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.35);
      tone.connect(gain).connect(context.destination);
      tone.start();
      tone.stop(context.currentTime + 0.35);
    }
    wasCounting.current = activity?.kind === 'timer' && activity.status === 'running' && remaining > 0;
  }, [activity, remaining]);
}

export function ToolsOverlay({ activity, clock }) {
  const timer = activity?.kind === 'timer' ? activity : null;
  const running = useCountdown(timer?.status === 'running' ? timer.endsAt : null, clock);
  const remaining = timer?.status === 'finished' ? 0 : running ?? timer?.remainingSec;
  useTimerSound(activity, remaining);

  if (!activity) return null;
  return <section className="live-engagement" aria-label="Công cụ của giáo viên">
    {timer && <>
      <strong>Đồng hồ đếm ngược</strong>
      <span role="timer" className="live-engagement-time">{formatCountdown(remaining)}</span>
      {timer.status === 'paused' && <span>Tạm dừng</span>}
      {remaining === 0 && <span role="status">Hết giờ</span>}
    </>}
    {activity.kind === 'dice' && <>
      <strong>Kết quả xúc xắc</strong>
      <div key={activity.rollId} className="live-engagement-result" role="status">
        {activity.values.map((value, index) => <span className="live-die" key={index}>{value}</span>)}
      </div>
    </>}
    {activity.kind === 'wheel' && <>
      <strong>Vòng quay chọn tên</strong>
      <span key={activity.spinId} className="live-engagement-result" role="status">{activity.pickedName}</span>
    </>}
  </section>;
}
