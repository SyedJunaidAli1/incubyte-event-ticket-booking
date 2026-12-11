'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate, formatPrice } from '@/lib/format';

export default function BookModal({ event, token, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api.post(`/events/${event.id}/book`, { tickets: Number(tickets) }, token);
      onBooked(data.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const max = Math.max(1, event.seatsAvailable);
  const count = Number.isFinite(Number(tickets)) ? Math.max(1, Number(tickets)) : 1;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="card w-full max-w-md p-6 shadow-2xl shadow-indigo-950/50"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Book tickets for ${event.name}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-100">{event.name}</h2>
            <p className="mt-1 text-sm text-slate-400">
              {event.venue} · {formatDate(event.dateTime)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-300">Number of tickets</span>
            <input
              type="number"
              min={1}
              max={max}
              value={tickets}
              onChange={(e) => setTickets(e.target.value)}
              className="field"
              required
            />
            <span className="mt-1 block text-xs text-slate-500">
              {event.seatsAvailable} seats available · {formatPrice(event.ticketPrice)} each
            </span>
          </label>

          <div className="flex items-center justify-between rounded-xl bg-slate-900/70 px-4 py-3 text-sm">
            <span className="text-slate-400">Total</span>
            <span className="text-lg font-bold text-slate-100">
              {formatPrice(event.ticketPrice * count)}
            </span>
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn btn-ghost flex-1">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary flex-1" disabled={busy}>
              {busy ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
