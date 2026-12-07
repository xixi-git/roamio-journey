import { initialTrips } from './model';
import type { TripPlan } from './types';
import { fromHomeTrip } from './converters';
import { hasCompleteDestination } from './validation';

const STORAGE_KEY = 'roamio.trip-plans.v1';

export function readTripPlans(): TripPlan[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored !== null) {
      const value: unknown = JSON.parse(stored);
      return Array.isArray(value) ? value as TripPlan[] : [];
    }
    const initial = initialTrips.map(fromHomeTrip);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  } catch {
    return [];
  }
}

export function writeTripPlans(plans: TripPlan[]) {
  if (plans.some((plan) => !hasCompleteDestination(plan))) return false;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
  window.dispatchEvent(new Event('roamio:trip-plans-changed'));
  return true;
}
