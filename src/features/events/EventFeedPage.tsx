import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listEvents } from './api';
import { CATEGORIES, CATEGORY_ORDER } from './categories';
import EventCard from './EventCard';
import type { EventCategory, EventWithCount } from '../../types/database';

export default function EventFeedPage() {
  const [events, setEvents] = useState<EventWithCount[]>([]);
  const [activeCategory, setActiveCategory] = useState<EventCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    listEvents(activeCategory ?? undefined)
      .then(setEvents)
      .catch(() => setError('Treffen konnten nicht geladen werden.'))
      .finally(() => setLoading(false));
  }, [activeCategory]);

  return (
    <div className="max-w-2xl mx-auto p-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">Treffen</h1>
        <Link to="/events/new" className="bg-blue-600 text-white rounded px-4 py-2 text-sm">
          + Treffen erstellen
        </Link>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto">
        <button
          className={`px-3 py-1 rounded-full text-sm border ${
            activeCategory === null ? 'bg-blue-600 text-white' : 'bg-white'
          }`}
          onClick={() => setActiveCategory(null)}
        >
          Alle
        </button>
        {CATEGORY_ORDER.map((category) => (
          <button
            key={category}
            className={`px-3 py-1 rounded-full text-sm border whitespace-nowrap ${
              activeCategory === category ? 'bg-blue-600 text-white' : 'bg-white'
            }`}
            onClick={() => setActiveCategory(category)}
          >
            {CATEGORIES[category].icon} {CATEGORIES[category].label}
          </button>
        ))}
      </div>

      {loading && <p>Lädt…</p>}
      {error && <p className="text-red-600">{error}</p>}
      {!loading && !error && events.length === 0 && <p>Noch keine Treffen. Leg das erste an!</p>}

      <div className="space-y-3">
        {events.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </div>
  );
}
