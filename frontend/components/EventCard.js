import { formatDate, formatPrice, isPast } from '@/lib/format';

const CATEGORY_STYLE = {
  concert: 'from-fuchsia-500/25 to-pink-500/10 text-fuchsia-200',
  conference: 'from-indigo-500/25 to-sky-500/10 text-sky-200',
  sports: 'from-emerald-500/25 to-lime-500/10 text-emerald-200',
  theatre: 'from-amber-500/25 to-orange-500/10 text-amber-200',
  other: 'from-slate-500/25 to-slate-500/10 text-slate-200',
};

const CATEGORY_EMOJI = {
  concert: '🎵',
  conference: '🎤',
  sports: '🏏',
  theatre: '🎭',
  other: '✨',
};

export default function EventCard({ event, onBook }) {
  const soldOut = event.seatsAvailable === 0;
  const started = isPast(event.dateTime);
  const disabled = soldOut || started;

  return (
    <article className="card group flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400/30">
      <div
        className={`flex h-28 items-end justify-between bg-gradient-to-br p-4 ${
          CATEGORY_STYLE[event.category] || CATEGORY_STYLE.other
        }`}
      >
        <span className="text-3xl drop-shadow">{CATEGORY_EMOJI[event.category] || '✨'}</span>
        <span className="rounded-full bg-slate-950/60 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-200">
          {event.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <h3 className="text-lg font-bold leading-tight text-slate-100">{event.name}</h3>
          <p className="mt-1 text-xs text-slate-400">
            📍 {event.venue} <span className="text-slate-600">·</span> {event.eventCode}
          </p>
        </div>

        <p className="text-sm text-slate-300">🗓 {formatDate(event.dateTime)}</p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <div>
            <p className="text-lg font-bold text-slate-100">{formatPrice(event.ticketPrice)}</p>
            <p className={`text-xs ${soldOut ? 'text-rose-400' : 'text-emerald-400'}`}>
              {soldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
            </p>
          </div>
          <button type="button" className="btn btn-primary" disabled={disabled} onClick={() => onBook(event)}>
            {started ? 'Started' : soldOut ? 'Sold out' : 'Book'}
          </button>
        </div>
      </div>
    </article>
  );
}
