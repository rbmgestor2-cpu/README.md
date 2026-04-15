import { Stop, Location } from '../types';

/**
 * Calculates the Haversine distance between two points in kilometers.
 */
export function calculateDistance(loc1: Location, loc2: Location): number {
  const R = 6371; // Earth's radius in km
  const dLat = (loc2.lat - loc1.lat) * (Math.PI / 180);
  const dLng = (loc2.lng - loc1.lng) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(loc1.lat * (Math.PI / 180)) *
      Math.cos(loc2.lat * (Math.PI / 180)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Optimizes the route using a Greedy Nearest Neighbor algorithm.
 * Starting from the first stop (usually the depot or current location).
 */
export function optimizeRoute(stops: Stop[]): Stop[] {
  if (stops.length <= 2) return stops;

  const unvisited = [...stops];
  const optimized: Stop[] = [];
  
  // Start with the first stop
  let current = unvisited.shift()!;
  optimized.push({ ...current, order: 0 });

  while (unvisited.length > 0) {
    let nearestIndex = 0;
    let minDistance = Infinity;

    for (let i = 0; i < unvisited.length; i++) {
      const dist = calculateDistance(current.location, unvisited[i].location);
      if (dist < minDistance) {
        minDistance = dist;
        nearestIndex = i;
      }
    }

    current = unvisited.splice(nearestIndex, 1)[0];
    optimized.push({ ...current, order: optimized.length });
  }

  return optimized;
}
