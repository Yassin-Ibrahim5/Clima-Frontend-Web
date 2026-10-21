export interface Governorate {
    id: number;
    /** Unique slug used in every filter param. */
    code: string;
    name_ar: string;
    name_en: string;
    /** Falls back to `name_en`. */
    name_fr: string;
    lat: number | null;
    lon: number | null;
}

export interface ProtectedArea {
    id: number;
    code: string;
    name_ar: string;
    name_en: string;
    name_fr: string;
    designation: string;
    /** IUCN category (I–VI). */
    iucn_category: string;
    area_km2: number | null;
    lat: number | null;
    lon: number | null;
    source: string;
    /** ID used in GeoJSON map files. */
    geojson_id: string;
}
