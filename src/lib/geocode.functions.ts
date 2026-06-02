import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const UA = "AquaFlow/1.0 (delivery address geocoder)";

export type GeocodeResult = {
  latitude: number;
  longitude: number;
  line1: string;
  city: string;
  state: string;
  postal_code: string;
  display_name: string;
};

function fromNominatim(addr: Record<string, string> | undefined, display_name: string, lat: number, lon: number): GeocodeResult {
  const a = addr ?? {};
  const houseNumber = a.house_number ?? "";
  const road = a.road ?? a.pedestrian ?? a.footway ?? a.path ?? "";
  const line1 = [houseNumber, road].filter(Boolean).join(" ").trim() || display_name.split(",")[0] || "";
  const city = a.city ?? a.town ?? a.village ?? a.hamlet ?? a.suburb ?? a.municipality ?? "";
  return {
    latitude: lat,
    longitude: lon,
    line1,
    city,
    state: a.state ?? a.region ?? "",
    postal_code: a.postcode ?? "",
    display_name,
  };
}

export const forwardGeocode = createServerFn({ method: "POST" })
  .inputValidator(z.object({ query: z.string().min(2).max(200) }).parse)
  .handler(async ({ data }) => {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(data.query)}`;
    const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en" } });
    if (!res.ok) return { results: [] as GeocodeResult[], error: `Geocoding failed (${res.status})` };
    const json = (await res.json()) as Array<{ lat: string; lon: string; display_name: string; address?: Record<string, string> }>;
    return {
      results: json.map((r) => fromNominatim(r.address, r.display_name, parseFloat(r.lat), parseFloat(r.lon))),
      error: null as string | null,
    };
  });

export const reverseGeocode = createServerFn({ method: "POST" })
  .inputValidator(z.object({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) }).parse)
  .handler(async ({ data }) => {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${data.lat}&lon=${data.lon}`;
    const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "en" } });
    if (!res.ok) return { result: null as GeocodeResult | null, error: `Reverse geocoding failed (${res.status})` };
    const json = (await res.json()) as { lat: string; lon: string; display_name: string; address?: Record<string, string> };
    return {
      result: fromNominatim(json.address, json.display_name, parseFloat(json.lat), parseFloat(json.lon)),
      error: null as string | null,
    };
  });
