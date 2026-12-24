// Use the same versioned root catalog as the backend; do not duplicate it.
import locations from "../../../shared/locations.json";

export const locationsVersion = locations.version;
export const provinces = locations.provinces;

export function getWards(city?: string) {
  return provinces.find((province) => province.code === city)?.wards ?? [];
}

export function getLocationLabel(city: string, area: string): string {
  const province = provinces.find((item) => item.code === city);
  const ward = province?.wards.find((item) => item.code === area);
  return [ward?.name, province?.name].filter(Boolean).join(", ") || "Chưa rõ khu vực";
}

export function wardsFor(city: string) { return getWards(city); }
export function isValidLocation(city: string, area: string) { return wardsFor(city).some((ward) => ward.code === area); }
