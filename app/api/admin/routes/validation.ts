export interface RouteInput {
  from_city: string;
  to_city: string;
  distance_km: number | null;
}

export function parseRouteInput(value: unknown): RouteInput | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (typeof data.from_city !== "string" || typeof data.to_city !== "string") return null;

  const from_city = data.from_city.trim();
  const to_city = data.to_city.trim();
  const distance_km = data.distance_km;
  if (!from_city || !to_city || from_city.length > 100 || to_city.length > 100 ||
      from_city.toLocaleLowerCase("id-ID") === to_city.toLocaleLowerCase("id-ID") ||
      (distance_km !== null && (typeof distance_km !== "number" ||
        !Number.isInteger(distance_km) || distance_km <= 0 || distance_km > 2147483647))) {
    return null;
  }
  if (typeof distance_km !== "number" && distance_km !== null) return null;
  return { from_city, to_city, distance_km };
}
