import locations from "../../../shared/locations.json";

export const provinces = locations.provinces;
export function wardsFor(city: string) { return provinces.find((province) => province.code === city)?.wards ?? []; }
export function isValidLocation(city: string, area: string) { return wardsFor(city).some((ward) => ward.code === area); }
