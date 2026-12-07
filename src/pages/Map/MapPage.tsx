import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, Globe2, MapPin, Minus, Plus } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { ComposableMap, Geography, Geographies, Marker } from 'react-simple-maps/core';
import { ZoomableGroup } from 'react-simple-maps/zoom';
import type { TripPlan } from '@/features/trips/types';
import { createId } from '@/features/trips/ids';
import { readTripPlans, writeTripPlans } from '@/features/trips/storage';
import DestinationPreviewPanel from './components/DestinationPreviewPanel';
import CitySearch, { type CitySearchResult } from './components/CitySearch';
import './MapPage.css';

const GEOGRAPHY_URL = '/world/countries-110m.json';
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const COUNTRY_ALIASES: Record<string, string> = {
  'united states': 'united states of america',
  'turkiye': 'turkey',
};

function normalizeCountry(value: unknown) {
  const normalized = String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return COUNTRY_ALIASES[normalized] ?? normalized;
}

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function statusOf(plan: TripPlan, today: string) {
  if (plan.end < today) return 'visited';
  if (plan.start <= today) return 'ongoing';
  return 'planned';
}

export default function MapPage() {
  const [plans, setPlans] = useState<TripPlan[]>(readTripPlans);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState('all');
  const [searchedPlace, setSearchedPlace] = useState<CitySearchResult | null>(null);
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState<[number, number]>([0, 15]);

  useEffect(() => {
    const refreshPlans = () => setPlans(readTripPlans());
    window.addEventListener('roamio:trip-plans-changed', refreshPlans);
    window.addEventListener('storage', refreshPlans);
    return () => {
      window.removeEventListener('roamio:trip-plans-changed', refreshPlans);
      window.removeEventListener('storage', refreshPlans);
    };
  }, []);

  const today = localToday();
  const destinations = useMemo(() => plans.filter((plan) => plan.coordinates && Number.isFinite(plan.coordinates.lat) && Number.isFinite(plan.coordinates.lon)), [plans]);
  const countries = useMemo(() => [...new Map(destinations.map((plan) => [plan.countryCode, plan])).values()].sort((a, b) => a.country.localeCompare(b.country)), [destinations]);
  const visitedCount = plans.filter((plan) => statusOf(plan, today) === 'visited').length;
  const plannedCount = plans.filter((plan) => statusOf(plan, today) !== 'visited').length;
  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) ?? null;
  const selectedCountryName = countries.find((plan) => plan.countryCode === selectedCountry)?.country;

  const saveReflection = (body: string) => {
    if (!selectedPlan || !body) return;
    const now = new Date().toISOString();
    const updatedPlans = plans.map((plan) => plan.id === selectedPlan.id
      ? { ...plan, reflections: [...(plan.reflections ?? []), { id: createId(), body, createdAt: now, updatedAt: now }], updatedAt: now }
      : plan);
    if (!writeTripPlans(updatedPlans)) {
      toast.error('Every trip needs a confirmed city and map coordinates before it can be saved.');
      return;
    }
    setPlans(updatedPlans);
  };

  const selectCity = (place: CitySearchResult, existingPlanId?: string) => {
    setSelectedCountry('all');
    setCenter([place.longitude, place.latitude]);
    setZoom(Math.max(zoom, 1.5));
    if (existingPlanId) {
      setSearchedPlace(null);
      setSelectedPlanId(existingPlanId);
      return;
    }
    setSelectedPlanId(null);
    setSearchedPlace(place);
  };

  const makePlanUrl = (place: CitySearchResult) => {
    const params = new URLSearchParams({
      city: place.name,
      country: place.country,
      countryCode: place.country_code.toUpperCase(),
      lat: String(place.latitude),
      lon: String(place.longitude),
    });
    return `/trips/new?${params.toString()}`;
  };

  const zoomBy = (amount: number) => setZoom((current) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round((current + amount) * 10) / 10)));

  return (
    <div className="map-page">
      <div className="map-page-inner">
        <header className="map-page-header">
          <div>
            <span className="map-page-eyebrow"><Globe2 /> YOUR JOURNEY, ON THE MAP</span>
            <h1>Places you carry<span>.</span></h1>
            <p>Every trip leaves a mark. See where you’ve been, what’s ahead, and the memories in between.</p>
          </div>
        </header>

        <section className="journey-map-card" aria-label="Trip map">
          <div className="journey-map-toolbar">
            <CitySearch plans={plans} onSelect={selectCity} />
            <div className="journey-map-stats"><span><strong>{visitedCount}</strong> visited</span><i /><span><strong>{plannedCount}</strong> planned</span></div>
            <label className="journey-country-filter"><span className="sr-only">Highlight a country</span><select value={selectedCountry} onChange={(event) => setSelectedCountry(event.target.value)}><option value="all">All countries</option>{countries.map((country) => <option key={country.countryCode} value={country.countryCode}>{country.country}</option>)}</select><ChevronDown /></label>
          </div>
          <ComposableMap className="journey-world-map" width={1100} height={560} projection="geoEquirectangular" role="img" aria-label="World map showing your visited and planned destinations">
            <ZoomableGroup center={center} zoom={zoom} minZoom={MIN_ZOOM} maxZoom={MAX_ZOOM} filterZoomEvent={(event) => event.type !== 'wheel'} onMoveEnd={(position) => { setCenter(position.coordinates || [0, 15]); setZoom(position.zoom ?? 1); }}>
              <Geographies geography={GEOGRAPHY_URL}>
                {({ geographies }) => geographies.map((geography) => {
                  const matches = selectedCountry !== 'all' && normalizeCountry(geography.properties?.name) === normalizeCountry(selectedCountryName);
                  return <Geography key={geography.rsmKey} geography={geography} className={`journey-country-shape${matches ? ' highlighted' : ''}`} fill={matches ? '#a68be8' : '#f7f8f4'} stroke="#dbe3df" strokeWidth={0.65} vectorEffect="non-scaling-stroke" />;
                })}
              </Geographies>
              {destinations.map((plan) => {
                const status = statusOf(plan, today);
                const isSelected = plan.id === selectedPlanId;
                return <Marker key={plan.id} coordinates={[plan.coordinates!.lon, plan.coordinates!.lat]} className={`journey-destination ${status}${isSelected ? ' active' : ''}`} onClick={() => { setSearchedPlace(null); setSelectedPlanId(plan.id); }}>
                  <g role="button" tabIndex={0} aria-label={`${plan.city}, ${plan.country}; ${status}`} onClick={() => { setSearchedPlace(null); setSelectedPlanId(plan.id); }} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { setSearchedPlace(null); setSelectedPlanId(plan.id); } }}>
                    <circle className="journey-marker-halo" r={8} /><circle className="journey-marker-dot" r={3} />
                    <text x={11} y={-7}>{plan.city}</text>
                  </g>
                </Marker>;
              })}
              {searchedPlace && <Marker coordinates={[searchedPlace.longitude, searchedPlace.latitude]} className="journey-search-destination"><g aria-label={`${searchedPlace.name}, ${searchedPlace.country}`}><circle r={9} /><circle r={3} /><text x={12} y={-8}>{searchedPlace.name}</text></g></Marker>}
            </ZoomableGroup>
          </ComposableMap>
          {selectedCountryName && <span className="journey-selected-country"><i />{selectedCountryName}</span>}
          <div className="journey-map-legend"><span><i className="legend-visited" />Visited</span><span><i className="legend-ongoing" />In progress</span><span><i className="legend-planned" />Planned</span><span><i className="legend-country" />Selected country</span></div>
          <div className="journey-map-zoom"><button type="button" aria-label="Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => zoomBy(.1)}><Plus /></button><output>{Math.round(zoom * 100)}%</output><button type="button" aria-label="Zoom out" disabled={zoom <= MIN_ZOOM} onClick={() => zoomBy(-.1)}><Minus /></button></div>
          {searchedPlace && <div className="map-place-card"><span>CONFIRM DESTINATION</span><strong>{searchedPlace.name}</strong><small>{searchedPlace.country}</small><Link to={makePlanUrl(searchedPlace)}>Use this city and create a plan <ArrowUpRight /></Link></div>}
          {!destinations.length && <div className="journey-map-empty"><MapPin /><strong>Your map is waiting for its first pin.</strong><span>Add a trip to see it appear here.</span><Link to="/trips/new">Create your first trip <ArrowUpRight /></Link></div>}
          {selectedPlan && <DestinationPreviewPanel key={selectedPlan.id} plan={selectedPlan} status={statusOf(selectedPlan, today)} onClose={() => setSelectedPlanId(null)} onSaveReflection={saveReflection} />}
        </section>
      </div>
    </div>
  );
}
