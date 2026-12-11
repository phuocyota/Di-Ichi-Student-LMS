import React, { useEffect, useState } from 'react';
import { formatCountdown, useCountdown } from './useCountdown.js';

const broadcastMs = 10000;

export function BreakoutBanner({ breakout, group, clock, connected, broadcast, helpSent, onHelp }) {
  const remaining = useCountdown(breakout.endsAt, clock);
  const [visible, setVisible] = useState(null);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    setVisible(broadcast);
    if (!broadcast) return;
    const timer = setTimeout(() => setVisible(null), broadcastMs);
    return () => clearTimeout(timer);
  }, [broadcast]);

  async function askTeacher() {
    setPending(true);
    setNotice(null);
    try {
      const error = await onHelp();
      setNotice({ groupId: group.id, message: error || 'Đã gửi yêu cầu đến giáo viên.' });
    } finally {
      setPending(false);
    }
  }

  return <section className="live-engagement" aria-label="Chia nhóm">
    <strong>{group ? group.name : 'Phòng chính'}</strong>
    {!group && <span>Đang chờ giáo viên xếp nhóm</span>}
    {remaining !== null && <span role="timer" aria-label="Thời gian còn lại của nhóm" className="live-engagement-time">{formatCountdown(remaining)}</span>}
    {group && <button className="live-tool-button" type="button" disabled={!connected || pending || helpSent} onClick={askTeacher}>
      {helpSent ? 'Đã gọi giáo viên' : 'Gọi giáo viên'}
    </button>}
    {notice && notice.groupId === group?.id && <span role="status">{notice.message}</span>}
    {visible && <p className="live-broadcast" role="status">{visible.from && <strong>{visible.from}: </strong>}{visible.message}</p>}
  </section>;
}
