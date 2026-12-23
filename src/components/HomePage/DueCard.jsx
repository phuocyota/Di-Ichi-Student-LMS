import Card from '../common/Card.jsx';
import { NavLink } from 'react-router-dom';

function DueCard({ title, subtitle, icon: Icon, tone, action, to }) {
  const styles = tone === 'blue' ? 'bg-blue-50 text-[#2563EB]' : 'bg-brand-soft text-brand-accent';
  const button = 'brand-primary';

  return (
    <Card>
      <div className={`grid h-16 w-16 place-items-center rounded-3xl ${styles}`}>
        <Icon className="h-9 w-9" />
      </div>
      <h3 className="mt-5 text-2xl font-black text-brand-ink">{title}</h3>
      <p className="mt-2 font-bold text-slate-500">{subtitle}</p>
      <NavLink to={to} className={`mt-6 inline-flex rounded-3xl ${button} px-5 py-3 font-black shadow-lg transition hover:-translate-y-1`}>
        {action}
      </NavLink>
    </Card>
  );
}

export default DueCard;
