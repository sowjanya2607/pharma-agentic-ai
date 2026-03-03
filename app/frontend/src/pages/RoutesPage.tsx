import { useMemo, useEffect, useRef } from "react";
import {
    Truck,
    MapPin,
    Clock,
    Fuel,
    Leaf,
    DollarSign,
    Route,
} from "lucide-react";
import { getOptimizedRoutes, type DeliveryRoute } from "@/lib/data";

const TRUCK_IMG = "https://mgx-backend-cdn.metadl.com/generate/images/997704/2026-03-01/ddf61c54-7e73-49d3-8b09-ecec9b5fbe54.png";

function MetricCard({
    icon: Icon,
    label,
    value,
    subtitle,
    color,
}: {
    icon: React.ElementType;
    label: string;
    value: string;
    subtitle: string;
    color: string;
}) {
    return (
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
                <div className={`p-2 rounded-lg ${color}`}>
                    <Icon className="w-4 h-4 text-white" />
                </div>
                <span className="text-xs text-gray-400 font-medium">{label}</span>
            </div>
            <p className="text-xl font-bold text-white">{value}</p>
            <p className="text-[10px] text-gray-500 mt-0.5">{subtitle}</p>
        </div>
    );
}

function LeafletMap({ routes }: { routes: DeliveryRoute[] }) {
    const mapRef = useRef<HTMLDivElement>(null);
    const mapInstanceRef = useRef<unknown>(null);

    useEffect(() => {
        if (!mapRef.current || mapInstanceRef.current) return;

        // Dynamically load Leaflet
        const loadLeaflet = async () => {
            // Add CSS
            if (!document.querySelector('link[href*="leaflet"]')) {
                const link = document.createElement("link");
                link.rel = "stylesheet";
                link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
                document.head.appendChild(link);
            }

            // Add JS
            if (!(window as Record<string, unknown>).L) {
                await new Promise<void>((resolve) => {
                    const script = document.createElement("script");
                    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
                    script.onload = () => resolve();
                    document.head.appendChild(script);
                });
            }

            // Wait a tick for L to be available
            await new Promise((r) => setTimeout(r, 100));

            const L = (window as Record<string, unknown>).L as {
                map: (el: HTMLElement, opts: Record<string, unknown>) => Record<string, unknown>;
                tileLayer: (url: string, opts: Record<string, unknown>) => Record<string, unknown>;
                circleMarker: (latlng: [number, number], opts: Record<string, unknown>) => Record<string, unknown>;
                polyline: (latlngs: [number, number][], opts: Record<string, unknown>) => Record<string, unknown>;
                divIcon: (opts: Record<string, unknown>) => unknown;
                marker: (latlng: [number, number], opts: Record<string, unknown>) => Record<string, unknown>;
            };

            if (!L || !mapRef.current) return;

            const map = L.map(mapRef.current, {
                center: [20.5937, 78.9629] as unknown as Record<string, unknown>,
                zoom: 5,
                zoomControl: true,
                attributionControl: false,
            } as Record<string, unknown>);

            L.tileLayer("/images/Map.jpg", {
                maxZoom: 19,
            }).addTo(map as Record<string, unknown>);

            // Draw routes
            routes.forEach((route) => {
                const coords = route.stops.map(
                    (s) => [s.lat, s.lng] as [number, number]
                );

                // Draw polyline
                L.polyline(coords, {
                    color: route.color,
                    weight: 3,
                    opacity: 0.8,
                    dashArray: "10 5",
                }).addTo(map as Record<string, unknown>);

                // Draw markers
                route.stops.forEach((stop) => {
                    const isDepot = stop.sequence === 0;
                    const isReturn = stop.branchName.includes("Return");

                    if (isReturn) return;

                    if (isDepot) {
                        const icon = L.divIcon({
                            className: "custom-marker",
                            html: `<div style="width:24px;height:24px;background:${route.color};border:3px solid white;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.5)">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
              </div>`,
                            iconSize: [24, 24] as unknown as Record<string, unknown>,
                            iconAnchor: [12, 12] as unknown as Record<string, unknown>,
                        });
                        const marker = L.marker([stop.lat, stop.lng] as [number, number], { icon } as Record<string, unknown>);
                        (marker as Record<string, unknown> & { bindPopup: (html: string) => unknown; addTo: (map: unknown) => unknown }).bindPopup(
                            `<div style="font-size:12px;font-weight:bold;color:#333">${stop.branchName}</div><div style="font-size:11px;color:#666">Depot - ${route.vehicleName}</div>`
                        );
                        (marker as Record<string, unknown> & { addTo: (map: unknown) => unknown }).addTo(map);
                    } else {
                        const marker = L.circleMarker([stop.lat, stop.lng] as [number, number], {
                            radius: 8,
                            fillColor: route.color,
                            color: "#fff",
                            weight: 2,
                            opacity: 1,
                            fillOpacity: 0.9,
                        });
                        (marker as Record<string, unknown> & { bindPopup: (html: string) => unknown; addTo: (map: unknown) => unknown }).bindPopup(
                            `<div style="font-size:12px;font-weight:bold;color:#333">${stop.branchName}</div>
               <div style="font-size:11px;color:#666">Stop #${stop.sequence} • Demand: ${stop.demand} units</div>
               <div style="font-size:11px;color:#666">${route.vehicleName}</div>`
                        );
                        (marker as Record<string, unknown> & { addTo: (map: unknown) => unknown }).addTo(map);
                    }
                });
            });

            mapInstanceRef.current = map;
        };

        loadLeaflet();

        return () => {
            if (mapInstanceRef.current) {
                (mapInstanceRef.current as Record<string, unknown> & { remove: () => void }).remove();
                mapInstanceRef.current = null;
            }
        };
    }, [routes]);

    return <div ref={mapRef} className="w-full h-full rounded-xl" style={{ minHeight: "400px" }} />;
}

export default function RoutesPage() {
    const result = useMemo(() => getOptimizedRoutes(), []);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="relative rounded-2xl overflow-hidden h-36">
                <img src={TRUCK_IMG} alt="Delivery" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-gray-900/90 via-gray-900/70 to-transparent" />
                <div className="absolute inset-0 flex items-center px-8">
                    <div>
                        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                            <Route className="w-6 h-6 text-blue-400" />
                            Route Optimization
                        </h2>
                        <p className="text-sm text-gray-300 mt-1">
                            Vehicle routing solved with Google OR-Tools algorithm • {result.vehiclesUsed} vehicles deployed
                        </p>
                    </div>
                </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <MetricCard
                    icon={Truck}
                    label="Vehicles"
                    value={String(result.vehiclesUsed)}
                    subtitle="Active fleet"
                    color="bg-blue-600"
                />
                <MetricCard
                    icon={MapPin}
                    label="Total Distance"
                    value={`${result.totalDistance} km`}
                    subtitle="All routes combined"
                    color="bg-indigo-600"
                />
                <MetricCard
                    icon={Clock}
                    label="Avg Time"
                    value={`${Math.round(result.routes.reduce((s, r) => s + r.totalTime, 0) / result.routes.length)} min`}
                    subtitle="Per route"
                    color="bg-purple-600"
                />
                <MetricCard
                    icon={DollarSign}
                    label="Total Cost"
                    value={`₹${result.totalCost.toLocaleString()}`}
                    subtitle="Fuel + operations"
                    color="bg-amber-600"
                />
                <MetricCard
                    icon={Fuel}
                    label="Cost Savings"
                    value={`₹${result.costSavings.toLocaleString()}`}
                    subtitle="23% optimization"
                    color="bg-emerald-600"
                />
                <MetricCard
                    icon={Leaf}
                    label="Carbon Saved"
                    value={`${result.carbonSaved} kg`}
                    subtitle="CO₂ reduction"
                    color="bg-green-600"
                />
            </div>

            {/* Map & Route Details */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Map */}
                <div className="lg:col-span-2 bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
                    <h3 className="text-sm font-semibold text-white mb-3">Delivery Route Map</h3>
                    <LeafletMap routes={result.routes} />
                    <div className="flex flex-wrap gap-3 mt-3">
                        {result.routes.map((r) => (
                            <div key={r.vehicleId} className="flex items-center gap-1.5">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: r.color }} />
                                <span className="text-xs text-gray-400">{r.vehicleName}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Route Details */}
                <div className="space-y-3">
                    {result.routes.map((route) => (
                        <div
                            key={route.vehicleId}
                            className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4"
                        >
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: route.color }} />
                                <span className="text-xs font-semibold text-white">{route.vehicleName}</span>
                            </div>

                            <div className="grid grid-cols-3 gap-2 mb-3">
                                <div className="text-center">
                                    <p className="text-lg font-bold text-white">{route.totalDistance}</p>
                                    <p className="text-[10px] text-gray-500">km</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-lg font-bold text-white">{route.totalTime}</p>
                                    <p className="text-[10px] text-gray-500">min</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-lg font-bold text-white">{route.totalDemand}</p>
                                    <p className="text-[10px] text-gray-500">units</p>
                                </div>
                            </div>

                            {/* Stops */}
                            <div className="space-y-1">
                                {route.stops
                                    .filter((s) => !s.branchName.includes("Return"))
                                    .map((stop, i) => (
                                        <div key={i} className="flex items-center gap-2">
                                            <div className="flex flex-col items-center">
                                                <div
                                                    className="w-2 h-2 rounded-full"
                                                    style={{ backgroundColor: route.color }}
                                                />
                                                {i < route.stops.filter((s) => !s.branchName.includes("Return")).length - 1 && (
                                                    <div className="w-px h-4 bg-gray-700" />
                                                )}
                                            </div>
                                            <div className="flex-1 flex items-center justify-between">
                                                <span className="text-[10px] text-gray-300">{stop.branchName}</span>
                                                {stop.demand > 0 && (
                                                    <span className="text-[10px] text-gray-500">{stop.demand} units</span>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}