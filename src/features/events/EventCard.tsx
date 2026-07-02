import { Link } from 'react-router-dom';
import { CATEGORIES } from './categories';
import type { EventWithCount } from '../../types/database';

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function EventCard({ event }: { event: EventWithCount }) {
  const meta = CATEGORIES[event.category];
  const capacityLabel =
    event.max_participants !== null
      ? `${event.participant_count}/${event.max_participants} dabei`
      : `${event.participant_count} dabei`;

  return (
    <Link
      to={`/events/${event.id}`}
      className="block bg-white rounded-lg shadow p-4 hover:shadow-md transition"
    >
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <span>{meta.icon}</span>
        <span>{meta.label}</span>
      </div>
      <h3 className="text-lg font-semibold mt-1">{event.title}</h3>
      <p className="text-sm text-gray-600 mt-1">{formatDateTime(event.starts_at)}</p>
      <p className="text-sm text-gray-600">{event.location_text}</p>
      <p className="text-sm font-medium mt-2">{capacityLabel}</p>
    </Link>
  );
}
