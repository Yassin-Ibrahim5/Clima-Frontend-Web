export type Basemap = "osm" | "satellite";

export const BASEMAPS: Record<Basemap, { url: string; attribution: string; maxZoom: number }> = {
    osm: {
        url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
    },
    // Google's tile URL isn't covered by a public licence for third-party sites.
    // For a free alternative use Esri World Imagery:
    // https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}
    satellite: {
        url: "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
        attribution: "Imagery &copy; Google",
        maxZoom: 20,
    },
};
