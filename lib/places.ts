// Buildings with their own board. A person picks their building once
// (onboarding or profile). Plans posted "to the building" show on that board
// for everyone who lives there, wherever they are right now.
//
// To add a building: add an entry here. Keep ids short and stable,
// they are stored on profiles, plans and free statuses.

export interface Place {
    id: string;
    name: string;      // short name used in headings: "Sewanstraße"
    longName: string;  // full name used in pickers
}

export const PLACES: Place[] = [
    { id: "sewanstrasse", name: "Sewanstraße", longName: "Wohnheim Sewanstraße, Lichtenberg" },
];

export function getPlace(id: string | null | undefined): Place | null {
    if (!id) return null;
    return PLACES.find((p) => p.id === id) ?? null;
}
