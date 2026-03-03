import { useState, useMemo } from "react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
    Cell,
} from "recharts";
import {
    Package,
    ArrowRightLeft,
    AlertTriangle,
    Search,
    Filter,
    ChevronDown,
    ChevronUp,
    Sparkles,
} from "lucide-react";
import {
    getInventoryStatus,
    getTransferRecommendations,
    getBranchInventoryComparison,
    type InventoryStatus,
    type TransferRecommendation,
} from "@/lib/data";

const WAREHOUSE_IMG = "https://mgx-backend-cdn.metadl.com/generate/images/997704/2026-03-01/2120f40d-1600-4463-ba59-bdb864a21002.png";

const STATUS_CONFIG = {
    optimal: { label: "Optimal", color: "text-emerald-400", bg: "bg-emerald-500/20", border: "border-emerald-500/30", barColor: "#10B981" },
    overstock: { label: "Overstock", color: "text-blue-400", bg: "bg-blue-500/20", border: "border-blue-500/30", barColor: "#3B82F6" },
    understock: { label: "Understock", color: "text-amber-400", bg: "bg-amber-500/20", border: "border-amber-500/30", barColor: "#F59E0B" },
    critical: { label: "Critical", color: "text-red-400", bg: "bg-red-500/20", border: "border-red-500/30", barColor: "#EF4444" },
};

const PRIORITY_CONFIG = {
    high: { color: "text-red-400", bg: "bg-red-500/20" },
    medium: { color: "text-amber-400", bg: "bg-amber-500/20" },
    low: { color: "text-blue-400", bg: "bg-blue-500/20" },
};

function StockoutBar({ risk }: { risk: number }) {
    const color = risk > 70 ? "bg-red-500" : risk > 40 ? "bg-amber-500" : "bg-emerald-500";
    return (
        <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${risk}%` }} />
            </div>
            <span className="text-xs text-gray-400 w-8 text-right">{Math.round(risk)}%</span>
        </div>
    );
}

export default function Inventory() {
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [sortField, setSortField] = useState<"stockoutRisk" | "currentStock">("stockoutRisk");
    const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
    const [showTransfers, setShowTransfers] = useState(true);

    const allInventory = useMemo(() => getInventoryStatus(), []);
    const transfers = useMemo(() => getTransferRecommendations(), []);
    const branchComparison = useMemo(() => getBranchInventoryComparison(), []);

    const filteredInventory = useMemo(() => {
        let items = allInventory;
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            items = items.filter(
                (i) => i.medicineName.toLowerCase().includes(q) || i.branchName.toLowerCase().includes(q)
            );
        }
        if (statusFilter !== "all") {
            items = items.filter((i) => i.status === statusFilter);
        }
        items.sort((a, b) => {
            const aVal = a[sortField];
            const bVal = b[sortField];
            return sortDir === "desc" ? (bVal as number) - (aVal as number) : (aVal as number) - (bVal as number);
        });
        return items.slice(0, 50); // Show top 50
    }, [allInventory, searchQuery, statusFilter, sortField, sortDir]);

    const statusCounts = useMemo(() => {
        const counts = { optimal: 0, overstock: 0, understock: 0, critical: 0 };
        allInventory.forEach((i) => counts[i.status]++);
        return counts;
    }, [allInventory]);

    const toggleSort = (field: "stockoutRisk" | "currentStock") => {
        if (sortField === field) {
            setSortDir(sortDir === "desc" ? "asc" : "desc");
        } else {
            setSortField(field);
            setSortDir("desc");
        }
    };

    const SortIcon = ({ field }: { field: string }) => {
        if (sortField !== field) return null;
        return sortDir === "desc" ? (
            <ChevronDown className="w-3 h-3 text-blue-400" />
        ) : (
            <ChevronUp className="w-3 h-3 text-blue-400" />
        );
    };

    return (
        <div className="space-y-6">
            {/* Header with image */}
            <div className="relative rounded-2xl overflow-hidden h-36">
                <img src={WAREHOUSE_IMG} alt="Warehouse" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-r from-gray-900/90 via-gray-900/70 to-transparent" />
                <div className="absolute inset-0 flex items-center px-8">
                    <div>
                        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                            <Package className="w-6 h-6 text-blue-400" />
                            Inventory Management
                        </h2>
                        <p className="text-sm text-gray-300 mt-1">
                            AI-powered inventory balancing across {allInventory.length} medicine-branch combinations
                        </p>
                    </div>
                </div>
            </div>

            {/* Status Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(Object.entries(STATUS_CONFIG) as [keyof typeof STATUS_CONFIG, typeof STATUS_CONFIG[keyof typeof STATUS_CONFIG]][]).map(
                    ([key, config]) => (
                        <button
                            key={key}
                            onClick={() => setStatusFilter(statusFilter === key ? "all" : key)}
                            className={`p-3 rounded-xl border transition-all ${statusFilter === key
                                    ? `${config.bg} ${config.border}`
                                    : "bg-gray-800/50 border-gray-700/50 hover:border-gray-600/50"
                                }`}
                        >
                            <p className="text-xs text-gray-400 uppercase tracking-wider">{config.label}</p>
                            <p className={`text-xl font-bold mt-1 ${config.color}`}>{statusCounts[key]}</p>
                        </button>
                    )
                )}
            </div>

            {/* Branch Comparison Chart */}
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-white mb-1">Branch Inventory Comparison</h3>
                <p className="text-xs text-gray-500 mb-4">Current vs optimal inventory levels by branch</p>
                <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={branchComparison} barGap={4}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="branch" tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={{ stroke: "#374151" }} />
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
                        <Bar dataKey="current" name="Current Stock" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="optimal" name="Optimal Level" fill="#6366F1" radius={[4, 4, 0, 0]} opacity={0.4} />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Inventory Table */}
                <div className="lg:col-span-2 bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                        <h3 className="text-sm font-semibold text-white">Inventory Levels</h3>
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                                <input
                                    type="text"
                                    placeholder="Search medicine or branch..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-8 pr-3 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none w-52"
                                />
                            </div>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="bg-gray-900 border border-gray-700 rounded-lg px-2 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                            >
                                <option value="all">All Status</option>
                                <option value="critical">Critical</option>
                                <option value="understock">Understock</option>
                                <option value="optimal">Optimal</option>
                                <option value="overstock">Overstock</option>
                            </select>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead>
                                <tr className="border-b border-gray-700/50">
                                    <th className="text-left py-2 px-2 text-gray-400 font-medium">Medicine</th>
                                    <th className="text-left py-2 px-2 text-gray-400 font-medium">Branch</th>
                                    <th
                                        className="text-right py-2 px-2 text-gray-400 font-medium cursor-pointer hover:text-white"
                                        onClick={() => toggleSort("currentStock")}
                                    >
                                        <span className="flex items-center justify-end gap-1">
                                            Stock <SortIcon field="currentStock" />
                                        </span>
                                    </th>
                                    <th className="text-center py-2 px-2 text-gray-400 font-medium">Status</th>
                                    <th
                                        className="text-left py-2 px-2 text-gray-400 font-medium cursor-pointer hover:text-white min-w-[120px]"
                                        onClick={() => toggleSort("stockoutRisk")}
                                    >
                                        <span className="flex items-center gap-1">
                                            Stockout Risk <SortIcon field="stockoutRisk" />
                                        </span>
                                    </th>
                                    <th className="text-right py-2 px-2 text-gray-400 font-medium">Days Left</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredInventory.map((item, i) => {
                                    const config = STATUS_CONFIG[item.status];
                                    return (
                                        <tr
                                            key={`${item.medicineId}-${item.branchId}-${i}`}
                                            className="border-b border-gray-700/30 hover:bg-gray-700/20 transition-colors"
                                        >
                                            <td className="py-2 px-2 text-gray-200 font-medium">{item.medicineName}</td>
                                            <td className="py-2 px-2 text-gray-400">{item.branchName}</td>
                                            <td className="py-2 px-2 text-right text-gray-200 font-mono">
                                                {item.currentStock.toLocaleString()}
                                            </td>
                                            <td className="py-2 px-2 text-center">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${config.bg} ${config.color} border ${config.border}`}>
                                                    {config.label}
                                                </span>
                                            </td>
                                            <td className="py-2 px-2">
                                                <StockoutBar risk={item.stockoutRisk} />
                                            </td>
                                            <td className="py-2 px-2 text-right text-gray-400 font-mono">
                                                {item.daysUntilStockout !== null ? `${item.daysUntilStockout}d` : "—"}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <p className="text-[10px] text-gray-500 mt-3">
                        Showing {filteredInventory.length} of {allInventory.length} records
                    </p>
                </div>

                {/* Transfer Recommendations */}
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <Sparkles className="w-4 h-4 text-indigo-400" />
                        <h3 className="text-sm font-semibold text-white">AI Transfer Recommendations</h3>
                    </div>
                    <p className="text-xs text-gray-500 mb-4">
                        Generated by Inventory Matching Agent using GPT-4o-mini analysis
                    </p>

                    <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                        {transfers.map((t) => {
                            const pConfig = PRIORITY_CONFIG[t.priority];
                            return (
                                <div
                                    key={t.id}
                                    className="bg-gray-900/50 border border-gray-700/40 rounded-lg p-3 hover:border-gray-600/50 transition-all"
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs font-semibold text-gray-200">{t.medicineName}</span>
                                        <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${pConfig.bg} ${pConfig.color}`}>
                                            {t.priority}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-[10px] text-gray-400 bg-gray-800 px-2 py-0.5 rounded">{t.fromBranch}</span>
                                        <ArrowRightLeft className="w-3 h-3 text-blue-400" />
                                        <span className="text-[10px] text-gray-400 bg-gray-800 px-2 py-0.5 rounded">{t.toBranch}</span>
                                    </div>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xs text-blue-400 font-semibold">{t.quantity} units</span>
                                        <span className="text-[10px] text-emerald-400">Save ₹{t.estimatedSavings}</span>
                                    </div>
                                    <p className="text-[10px] text-gray-500 leading-relaxed">{t.reason}</p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}