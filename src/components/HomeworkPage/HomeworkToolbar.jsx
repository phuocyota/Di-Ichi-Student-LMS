import { Search, SlidersHorizontal } from 'lucide-react';
import { homeworkFilters } from '../../datas/homeworkData.js';

function HomeworkToolbar({ activeFilter, searchTerm, onFilterChange, onSearchChange }) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-white p-4 shadow-lg shadow-brand/15 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-h-12 flex-1 items-center gap-3 rounded-3xl bg-brand-soft focus-within:ring-3 focus-within:ring-brand-focus focus-within:inset-ring focus-within:inset-ring-brand-hover px-4 font-bold text-slate-500">
        <Search className="h-5 w-5 text-brand-accent" />
        <input
          value={searchTerm}
          onChange={(event) => onSearchChange(event.target.value)}
          className="w-full bg-transparent text-slate-700 outline-none placeholder:text-slate-600"
          placeholder="Tìm bài tập, khóa học hoặc giáo viên"
        />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
        {homeworkFilters.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => onFilterChange(filter)}
            className={`shrink-0 rounded-3xl px-4 py-3 text-sm font-black ${activeFilter === filter ? 'brand-primary shadow-md shadow-brand/15' : 'brand-secondary'}`}
          >
            {filter}
          </button>
        ))}
        <button className="grid h-12 w-12 shrink-0 place-items-center rounded-3xl bg-slate-100 text-slate-600 hover:bg-brand-soft" aria-label="Bộ lọc nâng cao">
          <SlidersHorizontal className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}

export default HomeworkToolbar;
