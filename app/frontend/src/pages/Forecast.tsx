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
import {
    MEDICINES,
    BRANCHES,
    getForecast,
    getHistoricalSales,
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

    const forecasts: ModelForecast[] = useMemo(
        () => getForecast(selectedMedicine, selectedBranch, horizon),
        [selectedMedicine, selectedBranch, horizon]
    );

    const historical = useMemo(
        () => getHistoricalSales(selectedMedicine, selectedBranch, 60),
        [selectedMedicine, selectedBranch]
    );

    // Combine historical + forecast for the main chart
    const chartData = useMemo(() => {
        const histData = historical.slice(-30).map((h) => ({
            date: h.date,
            actual: h.sales,
            Prophet: null as number | null,
            LSTM: null as number | null,
            "Moving Average": null as number | null,
            prophetUpper: null as number | null,
            prophetLower: null as number | null,
        }));

        const forecastData = forecasts[0].forecasts.map((_, i) => ({
            date: forecasts[0].forecasts[i].date,
            actual: null as number | null,
            Prophet: forecasts[0].forecasts[i].predicted,
            LSTM: forecasts[1].forecasts[i].predicted,
            "Moving Average": forecasts[2].forecasts[i].predicted,
            prophetUpper: forecasts[0].forecasts[i].upper,
            prophetLower: forecasts[0].forecasts[i].lower,
        }));

        return [...histData, ...forecastData];
    }, [historical, forecasts]);

    // Find best model
    const bestModel = forecasts.reduce((best, curr) =>
        curr.metrics.mape < best.metrics.mape ? curr : best
    );

    // Model comparison data for bar chart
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
                            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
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
                            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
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
                            className="w-full accent-blue-500 mt-1"
                        />
                        <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                            <span>7 days</span>
                            <span>90 days</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Forecast Chart */}
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h3 className="text-sm font-semibold text-white">
                            Historical Sales & Multi-Model Forecast
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Last 30 days actual + {horizon}-day forecast with confidence interval
                        </p>
                    </div>
                    <div className="flex gap-2">
                        {forecasts.map((f) => (
                            <button
                                key={f.model}
                                onClick={() => setSelectedModel(selectedModel === f.model ? null : f.model)}
                                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${selectedModel === f.model || !selectedModel
                                    ? "border-gray-600 text-white"
                                    : "border-gray-700/50 text-gray-500"
                                    }`}
                                style={{
                                    backgroundColor:
                                        selectedModel === f.model || !selectedModel
                                            ? MODEL_COLORS[f.model] + "20"
                                            : "transparent",
                                }}
                            >
                                {f.model}
                            </button>
                        ))}
                    </div>
                </div>
                <ResponsiveContainer width="100%" height={350}>
                    <AreaChart data={chartData}>
                        <defs>
                            <linearGradient id="prophetCI" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.15} />
                                <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis
                            dataKey="date"
                            tick={{ fontSize: 10, fill: "#6B7280" }}
                            tickFormatter={(v) => v.slice(5)}
                            axisLine={{ stroke: "#374151" }}
                        />
                        <YAxis tick={{ fontSize: 10, fill: "#6B7280" }} axisLine={{ stroke: "#374151" }} />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: "#1F2937",
                                border: "1px solid #374151",
                                borderRadius: "8px",
                                fontSize: "12px",
                                color: "#F9FAFB",
                            }}
                        />
                        {/* Confidence Interval */}
                        {(!selectedModel || selectedModel === "Prophet") && (
                            <>
                                <Area
                                    type="monotone"
                                    dataKey="prophetUpper"
                                    stroke="none"
                                    fill="url(#prophetCI)"
                                    fillOpacity={1}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="prophetLower"
                                    stroke="none"
                                    fill="#111827"
                                    fillOpacity={1}
                                />
                            </>
                        )}
                        {/* Actual */}
                        <Line
                            type="monotone"
                            dataKey="actual"
                            stroke="#9CA3AF"
                            strokeWidth={2}
                            dot={false}
                            name="Actual Sales"
                            connectNulls={false}
                        />
                        {/* Model Lines */}
                        {forecasts.map((f) =>
                            !selectedModel || selectedModel === f.model ? (
                                <Line
                                    key={f.model}
                                    type="monotone"
                                    dataKey={f.model}
                                    stroke={MODEL_COLORS[f.model]}
                                    strokeWidth={2}
                                    dot={false}
                                    strokeDasharray={f.model === "Moving Average" ? "5 5" : undefined}
                                    connectNulls={false}
                                />
                            ) : null
                        )}
                        <Legend
                            wrapperStyle={{ fontSize: "11px", color: "#9CA3AF" }}
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            {/* Metrics & Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Model Metrics */}
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <Target className="w-4 h-4 text-blue-400" />
                        <h3 className="text-sm font-semibold text-white">Model Performance Metrics</h3>
                    </div>
                    <div className="space-y-4">
                        {forecasts.map((f) => (
                            <div key={f.model}>
                                <div className="flex items-center gap-2 mb-2">
                                    <div
                                        className="w-3 h-3 rounded-full"
                                        style={{ backgroundColor: MODEL_COLORS[f.model] }}
                                    />
                                    <span className="text-xs font-semibold text-gray-200">{f.model}</span>
                                    {f.model === bestModel.model && (
                                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-medium">
                                            Recommended
                                        </span>
                                    )}
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    <MetricCard
                                        label="MAPE"
                                        value={f.metrics.mape}
                                        unit="%"
                                        best={f.model === bestModel.model}
                                    />
                                    <MetricCard
                                        label="RMSE"
                                        value={f.metrics.rmse}
                                        unit="units"
                                        best={f.model === bestModel.model}
                                    />
                                    <MetricCard
                                        label="MAE"
                                        value={f.metrics.mae}
                                        unit="units"
                                        best={f.model === bestModel.model}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Comparison Bar Chart */}
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <BarChart3 className="w-4 h-4 text-blue-400" />
                        <h3 className="text-sm font-semibold text-white">Model Comparison</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={comparisonData} barGap={4}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                            <XAxis
                                dataKey="model"
                                tick={{ fontSize: 11, fill: "#9CA3AF" }}
                                axisLine={{ stroke: "#374151" }}
                            />
                            <YAxis tick={{ fontSize: 10, fill: "#6B7280" }} axisLine={{ stroke: "#374151" }} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: "#1F2937",
                                    border: "1px solid #374151",
                                    borderRadius: "8px",
                                    fontSize: "12px",
                                    color: "#F9FAFB",
                                }}
                            />
                            <Legend wrapperStyle={{ fontSize: "11px" }} />
                            <Bar dataKey="MAPE" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="RMSE" fill="#10B981" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="MAE" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>

                    {/* Best Model Summary */}
                    <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                        <div className="flex items-center gap-2">
                            <Layers className="w-4 h-4 text-emerald-400" />
                            <span className="text-xs font-semibold text-emerald-400">AI Recommendation</span>
                        </div>
                        <p className="text-xs text-gray-300 mt-1.5 leading-relaxed">
                            <strong>{bestModel.model}</strong> achieves the best performance with{" "}
                            <strong>{bestModel.metrics.mape.toFixed(2)}% MAPE</strong>. Recommended for production
                            deployment for{" "}
                            {MEDICINES.find((m) => m.id === selectedMedicine)?.name || "this medicine"} at{" "}
                            {BRANCHES.find((b) => b.id === selectedBranch)?.name || "this branch"}.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}