import {
    Activity,
    Package,
    Truck,
    AlertTriangle,
    TrendingUp,
    DollarSign,
    ArrowUpRight,
    ArrowDownRight,
    RefreshCw,
    CheckCircle2,
    Clock,
    Zap,
    Brain,
} from "lucide-react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from "recharts";
import {
    getKPIs,
    getDemandTrend,
    getInventoryHealthSummary,
    getAlerts,
    getAgentStatuses,
    type KPIData,
    type Alert,
    type AgentStatus,
} from "@/lib/data";

const HERO_IMG = "https://mgx-backend-cdn.metadl.com/generate/images/997704/2026-03-01/173c5887-2e72-442b-81d9-e2b97bf36087.png";
const AI_IMG = "https://mgx-backend-cdn.metadl.com/generate/images/997704/2026-03-01/2f50dce4-686d-4563-aff3-8a92b102612b.png";

function KPICard({
    title,
    value,
    subtitle,
    icon: Icon,
    trend,
    trendUp,
    accentColor,
}: {
    title: string;
    value: string | number;
    subtitle: string;
    icon: React.ElementType;
    trend: string;
    trendUp: boolean;
    accentColor: string;
}) {
    return (
        <div className="relative bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5 overflow-hidden group hover:border-gray-600/50 transition-all duration-300">
            <div className={`absolute left-0 top-0 bottom-0 w-1 ${accentColor}`} />
            <div className="flex items-start justify-between">
                <div className="space-y-1">
                    <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">{title}</p>
                    <p className="text-2xl font-bold text-white">{value}</p>
                    <p className="text-xs text-gray-500">{subtitle}</p>
                </div>
                <div className={`p-2.5 rounded-lg bg-gray-700/50`}>
                    <Icon className="w-5 h-5 text-gray-300" />
                </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
                {trendUp ? (
                    <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                    <ArrowDownRight className="w-3.5 h-3.5 text-red-400" />
                )}
                <span className={`text-xs font-medium ${trendUp ? "text-emerald-400" : "text-red-400"}`}>
                    {trend}
                </span>
                <span className="text-xs text-gray-500">vs last week</span>
            </div>
        </div>
    );
}

function AlertItem({ alert }: { alert: Alert }) {
    const severityConfig = {
        critical: { color: "border-red-500 bg-red-500/10", badge: "bg-red-500/20 text-red-400", dot: "bg-red-500" },
        warning: { color: "border-amber-500 bg-amber-500/10", badge: "bg-amber-500/20 text-amber-400", dot: "bg-amber-500" },
        info: { color: "border-blue-500 bg-blue-500/10", badge: "bg-blue-500/20 text-blue-400", dot: "bg-blue-500" },
    };
    const config = severityConfig[alert.severity];

    return (
        <div className={`border-l-2 ${config.color} rounded-r-lg px-3 py-2.5`}>
            <div className="flex items-center gap-2 mb-1">
                <div className={`w-1.5 h-1.5 rounded-full ${config.dot} ${!alert.resolved ? "animate-pulse" : ""}`} />
                <span className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded ${config.badge}`}>
                    {alert.severity}
                </span>
                <span className="text-[10px] text-gray-500 ml-auto">
                    {new Date(alert.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
            </div>
            <p className="text-xs text-gray-200 font-medium leading-relaxed">{alert.title}</p>
        </div>
    );
}

function AgentCard({ agent }: { agent: AgentStatus }) {
    const statusConfig = {
        idle: { color: "text-gray-400", bg: "bg-gray-500/20", icon: Clock },
        running: { color: "text-blue-400", bg: "bg-blue-500/20", icon: RefreshCw },
        completed: { color: "text-emerald-400", bg: "bg-emerald-500/20", icon: CheckCircle2 },
        error: { color: "text-red-400", bg: "bg-red-500/20", icon: AlertTriangle },
    };
    const config = statusConfig[agent.status];
    const StatusIcon = config.icon;

    return (
        <div className="bg-gray-800/40 border border-gray-700/40 rounded-lg p-3 hover:border-gray-600/50 transition-all">
            <div className="flex items-center gap-2 mb-2">
                <Brain className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-semibold text-gray-200 truncate">{agent.name}</span>
            </div>
            <div className="flex items-center justify-between">
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full ${config.bg}`}>
                    <StatusIcon className={`w-3 h-3 ${config.color} ${agent.status === "running" ? "animate-spin" : ""}`} />
                    <span className={`text-[10px] font-medium capitalize ${config.color}`}>{agent.status}</span>
                </div>
                <span className="text-[10px] text-gray-500">{agent.executionTime}s</span>
            </div>
        </div>
    );
}

export default function Dashboard() {
    const kpis: KPIData = getKPIs();
    const demandTrend = getDemandTrend(30);
    const inventoryHealth = getInventoryHealthSummary();
    const alerts = getAlerts().filter((a) => !a.resolved).slice(0, 5);
    const agents = getAgentStatuses();

    return (
        <div className="space-y-6">
            {/* Hero Banner */}
            <div className="relative rounded-2xl overflow-hidden h-48">
                <img
                    src={HERO_IMG}
                    alt="Pharmaceutical Supply Chain"
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-gray-900/90 via-gray-900/70 to-transparent" />
                <div className="absolute inset-0 flex items-center px-8">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-2">
                            Supply Chain Command Center
                        </h1>
                        <p className="text-gray-300 text-sm max-w-lg">
                            AI-powered pharmaceutical logistics optimization with real-time monitoring,
                            predictive analytics, and autonomous agent collaboration.
                        </p>
                        <div className="flex items-center gap-2 mt-3">
                            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30">
                                <Zap className="w-3 h-3 text-emerald-400" />
                                <span className="text-xs text-emerald-400 font-medium">4 AI Agents Active</span>
                            </div>
                            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-500/30">
                                <Activity className="w-3 h-3 text-blue-400" />
                                <span className="text-xs text-blue-400 font-medium">System Healthy</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KPICard
                    title="Forecast Accuracy"
                    value={`${kpis.avgForecastAccuracy}%`}
                    subtitle="Across all models"
                    icon={TrendingUp}
                    trend="+1.2%"
                    trendUp={true}
                    accentColor="bg-blue-500"
                />
                <KPICard
                    title="Active Alerts"
                    value={kpis.activeAlerts}
                    subtitle={`${kpis.pendingTransfers} transfers pending`}
                    icon={AlertTriangle}
                    trend="-3 alerts"
                    trendUp={true}
                    accentColor="bg-amber-500"
                />
                <KPICard
                    title="Delivery Efficiency"
                    value={`${kpis.deliveryEfficiency}%`}
                    subtitle={`${kpis.routesOptimized} routes optimized`}
                    icon={Truck}
                    trend="+2.3%"
                    trendUp={true}
                    accentColor="bg-emerald-500"
                />
                <KPICard
                    title="Inventory Value"
                    value={`₹${(kpis.totalInventoryValue / 1000000).toFixed(1)}M`}
                    subtitle={`${kpis.totalMedicines} medicines, ${kpis.totalBranches} branches`}
                    icon={DollarSign}
                    trend="+₹120K"
                    trendUp={false}
                    accentColor="bg-indigo-500"
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Demand Trend */}
                <div className="lg:col-span-2 bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-semibold text-white">Demand vs Forecast Trend</h3>
                            <p className="text-xs text-gray-500 mt-0.5">Last 30 days aggregate across all branches</p>
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                            <div className="flex items-center gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                                <span className="text-gray-400">Actual</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                                <span className="text-gray-400">Forecast</span>
                            </div>
                        </div>
                    </div>
                    <ResponsiveContainer width="100%" height={240}>
                        <AreaChart data={demandTrend}>
                            <defs>
                                <linearGradient id="demandGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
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
                            <Area type="monotone" dataKey="demand" stroke="#3B82F6" fill="url(#demandGrad)" strokeWidth={2} />
                            <Area type="monotone" dataKey="forecast" stroke="#10B981" fill="url(#forecastGrad)" strokeWidth={2} strokeDasharray="5 5" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                {/* Inventory Health */}
                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5">
                    <h3 className="text-sm font-semibold text-white mb-1">Inventory Health</h3>
                    <p className="text-xs text-gray-500 mb-4">Distribution across all branches</p>
                    <ResponsiveContainer width="100%" height={160}>
                        <PieChart>
                            <Pie
                                data={inventoryHealth}
                                cx="50%"
                                cy="50%"
                                innerRadius={45}
                                outerRadius={70}
                                dataKey="count"
                                nameKey="status"
                                strokeWidth={2}
                                stroke="#111827"
                            >
                                {inventoryHealth.map((entry, index) => (
                                    <Cell key={index} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: "#1F2937",
                                    border: "1px solid #374151",
                                    borderRadius: "8px",
                                    fontSize: "12px",
                                    color: "#F9FAFB",
                                }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                        {inventoryHealth.map((item) => (
                            <div key={item.status} className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                                <span className="text-xs text-gray-400">{item.status}</span>
                                <span className="text-xs font-semibold text-gray-200 ml-auto">{item.count}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Bottom Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Agent Status */}
                <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <img src={AI_IMG} alt="AI Agents" className="w-8 h-8 rounded-lg object-cover" />
                        <div>
                            <h3 className="text-sm font-semibold text-white">AI Agent Pipeline</h3>
                            <p className="text-xs text-gray-500">LangGraph orchestrated workflow</p>
                        </div>
                    </div>
                    <div className="space-y-2">
                        {agents.map((agent, i) => (
                            <div key={agent.name}>
                                <AgentCard agent={agent} />
                                {i < agents.length - 1 && (
                                    <div className="flex justify-center py-1">
                                        <div className="w-px h-3 bg-gray-600" />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Recent Alerts */}
                <div className="lg:col-span-2 bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-xl p-5">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-sm font-semibold text-white">Active Alerts</h3>
                            <p className="text-xs text-gray-500 mt-0.5">Requiring immediate attention</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-red-500/20 text-red-400 text-xs font-semibold">
                            {alerts.length} active
                        </span>
                    </div>
                    <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                        {alerts.map((alert) => (
                            <AlertItem key={alert.id} alert={alert} />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}