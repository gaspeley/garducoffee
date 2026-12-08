export interface DirectionsUrlOptions {
  /** Combined "lat,lng" string from 01_Brand_Config (e.g. "-6.902481,107.619123") */
  latLng?: string;
  lat?: number | string;
  lng?: number | string;
  placeId?: string;
  travelMode?: "driving" | "walking" | "bicycling" | "transit";
}

/**
 * Generates a smart Google Maps Directions Deep Link.
 * Automatically opens Google Maps in turn-by-turn navigation mode
 * from the customer's current GPS location directly to the store.
 *
 * Format:
 * https://www.google.com/maps/dir/?api=1&destination={lat},{lng}&destination_place_id={placeId}&travelmode=driving
 */
export function getDirectionsUrl(options: DirectionsUrlOptions): string {
  const {
    latLng,
    lat,
    lng,
    placeId,
    travelMode = "driving",
  } = options;

  let destination = "";

  if (latLng && latLng.includes(",")) {
    const [rawLat, rawLng] = latLng.split(",").map((part) => part.trim());
    destination = `${rawLat},${rawLng}`;
  } else if (lat !== undefined && lng !== undefined) {
    destination = `${String(lat).trim()},${String(lng).trim()}`;
  }

  const baseUrl = "https://www.google.com/maps/dir/?api=1";
  const destinationParam = destination ? `&destination=${destination}` : "";
  const placeIdParam =
    placeId && placeId.trim().length > 0
      ? `&destination_place_id=${encodeURIComponent(placeId.trim())}`
      : "";
  const modeParam = travelMode ? `&travelmode=${encodeURIComponent(travelMode)}` : "";

  return `${baseUrl}${destinationParam}${placeIdParam}${modeParam}`;
}
