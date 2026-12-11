'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import EventCard from '@/components/EventCard';
import BookModal from '@/components/BookModal';
import SearchFilters from '@/components/SearchFilters';

/** Turn the filter form into a query string (dateTo is made inclusive). */
function buildQuery(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value === '' || value === undefined || value === null) return;
    params.set(key, key === 'dateTo' ? `${value}T23:59:59` : value);
  });
  return params.toString();
}

export default function HomePage() {
  const { user, token, loading: authLoading } = useRequireAuth();
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(null); // null = browse upcoming
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const query = filters ? buildQuery(filters) : '';
      const data = await api.get(query ? `/events/search?${query}` : '/events', token);
      setEvents(data.events);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, filters]);

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  if (authLoading || !user) {
    return <p className="py-20 text-center text-slate-400">Loading…</p>;
  }

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400">
          Discover · Book · Enjoy
        </p>
        <h1 className="text-3xl font-black tracking-tight text-slate-100 sm:text-4xl">
          Find your next{' '}
          <span className="bg-gradient-to-r from-indigo-300 to-fuchsia-300 bg-clip-text text-transparent">
            unforgettable
          </span>{' '}
          event
        </h1>
        <p className="max-w-2xl text-sm text-slate-400 sm:text-base">
          Concerts, conferences, sports and theatre. Hey {user.name.split(' ')[0]} 👋
        </p>
      </section>

      <SearchFilters onSearch={setFilters} onClear={() => setFilters(null)} />

      {notice && (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          {notice}
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card h-72 animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="card grid place-items-center gap-2 p-16 text-center">
          <span className="text-4xl">🎭</span>
          <p className="font-semibold text-slate-200">No events found</p>
          <p className="text-sm text-slate-500">
            {filters ? 'Try different filters.' : 'Check back soon for new events.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelected} />
          ))}
        </div>
      )}

      {selected && (
        <BookModal
          event={selected}
          token={token}
          onClose={() => setSelected(null)}
          onBooked={(booking) => {
            setSelected(null);
            setNotice(
              `Booked ${booking.tickets} ticket(s) for ${booking.event?.name ?? 'the event'} 🎉`,
            );
            load();
          }}
        />
      )}
    </div>
  );
}
