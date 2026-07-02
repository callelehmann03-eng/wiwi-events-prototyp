import { useState } from 'react';

export interface LocationValue {
  text: string;
  lat: number;
  lng: number;
}

interface MapboxFeature {
  place_name: string;
  center: [number, number];
}

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string;

export async function searchLocations(query: string): Promise<LocationValue[]> {
  if (!query.trim()) return [];
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
    query
  )}.json?access_token=${MAPBOX_TOKEN}&limit=5`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Mapbox-Suche fehlgeschlagen');
  const body = await response.json();
  return (body.features as MapboxFeature[]).map((feature) => ({
    text: feature.place_name,
    lat: feature.center[1],
    lng: feature.center[0],
  }));
}

interface LocationPickerProps {
  value: LocationValue | null;
  onChange: (value: LocationValue) => void;
}

export default function LocationPicker({ value, onChange }: LocationPickerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationValue[]>([]);
  const [searching, setSearching] = useState(false);

  async function handleSearch() {
    setSearching(true);
    try {
      const found = await searchLocations(query);
      setResults(found);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div>
      <label className="block text-sm font-medium mb-1">Ort</label>
      <div className="flex gap-2">
        <input
          aria-label="Ort suchen"
          className="flex-1 border rounded px-3 py-2"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Adresse oder Ort suchen"
        />
        <button
          type="button"
          className="bg-gray-200 rounded px-3 py-2 text-sm"
          onClick={handleSearch}
          disabled={searching || !query.trim()}
        >
          Suchen
        </button>
      </div>

      {results.length > 0 && (
        <ul className="border rounded mt-2 divide-y">
          {results.map((result) => (
            <li key={`${result.lat}-${result.lng}`}>
              <button
                type="button"
                className="w-full text-left px-3 py-2 hover:bg-gray-50"
                onClick={() => {
                  onChange(result);
                  setResults([]);
                  setQuery(result.text);
                }}
              >
                {result.text}
              </button>
            </li>
          ))}
        </ul>
      )}

      {value && <p className="text-sm text-gray-600 mt-2">Ausgewählt: {value.text}</p>}
    </div>
  );
}
