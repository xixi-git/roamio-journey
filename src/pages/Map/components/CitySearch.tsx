import { useEffect, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import type { TripPlan } from '@/features/trips/types';

export type CitySearchResult = {
  name: string;
  country: string;
  country_code: string;
  latitude: number;
  longitude: number;
  admin1?: string;
};

type CitySearchProps = {
  plans: TripPlan[];
  onSelect: (place: CitySearchResult, existingPlanId?: string) => void;
};

export default function CitySearch({ plans, onSelect }: CitySearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CitySearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const value = query.trim();
    setResults([]);
    setFailed(false);
    if (value.length < 2) {
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const params = new URLSearchParams({ name: value, count: '6', language: 'en', format: 'json' });
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error('City search failed');
        const result = await response.json() as { results?: CitySearchResult[] };
        setResults(result.results ?? []);
      } catch {
        if (!controller.signal.aborted) {
          setResults([]);
          setFailed(true);
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const choosePlace = (place: CitySearchResult) => {
    const plan = plans.find((item) => item.city.toLocaleLowerCase() === place.name.toLocaleLowerCase()
      && item.countryCode.toLocaleLowerCase() === place.country_code.toLocaleLowerCase());
    onSelect(place, plan?.id);
    setQuery(`${place.name}, ${place.country}`);
    setOpen(false);
  };

  return (
    <div className="map-city-search">
      <Search aria-hidden="true" />
      <input value={query} onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); }} placeholder="Search a city" aria-label="Search for a city to explore" aria-expanded={open && query.trim().length >= 2} aria-controls="map-city-search-results" role="combobox" aria-autocomplete="list" autoComplete="off" />
      {open && query.trim().length >= 2 && <div className="map-city-search-results" id="map-city-search-results" role="listbox">
        {searching && <p role="status">Searching cities…</p>}
        {!searching && results.map((place) => <button type="button" role="option" aria-selected="false" key={`${place.name}-${place.country_code}-${place.latitude}`} onClick={() => choosePlace(place)}><MapPin /><span><strong>{place.name}</strong><small>{[place.admin1, place.country].filter(Boolean).join(', ')}</small></span></button>)}
        {!searching && !results.length && <p role="status">{failed ? 'Could not search cities. Try again.' : 'No matching cities found.'}</p>}
        <small>Place search by Open-Meteo · GeoNames</small>
      </div>}
    </div>
  );
}
