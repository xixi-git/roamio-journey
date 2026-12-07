import type { Trip, TripPlan } from './types';
import { getDateRange } from './dates';
import { createId } from './ids';

export function fromHomeTrip(trip: Trip): TripPlan {
  return {
    id: trip.id ?? createId(), city: trip.city, country: trip.country, countryCode: trip.countryCode,
    lane: trip.lane, start: trip.start, end: trip.end, image: trip.image, alt: trip.alt,
    coordinates: trip.coordinates, coverImage: `https://images.unsplash.com/${trip.image}?auto=format&fit=crop&w=1400&q=85`,
    summary: trip.summary ?? '', budget: trip.budget ?? null, tags: trip.tags,
    inspirations: (trip.inspirations ?? []).map((inspiration) => ({ ...inspiration, kind: inspiration.kind ?? 'place' })),
    itinerary: trip.itinerary ?? getDateRange(trip.start, trip.end).map((date, index) => ({
      date, title: `Day ${index + 1}`, morning: '', afternoon: '', evening: '', notes: '',
    })), updatedAt: new Date().toISOString(),
  };
}

export function toHomeTrip(plan: TripPlan): Trip {
  const imageUrl = plan.coverImage.trim();
  const imageId = imageUrl.includes('images.unsplash.com/')
    ? imageUrl.split('images.unsplash.com/')[1].split(/[?#]/)[0]
    : plan.image;
  return {
    id: plan.id, city: plan.city, country: plan.country, countryCode: plan.countryCode, start: plan.start, end: plan.end,
    lane: plan.lane, image: imageId || plan.image, alt: plan.alt || `${plan.city} travel`, tags: plan.tags,
    coordinates: plan.coordinates ?? { lat: 0, lon: 0 },
    inspirations: plan.inspirations.map(({ id, locationName, reason, imageUrl: inspirationImage }) => ({ id, locationName, reason, imageUrl: inspirationImage })),
    budget: plan.budget ?? undefined, summary: plan.summary, itinerary: plan.itinerary,
  };
}
