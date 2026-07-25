"use client";

import { useEffect, useMemo, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import periodsData from "@/data/periods.json";
import { recordEventFocus } from "@/lib/stats";

const PERIOD_COLOR = Object.fromEntries(periodsData.periods.map((p) => [p.num, p.color]));

function makeIcon(period, active) {
  const color = PERIOD_COLOR[period] || "#10233a";
  return L.divIcon({
    className: "",
    html: `<div class="period-marker ${active ? "is-active" : ""}"><span style="background:${color}"></span></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

// Map camera controller. To avoid the "search yanks the map" problem, the map
// only re-fits on: initial load, a deliberate period change, or an explicit
// "fit results" click. Selecting an event pans gently without changing zoom.
function FitBounds({ events, selectedId, period, fitSignal }) {
  const map = useMap();
  const firstRun = useRef(true);
  const prevPeriod = useRef(period);

  const fitTo = (evs) => {
    if (!evs || evs.length === 0) return;
    if (evs.length === 1) {
      map.setView([evs[0].lat, evs[0].lng], 5, { animate: true });
      return;
    }
    const bounds = L.latLngBounds(evs.map((e) => [e.lat, e.lng]));
    map.flyToBounds(bounds.pad(0.15), { duration: 0.6, maxZoom: 6 });
  };

  // initial fit, fit on period change, fit on explicit "fit results" button.
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      prevPeriod.current = period;
      fitTo(events);
      return;
    }
    if (period !== prevPeriod.current) {
      prevPeriod.current = period;
      fitTo(events);
      return;
    }
    if (fitSignal > 0) fitTo(events);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, fitSignal]);

  // Gentle pan to the selected event (keeps the user's zoom level).
  useEffect(() => {
    if (!selectedId) return;
    const e = (events || []).find((x) => x.id === selectedId);
    if (e) map.panTo([e.lat, e.lng], { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return null;
}

export default function AtlasMap({ filtered, selectedId, period, fitSignal, onSelect }) {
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
      <FitBounds events={filtered} selectedId={selectedId} period={period} fitSignal={fitSignal} />
    </MapContainer>
  );
}
