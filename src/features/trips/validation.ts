import type { TripPlan } from './types';

export function hasValidCoordinates(coordinates?: TripPlan['coordinates']) {
  return Boolean(coordinates
    && Number.isFinite(coordinates.lat)
    && coordinates.lat >= -90
    && coordinates.lat <= 90
    && Number.isFinite(coordinates.lon)
    && coordinates.lon >= -180
    && coordinates.lon <= 180);
}

export function hasCompleteDestination(plan: Pick<TripPlan, 'city' | 'country' | 'countryCode' | 'coordinates'>) {
  return Boolean(plan.city.trim()
    && plan.country.trim()
    && /^[A-Z]{2}$/.test(plan.countryCode)
    && hasValidCoordinates(plan.coordinates));
}
