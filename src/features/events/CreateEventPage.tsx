import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { createEvent } from './api';
import { CATEGORIES, CATEGORY_ORDER } from './categories';
import LocationPicker, { type LocationValue } from '../map/LocationPicker';
import type { EventCategory } from '../../types/database';

export default function CreateEventPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('sonstiges');
  const [location, setLocation] = useState<LocationValue | null>(null);
  const [startsAt, setStartsAt] = useState('');
  const [maxParticipants, setMaxParticipants] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = title.trim().length > 0 && location !== null && startsAt.trim().length > 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user || !location) return;

    setSubmitting(true);
    setError(null);
    try {
      const event = await createEvent({
        creatorId: user.id,
        title,
        description,
        category,
        locationText: location.text,
        locationLat: location.lat,
        locationLng: location.lng,
        startsAt: new Date(startsAt).toISOString(),
        maxParticipants: maxParticipants ? Number(maxParticipants) : null,
      });
      navigate(`/events/${event.id}`);
    } catch {
      setError('Treffen konnte nicht erstellt werden.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto p-4">
      <h1 className="text-xl font-bold mb-4">Treffen erstellen</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="title">
            Titel
          </label>
          <input
            id="title"
            className="w-full border rounded px-3 py-2"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="description">
            Beschreibung
          </label>
          <textarea
            id="description"
            className="w-full border rounded px-3 py-2"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="category">
            Kategorie
          </label>
          <select
            id="category"
            className="w-full border rounded px-3 py-2"
            value={category}
            onChange={(e) => setCategory(e.target.value as EventCategory)}
          >
            {CATEGORY_ORDER.map((c) => (
              <option key={c} value={c}>
                {CATEGORIES[c].icon} {CATEGORIES[c].label}
              </option>
            ))}
          </select>
        </div>

        <LocationPicker value={location} onChange={setLocation} />

        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="startsAt">
            Datum & Uhrzeit
          </label>
          <input
            id="startsAt"
            type="datetime-local"
            className="w-full border rounded px-3 py-2"
            value={startsAt}
            onChange={(e) => setStartsAt(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1" htmlFor="maxParticipants">
            Max. Teilnehmer (optional)
          </label>
          <input
            id="maxParticipants"
            type="number"
            min={1}
            className="w-full border rounded px-3 py-2"
            value={maxParticipants}
            onChange={(e) => setMaxParticipants(e.target.value)}
          />
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={!canSubmit || submitting}
          className="w-full bg-blue-600 text-white rounded py-2 disabled:opacity-50"
        >
          Treffen erstellen
        </button>
      </form>
    </div>
  );
}
