function InfoPill({ icon: Icon, label, value }) {
  return (
    <div className="rounded-3xl bg-brand-soft p-4">
      <Icon className="h-6 w-6 text-brand-accent" />
      <p className="mt-3 text-xs font-black uppercase text-slate-400">{label}</p>
      <p className="mt-1 font-black text-brand-ink">{value}</p>
    </div>
  );
}

export default InfoPill;
