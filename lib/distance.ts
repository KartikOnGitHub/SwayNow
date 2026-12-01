/**
 * Haversine formula — returns distance in kilometres between two coordinates.
 */
export function getDistanceKm(
    lat1: number, lon1: number,
    lat2: number, lon2: number
): number {
    const R = 6371; // Earth radius in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number) {
    return (deg * Math.PI) / 180;
}

/**
 * Formats a km distance into a readable string.
 * Post locations are snapped to a ~250 m grid, so very short distances are
 * shown as a range instead of a falsely precise number.
 * < 0.3 km → "< 300 m away"
 * < 1 km   → "600 m away"
 * >= 1 km  → "2.4 km away"
 */
export function formatDistance(km: number): string {
    if (km < 0.3) return "< 300 m away";
    if (km < 0.95) return `${Math.round(km * 10) * 100} m away`;
    return `${km.toFixed(1)} km away`;
}

/**
 * Snaps a coordinate to a grid of 1/400 degree (~280 m north-south,
 * ~170 m east-west in Berlin). Posts store this instead of the poster's
 * exact GPS position, so nobody can pinpoint where someone lives.
 */
export function fuzzCoord(value: number): number {
    return Math.round(value * 400) / 400;
}
