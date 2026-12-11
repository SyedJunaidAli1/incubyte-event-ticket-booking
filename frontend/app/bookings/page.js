'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useRequireAuth } from '@/lib/auth';
import { formatDate, formatPrice, isPast } from '@/lib/format';

const STATUS_STYLE = {
  confirmed: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  cancelled: 'border-slate-500/30 bg-slate-500/10 text-slate-400',
};

export default function BookingsPage() {
  const { user, token, loading: authLoading } = useRequireAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await api.get('/bookings/me', token);
      setBookings(data.bookings);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (booking) => {
    if (!window.confirm(`Cancel ${booking.tickets} ticket(s) for ${booking.event?.name ?? 'this event'}?`)) {
      return;
    }
    setError('');
    setNotice('');
    try {
      await api.post(`/bookings/${booking.id}/cancel`, {}, token);
      setNotice('Booking cancelled and seats released.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (authLoading || !user) {
    return <p className="py-20 text-center text-slate-400">Loading…</p>;
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-black tracking-tight text-slate-100 sm:text-3xl">My bookings</h1>
        <p className="text-sm text-slate-400">Your tickets, all in one place.</p>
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

      {loading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="card h-28 animate-pulse" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="card grid place-items-center gap-2 p-16 text-center">
          <span className="text-4xl">🎫</span>
          <p className="font-semibold text-slate-200">No bookings yet</p>
          <p className="text-sm text-slate-500">Grab a ticket for one of the upcoming events.</p>
          <Link href="/" className="btn btn-primary mt-2">
            Browse events
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => {
            const canCancel =
              booking.status === 'confirmed' && booking.event && !isPast(booking.event.dateTime);

            return (
              <article
                key={booking.id}
                className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-100">
                      {booking.event?.name ?? 'Event removed'}
                    </h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                        STATUS_STYLE[booking.status] ?? STATUS_STYLE.cancelled
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-400">
                    📍 {booking.event?.venue ?? '—'} <span className="text-slate-600">·</span> 🗓{' '}
                    {formatDate(booking.event?.dateTime)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {booking.tickets} ticket(s) · booked {formatDate(booking.bookedAt)} · #
                    {booking.id.slice(-6)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2">
                  <p className="text-lg font-bold text-slate-100">{formatPrice(booking.totalPrice)}</p>
                  {canCancel && (
                    <button
                      type="button"
                      className="btn btn-ghost !px-3 !py-2 text-rose-300"
                      onClick={() => cancel(booking)}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
