import { useState, useMemo } from "react";
import {
    Bot,
    Brain,
    Zap,
    Play,
    ArrowRight,
    TrendingUp,
    Package,
    Truck,
    Shield,
    Send,
    Sparkles,
    Activity,
    CheckCircle2,
    Clock,
    RefreshCw,
    AlertTriangle,
} from "lucide-react";
import { getAgentStatuses, SIMULATION_SCENARIOS, type SimulationScenario } from "@/lib/data";

const AI_IMG = "https://mgx-backend-cdn.metadl.com/generate/images/997704/2026-03-01/2f50dce4-686d-4563-aff3-8a92b102612b.png";

interface ChatMessage {
    role: "user" | "assistant";
    content: string;
}

const AGENT_ICONS: Record<string, React.ElementType> = {
    "Forecasting Agent": TrendingUp,
    "Inventory Matching Agent": Package,
    "Route Optimization Agent": Truck,
    "Monitoring Agent": Shield,
};

const AGENT_COLORS: Record<string, string> = {
    "Forecasting Agent": "#3B82F6",
    "Inventory Matching Agent": "#10B981",
    "Route Optimization Agent": "#F59E0B",
    "Monitoring Agent": "#8B5CF6",
};

const IMPACT_CONFIG = {
    low: { color: "text-blue-400", bg: "bg-blue-500/20", border: "border-blue-500/30" },
    medium: { color: "text-amber-400", bg: "bg-amber-500/20", border: "border-amber-500/30" },
    high: { color: "text-orange-400", bg: "bg-orange-500/20", border: "border-orange-500/30" },
    severe: { color: "text-red-400", bg: "bg-red-500/20", border: "border-red-500/30" },
};

const STATUS_ICONS: Record<string, React.ElementType> = {
    idle: Clock,
    running: RefreshCw,
    completed: CheckCircle2,
    error: AlertTriangle,
};

const SAMPLE_RESPONSES: Record<string, string> = {
    demand: `Based on the latest analysis from the Forecasting Agent:\n\n📈 **Top Demand Increases (Last 30 Days):**\n1. **Paracetamol 500mg** — +34% increase across all branches, driven by seasonal flu patterns\n2. **Amoxicillin 250mg** — +28% increase, particularly in North District Hub\n3. **Cetirizine 10mg** — +22% increase due to allergy season onset\n\nThe Inventory Matching Agent has already flagged these for rebalancing. Transfer recommendations have been generated for 3 affected branches.`,
    stockout: `🚨 **Current Stockout Risk Analysis:**\n\nThe Monitoring Agent has identified the following high-risk items:\n- **Amoxicillin 250mg** at East Zone Depot — **2 days** until stockout (23 units remaining)\n- **Metformin 500mg** at Northern Plains Hub — **5 days** until stockout (89 units remaining)\n- **Azithromycin 500mg** at West Coast Facility — **8 days** until stockout (45 units remaining)\n\nEmergency transfers have been recommended by the Inventory Matching Agent.`,
    delivery: `🚛 **Delivery Status Overview:**\n\nThe Route Optimization Agent reports:\n- **3 active routes** currently deployed\n- **Vehicle 2** experiencing 45-minute delay on Delhi-Lucknow route\n- Overall delivery efficiency: **94.7%**\n- Carbon savings from route optimization: **23%**\n\nToday's optimized routes save approximately ₹12,500 compared to standard routing.`,
    default: `I've analyzed your query across all four AI agents:\n\n**Forecasting Agent:** Current demand patterns are within expected seasonal ranges with 96.2% forecast accuracy.\n\n**Inventory Matching Agent:** 5 transfer recommendations are pending across the network.\n\n**Route Optimization Agent:** All delivery routes are optimized with 23% cost savings.\n\n**Monitoring Agent:** 6 active alerts requiring attention, including 2 critical items.\n\nWould you like me to drill down into any specific area?`,
};

function getAIResponse(query: string): string {
    const q = query.toLowerCase();
    if (q.includes("demand") || q.includes("increase") || q.includes("medicine")) return SAMPLE_RESPONSES.demand;
    if (q.includes("stockout") || q.includes("shortage") || q.includes("risk")) return SAMPLE_RESPONSES.stockout;
    if (q.includes("delivery") || q.includes("route") || q.includes("transport")) return SAMPLE_RESPONSES.delivery;
    return SAMPLE_RESPONSES.default;
}

export default function Simulation() {
    const agents = useMemo(() => getAgentStatuses(), []);
    const [activeSimulation, setActiveSimulation] = useState<SimulationScenario | null>(null);
    const [simRunning, setSimRunning] = useState(false);
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
        {
            role: "assistant",
            content: "Hello! I'm your Supply Chain AI Assistant powered by GPT-4o-mini. I can answer questions about demand trends, inventory status, delivery routes, and alerts. Try asking:\n\n• \"Which medicine demand increased this month?\"\n• \"What are the current stockout risks?\"\n• \"How are deliveries performing today?\"",
        },
    ]);
    const [chatInput, setChatInput] = useState("");

    const runSimulation = (scenario: SimulationScenario) => {
        setActiveSimulation(scenario);
        setSimRunning(true);
        setTimeout(() => setSimRunning(false), 3000);
    };

    const sendMessage = () => {
        if (!chatInput.trim()) return;
        const userMsg: ChatMessage = { role: "user", content: chatInput };
        const aiResponse: ChatMessage = { role: "assistant", content: getAIResponse(chatInput) };
        setChatMessages((prev) => [...prev, userMsg, aiResponse]);
        setChatInput("");
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <Bot className="w-6 h-6 text-indigo-400" />
                    AI Agent Workflow & Simulation
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                    LangGraph-orchestrated multi-agent pipeline with disruption simulation engine
                </p>
            </div>

            {/* Agent Pipeline Visualization */}
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-6">
                    <img src={AI_IMG} alt="AI Network" className="w-8 h-8 rounded-lg object-cover" />
                    <div>
                        <h3 className="text-sm font-semibold text-white">Agentic AI Pipeline</h3>
                        <p className="text-xs text-gray-500">LangGraph StateGraph Workflow</p>
                    </div>
                    <div className="ml-auto flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30">
                        <Activity className="w-3 h-3 text-emerald-400" />
                        <span className="text-xs text-emerald-400 font-medium">Pipeline Active</span>
                    </div>
                </div>

                {/* Agent Flow */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-0">
                    {agents.map((agent, i) => {
                        const Icon = AGENT_ICONS[agent.name] || Brain;
                        const color = AGENT_COLORS[agent.name] || "#6366F1";
                        const StatusIcon = STATUS_ICONS[agent.status] || Clock;
                        const isRunning = agent.status === "running";

                        return (
                            <div key={agent.name} className="flex items-center flex-1">
                                <div
                                    className="flex-1 bg-gray-900/60 border border-gray-700/50 rounded-xl p-4 hover:border-gray-600/50 transition-all"
                                    style={{ borderTopColor: color, borderTopWidth: "2px" }}
                                >
                                    <div className="flex items-center gap-2 mb-3">
                                        <div className="p-2 rounded-lg" style={{ backgroundColor: color + "20" }}>
                                            <Icon className="w-4 h-4" style={{ color }} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-gray-200 truncate">{agent.name}</p>
                                            <p className="text-[10px] text-gray-500">
                                                {agent.tasksCompleted} tasks completed
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full" style={{ backgroundColor: color + "15" }}>
                                            <StatusIcon
                                                className={`w-3 h-3 ${isRunning ? "animate-spin" : ""}`}
                                                style={{ color }}
                                            />
                                            <span className="text-[10px] font-medium capitalize" style={{ color }}>
                                                {agent.status}
                                            </span>
                                        </div>
                                        <span className="text-[10px] text-gray-500">{agent.executionTime}s</span>
                                    </div>
                                </div>

                                {i < agents.length - 1 && (
                                    <div className="hidden sm:flex items-center px-2">
                                        <ArrowRight className="w-4 h-4 text-gray-600" />
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Pipeline Summary */}
                <div className="mt-4 p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-lg">
                    <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-indigo-400" />
                        <span className="text-xs font-semibold text-indigo-400">Pipeline Execution Summary</span>
                    </div>
                    <p className="text-xs text-gray-300 mt-1.5 leading-relaxed">
                        Total execution time: <strong>{agents.reduce((s, a) => s + a.executionTime, 0).toFixed(1)}s</strong> •
                        Tasks completed: <strong>{agents.reduce((s, a) => s + a.tasksCompleted, 0)}</strong> •
                        Pipeline status: <strong className="text-emerald-400">Healthy</strong> •
                        Next scheduled run: <strong>08:30 IST</strong>
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Disruption Simulation */}
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
                    <div className="flex items-center gap-2 mb-4">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <h3 className="text-sm font-semibold text-white">Supply Chain Disruption Simulator</h3>
                    </div>
                    <p className="text-xs text-gray-500 mb-4">
                        Simulate real-world disruptions and analyze impact on supply chain operations
                    </p>

                    <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                        {SIMULATION_SCENARIOS.map((scenario) => {
                            const impact = IMPACT_CONFIG[scenario.impactLevel];
                            const isActive = activeSimulation?.id === scenario.id;

                            return (
                                <div
                                    key={scenario.id}
                                    className={`border rounded-lg p-3 transition-all cursor-pointer ${isActive
                                        ? `${impact.bg} ${impact.border}`
                                        : "border-gray-700/40 bg-gray-900/40 hover:border-gray-600/50"
                                        }`}
                                    onClick={() => runSimulation(scenario)}
                                >
                                    <div className="flex items-center justify-between mb-1.5">
                                        <span className="text-xs font-semibold text-gray-200">{scenario.name}</span>
                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full capitalize ${impact.bg} ${impact.color} border ${impact.border}`}
                                            >
                                                {scenario.impactLevel}
                                            </span>
                                            {isActive && simRunning ? (
                                                <RefreshCw className="w-3.5 h-3.5 text-blue-400 animate-spin" />
                                            ) : (
                                                <Play className="w-3.5 h-3.5 text-gray-500" />
                                            )}
                                        </div>
                                    </div>
                                    <p className="text-[10px] text-gray-400 leading-relaxed mb-2">{scenario.description}</p>

                                    {isActive && (
                                        <div className="mt-2 pt-2 border-t border-gray-700/40">
                                            <p className="text-[10px] text-gray-400 font-medium mb-1.5">Impact Analysis:</p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {scenario.affectedMetrics.map((metric, i) => (
                                                    <span
                                                        key={i}
                                                        className={`text-[9px] px-2 py-0.5 rounded-full ${impact.bg} ${impact.color} border ${impact.border}`}
                                                    >
                                                        {metric}
                                                    </span>
                                                ))}
                                            </div>
                                            {simRunning ? (
                                                <div className="mt-2 flex items-center gap-2">
                                                    <div className="flex-1 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                                                        <div className="h-full bg-blue-500 rounded-full animate-pulse" style={{ width: "60%" }} />
                                                    </div>
                                                    <span className="text-[10px] text-blue-400">Simulating...</span>
                                                </div>
                                            ) : (
                                                <div className="mt-2 p-2 bg-gray-800/60 rounded-lg">
                                                    <p className="text-[10px] text-emerald-400 font-medium">✓ Simulation Complete</p>
                                                    <p className="text-[10px] text-gray-400 mt-0.5">
                                                        All 4 agents have recalculated optimal responses. View updated recommendations in respective dashboards.
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* AI Chatbot */}
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5 flex flex-col">
                    <div className="flex items-center gap-2 mb-4">
                        <Brain className="w-4 h-4 text-blue-400" />
                        <h3 className="text-sm font-semibold text-white">Supply Chain AI Chatbot</h3>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                            GPT-4o-mini
                        </span>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 space-y-3 max-h-[400px] overflow-y-auto pr-1 mb-4">
                        {chatMessages.map((msg, i) => (
                            <div
                                key={i}
                                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                            >
                                <div
                                    className={`max-w-[85%] rounded-xl px-3.5 py-2.5 ${msg.role === "user"
                                        ? "bg-blue-600/30 border border-blue-500/30 text-gray-200"
                                        : "bg-gray-900/60 border border-gray-700/40 text-gray-300"
                                        }`}
                                >
                                    {msg.role === "assistant" && (
                                        <div className="flex items-center gap-1.5 mb-1.5">
                                            <Bot className="w-3 h-3 text-indigo-400" />
                                            <span className="text-[10px] font-semibold text-indigo-400">AI Assistant</span>
                                        </div>
                                    )}
                                    <div className="text-xs leading-relaxed whitespace-pre-line">{msg.content}</div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Input */}
                    <div className="flex items-center gap-2">
                        <input
                            type="text"
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                            placeholder="Ask about supply chain status..."
                            className="flex-1 bg-gray-900 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
                        />
                        <button
                            onClick={sendMessage}
                            className="p-2.5 bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors"
                        >
                            <Send className="w-4 h-4 text-white" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}