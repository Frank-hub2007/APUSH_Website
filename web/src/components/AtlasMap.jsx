"use client";

import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import eventsData from "@/data/events.json";
import periodsData from "@/data/periods.json";
import { recordEventFocus } from "@/lib/stats";

const PERIOD_COLOR = Object.fromEntries(
  periodsData.periods.map((p) => [p.num, p.color])
);

function makeIcon(period, active) {
  const color = PERIOD_COLOR[period] || "#10233a";
  return L.divIcon({
    className: "",
    html: `<div class="period-marker ${active ? "is-active" : ""}"><span style="background:${color}"></span></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

// Recenter / fit bounds whenever the filtered set changes.
function FitBounds({ events, selectedId }) {
  const map = useMap();
  useEffect(() => {
    if (!events || events.length === 0) return;
    if (events.length === 1) {
      const e = events[0];
      map.flyTo([e.lat, e.lng], 8, { duration: 0.6 });
      return;
    }
    const bounds = L.latLngBounds(events.map((e) => [e.lat, e.lng]));
    map.flyToBounds(bounds.pad(0.15), { duration: 0.6, maxZoom: 7 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events.map((e) => e.id).join(",")]);

  // Pan to selected event when chosen from outside the map.
  useEffect(() => {
    if (!selectedId) return;
    const e = eventsData.find((x) => x.id === selectedId);
    if (e) map.panTo([e.lat, e.lng], { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return null;
}

export default function AtlasMap({ filtered, selectedId, onSelect }) {
  const markers = useMemo(
    () =>
      filtered.map((e) => ({
        ...e,
        icon: makeIcon(e.period, e.id === selectedId),
      })),
    [filtered, selectedId]
  );

  return (
    <MapContainer
      center={[38.5, -95]}
      zoom={4}
      minZoom={3}
      maxZoom={12}
      scrollWheelZoom={true}
      className="h-full w-full"
      style={{ background: "#e8e6df" }}
      worldCopyJump
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      />
      {markers.map((e) => (
        <Marker
          key={e.id}
          position={[e.lat, e.lng]}
          icon={e.icon}
          eventHandlers={{ click: () => { recordEventFocus(e.id, e.period); onSelect(e.id); } }}
        />
      ))}
      <FitBounds events={filtered} selectedId={selectedId} />
    </MapContainer>
  );
}
