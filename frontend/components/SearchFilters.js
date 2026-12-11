'use client';

import { useState } from 'react';

const EMPTY = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
};

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'];

export default function SearchFilters({ onSearch, onClear }) {
  const [filters, setFilters] = useState(EMPTY);

  const set = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    onSearch(filters);
  };

  const clear = () => {
    setFilters(EMPTY);
    onClear();
  };

  return (
    <form onSubmit={submit} className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <input className="field" placeholder="Search by name" value={filters.name} onChange={set('name')} />
      <input className="field" placeholder="Venue" value={filters.venue} onChange={set('venue')} />

      <select className="field" value={filters.category} onChange={set('category')}>
        <option value="">All categories</option>
        {CATEGORIES.map((category) => (
          <option key={category} value={category} className="capitalize">
            {category}
          </option>
        ))}
      </select>

      <div className="grid grid-cols-2 gap-3">
        <input
          className="field"
          type="number"
          min={0}
          placeholder="Min ₹"
          value={filters.minPrice}
          onChange={set('minPrice')}
        />
        <input
          className="field"
          type="number"
          min={0}
          placeholder="Max ₹"
          value={filters.maxPrice}
          onChange={set('maxPrice')}
        />
      </div>

      <label className="flex flex-col gap-1 text-xs text-slate-500">
        From
        <input className="field" type="date" value={filters.dateFrom} onChange={set('dateFrom')} />
      </label>
      <label className="flex flex-col gap-1 text-xs text-slate-500">
        To
        <input className="field" type="date" value={filters.dateTo} onChange={set('dateTo')} />
      </label>

      <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-2">
        <button type="submit" className="btn btn-primary flex-1 sm:flex-none">
          Search
        </button>
        <button type="button" className="btn btn-ghost" onClick={clear}>
          Clear
        </button>
      </div>
    </form>
  );
}
