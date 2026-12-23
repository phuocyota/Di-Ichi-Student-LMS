import React from "react";
function PageShell({ title, subtitle, children }) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider uppercase text-brand-accent">LMS Học sinh</p>
        <h2 className="mt-1 text-2xl font-bold text-brand-ink sm:text-[28px]">{title}</h2>
        <p className="mt-2 text-base text-slate-600">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

export default PageShell;
