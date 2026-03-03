import { useState, useMemo } from "react";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
    AreaChart,
    Area,
    BarChart,
    Bar,
} from "recharts";
import { TrendingUp, BarChart3, Target, Layers } from "lucide-react";

import { forecastDemand } from "@/lib/api";

import {
    MEDICINES,
    BRANCHES,
    type ModelForecast,
} from "@/lib/data";

const MODEL_COLORS: Record<string, string> = {
    Prophet: "#3B82F6",
    LSTM: "#10B981",
    "Moving Average": "#F59E0B",
};

function MetricCard({
    label,
    value,
    unit,
    best,
}: {
    label: string;
    value: number;
    unit: string;
    best?: boolean;
}) {
    return (
        <div className={`bg-gray-800/40 border rounded-lg p-3 ${best ? "border-emerald-500/50" : "border-gray-700/40"}`}>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">{label}</p>
            <div className="flex items-baseline gap-1 mt-1">
                <span className={`text-lg font-bold ${best ? "text-emerald-400" : "text-white"}`}>
                    {value.toFixed(2)}
                </span>
                <span className="text-xs text-gray-500">{unit}</span>
            </div>
            {best && <span className="text-[9px] text-emerald-400 font-medium">★ Best</span>}
        </div>
    );
}

export default function Forecast() {

    const [selectedMedicine, setSelectedMedicine] = useState(MEDICINES[0].id);
    const [selectedBranch, setSelectedBranch] = useState(BRANCHES[0].id);
    const [horizon, setHorizon] = useState(30);
    const [selectedModel, setSelectedModel] = useState<string | null>(null);

    const [forecasts, setForecasts] = useState<ModelForecast[]>([]);
    const [historical, setHistorical] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    async function handleGenerateForecast() {

        try {

            setLoading(true);

            const result = await forecastDemand({
                medicine_id: selectedMedicine,
                branch_id: selectedBranch,
                horizon_days: horizon
            });

            setForecasts(result.forecasts || []);
            setHistorical(result.historical || []);

        } catch (error) {

            console.error("Forecast error:", error);

        } finally {

            setLoading(false);

        }

    }

    const chartData = useMemo(() => {

        if (forecasts.length === 0) return [];

        const histData = historical.slice(-30).map((h: any) => ({
            date: h.date,
            actual: h.sales,
            Prophet: null,
            LSTM: null,
            "Moving Average": null,
            prophetUpper: null,
            prophetLower: null,
        }));

        const forecastData = forecasts[0].forecasts.map((_: any, i: number) => ({
            date: forecasts[0].forecasts[i].date,
            actual: null,
            Prophet: forecasts[0].forecasts[i].predicted,
            LSTM: forecasts[1]?.forecasts[i]?.predicted,
            "Moving Average": forecasts[2]?.forecasts[i]?.predicted,
            prophetUpper: forecasts[0].forecasts[i].upper,
            prophetLower: forecasts[0].forecasts[i].lower,
        }));

        return [...histData, ...forecastData];

    }, [historical, forecasts]);

    const bestModel = useMemo(() => {

        if (forecasts.length === 0) return null;

        return forecasts.reduce((best, curr) =>
            curr.metrics.mape < best.metrics.mape ? curr : best
        );

    }, [forecasts]);

    const comparisonData = forecasts.map((f) => ({
        model: f.model,
        MAPE: parseFloat(f.metrics.mape.toFixed(2)),
        RMSE: parseFloat(f.metrics.rmse.toFixed(2)),
        MAE: parseFloat(f.metrics.mae.toFixed(2)),
    }));

    return (
        <div className="space-y-6">

            {/* Header */}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                <div>

                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                        <TrendingUp className="w-6 h-6 text-blue-400" />
                        Demand Forecasting
                    </h2>

                    <p className="text-sm text-gray-400 mt-1">
                        Multi-model pharmaceutical demand prediction with Prophet, LSTM, and Moving Average
                    </p>

                </div>

            </div>

            {/* Controls */}

            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                    <div>

                        <label className="text-xs text-gray-400 font-medium mb-1.5 block">Medicine</label>

                        <select
                            value={selectedMedicine}
                            onChange={(e) => setSelectedMedicine(e.target.value)}
                            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
                        >

                            {MEDICINES.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.name}
                                </option>
                            ))}

                        </select>

                    </div>

                    <div>

                        <label className="text-xs text-gray-400 font-medium mb-1.5 block">Branch</label>

                        <select
                            value={selectedBranch}
                            onChange={(e) => setSelectedBranch(e.target.value)}
                            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
                        >

                            {BRANCHES.map((b) => (
                                <option key={b.id} value={b.id}>
                                    {b.name} ({b.city})
                                </option>
                            ))}

                        </select>

                    </div>

                    <div>

                        <label className="text-xs text-gray-400 font-medium mb-1.5 block">
                            Forecast Horizon: {horizon} days
                        </label>

                        <input
                            type="range"
                            min={7}
                            max={90}
                            value={horizon}
                            onChange={(e) => setHorizon(Number(e.target.value))}
                            className="w-full accent-blue-500"
                        />

                    </div>

                </div>

                <button
                    onClick={handleGenerateForecast}
                    className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium"
                >
                    {loading ? "Generating Forecast..." : "Generate Forecast"}
                </button>

            </div>

            {/* Forecast Chart */}

            {forecasts.length > 0 && (

                <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">

                    <ResponsiveContainer width="100%" height={350}>

                        <AreaChart data={chartData}>

                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />

                            <XAxis dataKey="date" />

                            <YAxis />

                            <Tooltip />

                            <Legend />

                            <Line type="monotone" dataKey="actual" stroke="#9CA3AF" />

                            <Line type="monotone" dataKey="Prophet" stroke="#3B82F6" />

                            <Line type="monotone" dataKey="LSTM" stroke="#10B981" />

                            <Line type="monotone" dataKey="Moving Average" stroke="#F59E0B" />

                        </AreaChart>

                    </ResponsiveContainer>

                </div>

            )}

        </div>
    );
}