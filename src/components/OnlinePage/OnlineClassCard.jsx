import { Clock3, GraduationCap, MessageCircle, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../common/Card.jsx';

function OnlineClassCard({ item }) {
  return (
    <Card>
      <div className="grid h-12 w-12 place-items-center rounded-xl bg-canvas text-brand-ink">
        <Video className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-xl font-bold text-brand-ink">{item.className}</h3>
      <p className="mt-1 font-medium text-copy">{item.courseName}</p>
      <div className="mt-4 space-y-3 text-sm text-slate-600">
        <p><Clock3 className="mr-2 inline h-5 w-5 text-muted" />{formatScheduleTime(item.startAt, item.endAt)}</p>
        <p><GraduationCap className="mr-2 inline h-5 w-5 text-muted" />{item.teacherName}</p>
        <p><MessageCircle className="mr-2 inline h-5 w-5 text-muted" />{item.physicalRoom || 'Phòng học trực tuyến'}</p>
      </div>
      {!item.meetingStarted && new Date(item.startAt).getTime() > Date.now() && <p className="mt-4 font-medium text-copy">Bắt đầu sau {Math.ceil((new Date(item.startAt).getTime() - Date.now()) / 60000)} phút</p>}
      {item.canJoin ? (
        <Link to={`/online/${item.scheduleId}`} className="mt-6 block w-full brand-primary py-3 text-center">Tham gia</Link>
      ) : (
        <div className="mt-6 rounded-xl bg-canvas px-4 py-3 text-center font-medium text-slate-600">{item.joinReason}</div>
      )}
    </Card>
  );
}

function formatScheduleTime(startAt, endAt) {
  const start = new Date(startAt);
  const end = new Date(endAt);
  const date = new Intl.DateTimeFormat('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(start);
  const time = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' });
  return `${date}, ${time.format(start)} - ${time.format(end)}`;
}

export default OnlineClassCard;
