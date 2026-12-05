"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

export interface MapVisitedPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  photo: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function VisitedPlacesMap({
  places,
  selectedPlaceId,
  onSelectPlace,
  onOpenPhoto,
}: {
  places: readonly MapVisitedPlace[];
  selectedPlaceId: string;
  onSelectPlace: (id: string) => void;
  onOpenPhoto: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markersLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectPlace);
  const onOpenPhotoRef = useRef(onOpenPhoto);

  useEffect(() => {
    onSelectRef.current = onSelectPlace;
    onOpenPhotoRef.current = onOpenPhoto;
  }, [onSelectPlace, onOpenPhoto]);

  useEffect(() => {
    let active = true;
    const container = containerRef.current;
    if (!container) return;

    import("leaflet").then((L) => {
      if (!active || !containerRef.current || mapRef.current) return;

      const first = places[0];
      const map = L.map(containerRef.current, {
        center: first ? [first.lat, first.lng] : [21.036, 105.842],
        zoom: 13,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.attribution({ prefix: false }).addTo(map);

      L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        }
      ).addTo(map);

      L.control.zoom({ position: "bottomright" }).addTo(map);

      const layer = L.layerGroup().addTo(map);
      mapRef.current = map;
      markersLayerRef.current = layer;

      renderMarkers(L, map, layer, places, selectedPlaceId);
      requestAnimationFrame(() => map.invalidateSize());
    });

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersLayerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    import("leaflet").then((L) => {
      if (!mapRef.current || !markersLayerRef.current) return;
      renderMarkers(L, map, layer, places, selectedPlaceId);
      const selected = places.find((p) => p.id === selectedPlaceId);
      if (selected) {
        map.flyTo([selected.lat, selected.lng], 14, { duration: 0.45 });
      }
    });
  }, [places, selectedPlaceId]);

  function renderMarkers(
    L: typeof import("leaflet"),
    map: import("leaflet").Map,
    layer: import("leaflet").LayerGroup,
    items: readonly MapVisitedPlace[],
    activeId: string
  ) {
    layer.clearLayers();
    items.forEach((place) => {
      const safeName = escapeHtml(place.name);
      const safePhoto = escapeHtml(place.photo);
      const activeClass = place.id === activeId ? "is-active" : "";

      const icon = L.divIcon({
        className: "photo-map-pin-wrapper",
        iconSize: [52, 52],
        iconAnchor: [26, 26],
        html: `<div class="photo-map-pin ${activeClass}"><img src="${safePhoto}" alt="${safeName}" /></div>`,
      });

      const marker = L.marker([place.lat, place.lng], {
        icon,
        title: place.name,
        alt: `Xem ảnh tại ${place.name}`,
      });
      marker.on("add", () => {
        marker
          .getElement()
          ?.setAttribute("aria-label", `Xem ảnh tại ${place.name}`);
      });
      marker.on("click", () => {
        onSelectRef.current(place.id);
        onOpenPhotoRef.current(place.id);
        map.flyTo([place.lat, place.lng], 15, { duration: 0.4 });
      });
      marker.addTo(layer);
    });
  }

  return (
    <div
      ref={containerRef}
      aria-label="Bản đồ ghim ảnh các địa điểm đã đi"
      className="h-[290px] w-full overflow-hidden rounded-[24px] border border-paper-border bg-paper-soft"
    />
  );
}
