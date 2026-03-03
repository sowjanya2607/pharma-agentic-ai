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
} from "recharts";
import {
    AlertTriangle,
    Bell,
    Shield,
    Info,
    Search,
    CheckCircle2,
    XCircle,
    Clock,
    Lightbulb,
} from "lucide-react";
import { getAlerts, getAlertTrend, type Alert } from "@/lib/data";

const SEVERITY_CONFIG = {
    critical: {
        icon: XCircle,
        color: "text-red-400",
        bg: "bg-red-500/10",
        border: "border-red-500/40",
        badge: "bg-red-500/20 text-red-400",
        dot: "bg-red-500",
    },
    warning: {
        icon: AlertTriangle,
        color: "text-amber-400",
        bg: "bg-amber-500/10",
        border: "border-amber-500/40",
        badge: "bg-amber-500/20 text-amber-400",
        dot: "bg-amber-500",
    },
    info: {
        icon: Info,
        color: "text-blue-400",
        bg: "bg-blue-500/10",
        border: "border-blue-500/40",
        badge: "bg-blue-500/20 text-blue-400",
        dot: "bg-blue-500",
    },
};

function AlertCard({ alert }: { alert: Alert }) {
    const config = SEVERITY_CONFIG[alert.severity];
    const SeverityIcon = config.icon;

    return (
        <div
            className={`border-l-3 ${config.bg} border ${config.border} rounded-r-xl rounded-l p-4 hover:bg-opacity-20 transition-all`}
            style={{ borderLeftWidth: "3px" }}
        >
            <div className="flex items-start gap-3">
                <div className={`p-1.5 rounded-lg ${config.bg} mt-0.5`}>
                    <SeverityIcon className={`w-4 h-4 ${config.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${config.badge}`}
                        >
                            {alert.severity}
                        </span>
                        <span className="text-[10px] text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full">
                            {alert.category}
                        </span>
                        {alert.resolved && (
                            <span className="text-[10px] text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <CheckCircle2 className="w-2.5 h-2.5" /> Resolved
                            </span>
                        )}
                        <span className="text-[10px] text-gray-500 ml-auto flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {new Date(alert.timestamp).toLocaleString([], {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                            })}
                        </span>
                    </div>

                    <h4 className="text-sm font-semibold text-gray-200 mb-1.5">{alert.title}</h4>
                    <p className="text-xs text-gray-400 leading-relaxed mb-3">{alert.message}</p>

                    <div className="bg-gray-900/50 border border-gray-700/40 rounded-lg p-2.5">
                        <div className="flex items-center gap-1.5 mb-1">
                            <Lightbulb className="w-3 h-3 text-amber-400" />
                            <span className="text-[10px] font-semibold text-amber-400 uppercase">
                                Recommended Action
                            </span>
                        </div>
                        <p className="text-xs text-gray-300 leading-relaxed">{alert.mitigation}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function Alerts() {
    const [severityFilter, setSeverityFilter] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [showResolved, setShowResolved] = useState(false);

    const allAlerts = useMemo(() => getAlerts(), []);
    const alertTrend = useMemo(() => getAlertTrend(), []);

    const filteredAlerts = useMemo(() => {
        let items = allAlerts;
        if (!showResolved) {
            items = items.filter((a) => !a.resolved);
        }
        if (severityFilter !== "all") {
            items = items.filter((a) => a.severity === severityFilter);
        }
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            items = items.filter(
                (a) =>
                    a.title.toLowerCase().includes(q) ||
                    a.message.toLowerCase().includes(q) ||
                    a.category.toLowerCase().includes(q)
            );
        }
        return items;
    }, [allAlerts, severityFilter, searchQuery, showResolved]);

    const counts = useMemo(() => {
        const c = { critical: 0, warning: 0, info: 0, total: 0, resolved: 0 };
        allAlerts.forEach((a) => {
            c[a.severity]++;
            c.total++;
            if (a.resolved) c.resolved++;
        });
        return c;
    }, [allAlerts]);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <Bell className="w-6 h-6 text-amber-400" />
                    Alert Monitoring Center
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                    Real-time supply chain health monitoring powered by the Monitoring Agent
                </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <button
                    onClick={() => setSeverityFilter("all")}
                    className={`p-3 rounded-xl border transition-all ${severityFilter === "all"
                            ? "bg-gray-700/50 border-gray-500"
                            : "bg-gray-800/50 border-gray-700/50 hover:border-gray-600/50"
                        }`}
                >
                    <p className="text-xs text-gray-400">Total Alerts</p>
                    <p className="text-xl font-bold text-white mt-1">{counts.total}</p>
                </button>
                {(["critical", "warning", "info"] as const).map((sev) => {
                    const config = SEVERITY_CONFIG[sev];
                    return (
                        <button
                            key={sev}
                            onClick={() => setSeverityFilter(severityFilter === sev ? "all" : sev)}
                            className={`p-3 rounded-xl border transition-all ${severityFilter === sev
                                    ? `${config.bg} ${config.border}`
                                    : "bg-gray-800/50 border-gray-700/50 hover:border-gray-600/50"
                                }`}
                        >
                            <p className="text-xs text-gray-400 capitalize">{sev}</p>
                            <p className={`text-xl font-bold mt-1 ${config.color}`}>{counts[sev]}</p>
                        </button>
                    );
                })}
                <button
                    onClick={() => setShowResolved(!showResolved)}
                    className={`p-3 rounded-xl border transition-all ${showResolved
                            ? "bg-emerald-500/10 border-emerald-500/30"
                            : "bg-gray-800/50 border-gray-700/50 hover:border-gray-600/50"
                        }`}
                >
                    <p className="text-xs text-gray-400">Resolved</p>
                    <p className="text-xl font-bold text-emerald-400 mt-1">{counts.resolved}</p>
                </button>
            </div>

            {/* Alert Trend Chart */}
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
                <h3 className="text-sm font-semibold text-white mb-1">Alert Trend (Last 28 Days)</h3>
                <p className="text-xs text-gray-500 mb-4">Daily alert distribution by severity</p>
                <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={alertTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis
                            dataKey="date"
                            tick={{ fontSize: 10, fill: "#6B7280" }}
                            tickFormatter={(v) => v.slice(8)}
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
                        <Bar dataKey="critical" stackId="a" fill="#EF4444" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="warning" stackId="a" fill="#F59E0B" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="info" stackId="a" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            {/* Search & Filter */}
            <div className="flex items-center gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                        type="text"
                        placeholder="Search alerts by title, message, or category..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-800/50 border border-gray-700/50 rounded-xl text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                    />
                </div>
                <span className="text-xs text-gray-500">{filteredAlerts.length} alerts</span>
            </div>

            {/* Alert List */}
            <div className="space-y-3">
                {filteredAlerts.map((alert) => (
                    <AlertCard key={alert.id} alert={alert} />
                ))}
                {filteredAlerts.length === 0 && (
                    <div className="text-center py-12">
                        <Shield className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                        <p className="text-sm text-gray-400">No alerts match your filters</p>
                    </div>
                )}
            </div>
        </div>
    );
}