'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import { formatDate, formatPrice, toLocalInput } from '@/lib/format';

const EMPTY = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'];

export default function AdminPage() {
  const { user, token, loading: authLoading } = useRequireAuth({ admin: true });
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api.get('/events', token);
      setEvents(data.events);
    } catch (err) {
      setError(err.message);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const resetForm = () => {
    setForm(EMPTY);
    setEditingId(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        eventCode: form.eventCode,
        name: form.name,
        venue: form.venue,
        category: form.category,
        dateTime: new Date(form.dateTime).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable),
      };
      if (editingId) {
        await api.put(`/events/${editingId}`, payload, token);
        setNotice('Event updated.');
      } else {
        await api.post('/events', payload, token);
        setNotice('Event created.');
      }
      resetForm();
      load();
    } catch (err) {
      setError(err.details?.length ? `${err.message}: ${err.details.join('; ')}` : err.message);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (event) => {
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toLocalInput(event.dateTime),
      ticketPrice: event.ticketPrice,
      seatsAvailable: event.seatsAvailable,
    });
    setError('');
    setNotice('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (event) => {
    if (!window.confirm(`Delete "${event.name}"? This also removes its bookings.`)) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/events/${event.id}`, token);
      setNotice('Event deleted.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const addSeats = async (event) => {
    const raw = window.prompt(`How many seats to add to "${event.name}"?`, '50');
    if (raw === null) return;
    setError('');
    setNotice('');
    try {
      await api.post(`/events/${event.id}/add-seats`, { seats: Number(raw) }, token);
      setNotice('Seats added.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (authLoading || !user) {
    return <p className="py-20 text-center text-slate-400">Loading…</p>;
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-black tracking-tight text-slate-100 sm:text-3xl">Event admin</h1>
        <p className="text-sm text-slate-400">Create, edit, delete events and top up seats.</p>
      </header>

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

      <form onSubmit={submit} className="card space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-slate-100">{editingId ? 'Edit event' : 'Create event'}</h2>
          {editingId && (
            <button type="button" className="text-sm text-slate-400 hover:text-slate-200" onClick={resetForm}>
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-xs text-slate-500">
            Event code
            <input className="field mt-1" placeholder="EVT-100" value={form.eventCode} onChange={set('eventCode')} required />
          </label>
          <label className="block text-xs text-slate-500">
            Name
            <input className="field mt-1" placeholder="Rock Night" value={form.name} onChange={set('name')} required />
          </label>
          <label className="block text-xs text-slate-500">
            Venue
            <input className="field mt-1" placeholder="Arena" value={form.venue} onChange={set('venue')} required />
          </label>
          <label className="block text-xs text-slate-500">
            Category
            <select className="field mt-1" value={form.category} onChange={set('category')}>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-slate-500">
            Date & time
            <input className="field mt-1" type="datetime-local" value={form.dateTime} onChange={set('dateTime')} required />
          </label>
          <label className="block text-xs text-slate-500">
            Ticket price (₹)
            <input className="field mt-1" type="number" min={0} value={form.ticketPrice} onChange={set('ticketPrice')} required />
          </label>
          <label className="block text-xs text-slate-500">
            Seats available
            <input className="field mt-1" type="number" min={0} step={1} value={form.seatsAvailable} onChange={set('seatsAvailable')} required />
          </label>
        </div>

        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Saving…' : editingId ? 'Save changes' : 'Create event'}
        </button>
      </form>

      <section className="space-y-3">
        <h2 className="font-bold text-slate-100">Upcoming events ({events.length})</h2>

        {events.length === 0 ? (
          <div className="card p-10 text-center text-sm text-slate-500">No upcoming events yet.</div>
        ) : (
          events.map((event) => (
            <article
              key={event.id}
              className={`card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
                editingId === event.id ? 'border-indigo-400/40' : ''
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate font-semibold text-slate-100">{event.name}</h3>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">
                    {event.eventCode}
                  </span>
                  <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-indigo-300">
                    {event.category}
                  </span>
                </div>
                <p className="text-sm text-slate-400">
                  📍 {event.venue} · 🗓 {formatDate(event.dateTime)}
                </p>
                <p className="text-xs text-slate-500">
                  {formatPrice(event.ticketPrice)} · {event.seatsAvailable} seats left
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-ghost !px-3 !py-2" onClick={() => startEdit(event)}>
                  Edit
                </button>
                <button type="button" className="btn btn-ghost !px-3 !py-2" onClick={() => addSeats(event)}>
                  + Seats
                </button>
                <button
                  type="button"
                  className="btn btn-ghost !px-3 !py-2 text-rose-300"
                  onClick={() => remove(event)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
