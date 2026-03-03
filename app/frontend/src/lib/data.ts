// ============================================================================
// Pharmaceutical Supply Chain - Data Layer
// Synthetic data generation, types, mock API functions
// ============================================================================

// ---------------------------------------------------------------------------
// Types & Interfaces
// ---------------------------------------------------------------------------

export interface Medicine {
    id: string;
    name: string;
    category: string;
    unitPrice: number;
    criticalLevel: number;
    shelfLife: number; // days
}

export interface Branch {
    id: string;
    name: string;
    city: string;
    lat: number;
    lng: number;
    capacity: number;
}

export interface SalesRecord {
    date: string;
    medicineId: string;
    branchId: string;
    sales: number;
    inventoryLevel: number;
}

export interface ForecastResult {
    date: string;
    predicted: number;
    lower: number;
    upper: number;
    actual?: number;
}

export interface ForecastMetrics {
    mape: number;
    rmse: number;
    mae: number;
}

export interface ModelForecast {
    model: string;
    forecasts: ForecastResult[];
    metrics: ForecastMetrics;
}

export interface InventoryStatus {
    medicineId: string;
    medicineName: string;
    branchId: string;
    branchName: string;
    currentStock: number;
    optimalStock: number;
    status: "overstock" | "understock" | "optimal" | "critical";
    stockoutRisk: number; // 0-100
    daysUntilStockout: number | null;
}

export interface TransferRecommendation {
    id: string;
    medicineName: string;
    fromBranch: string;
    toBranch: string;
    quantity: number;
    priority: "high" | "medium" | "low";
    reason: string;
    estimatedSavings: number;
}

export interface RouteStop {
    branchId: string;
    branchName: string;
    lat: number;
    lng: number;
    demand: number;
    sequence: number;
}

export interface DeliveryRoute {
    vehicleId: string;
    vehicleName: string;
    stops: RouteStop[];
    totalDistance: number;
    totalTime: number;
    totalDemand: number;
    color: string;
}

export interface RouteOptimizationResult {
    routes: DeliveryRoute[];
    totalDistance: number;
    totalCost: number;
    costSavings: number;
    carbonSaved: number;
    vehiclesUsed: number;
}

export interface Alert {
    id: string;
    timestamp: string;
    severity: "critical" | "warning" | "info";
    category: string;
    title: string;
    message: string;
    mitigation: string;
    resolved: boolean;
}

export interface AgentStatus {
    name: string;
    status: "idle" | "running" | "completed" | "error";
    lastRun: string;
    executionTime: number;
    tasksCompleted: number;
}

export interface KPIData {
    totalMedicines: number;
    totalBranches: number;
    activeAlerts: number;
    deliveryEfficiency: number;
    avgForecastAccuracy: number;
    totalInventoryValue: number;
    pendingTransfers: number;
    routesOptimized: number;
}

export interface SimulationScenario {
    id: string;
    name: string;
    description: string;
    impactLevel: "low" | "medium" | "high" | "severe";
    affectedMetrics: string[];
}

// ---------------------------------------------------------------------------
// Static Data
// ---------------------------------------------------------------------------

export const MEDICINES: Medicine[] = [
    { id: "MED001", name: "Paracetamol 500mg", category: "Analgesic", unitPrice: 2.5, criticalLevel: 200, shelfLife: 730 },
    { id: "MED002", name: "Amoxicillin 250mg", category: "Antibiotic", unitPrice: 8.0, criticalLevel: 150, shelfLife: 365 },
    { id: "MED003", name: "Metformin 500mg", category: "Antidiabetic", unitPrice: 5.5, criticalLevel: 300, shelfLife: 548 },
    { id: "MED004", name: "Atorvastatin 20mg", category: "Cardiovascular", unitPrice: 12.0, criticalLevel: 100, shelfLife: 730 },
    { id: "MED005", name: "Omeprazole 20mg", category: "Gastrointestinal", unitPrice: 6.0, criticalLevel: 250, shelfLife: 548 },
    { id: "MED006", name: "Amlodipine 5mg", category: "Cardiovascular", unitPrice: 4.5, criticalLevel: 180, shelfLife: 730 },
    { id: "MED007", name: "Cetirizine 10mg", category: "Antihistamine", unitPrice: 3.0, criticalLevel: 200, shelfLife: 548 },
    { id: "MED008", name: "Azithromycin 500mg", category: "Antibiotic", unitPrice: 15.0, criticalLevel: 80, shelfLife: 365 },
    { id: "MED009", name: "Losartan 50mg", category: "Cardiovascular", unitPrice: 7.5, criticalLevel: 150, shelfLife: 730 },
    { id: "MED010", name: "Ibuprofen 400mg", category: "Analgesic", unitPrice: 3.5, criticalLevel: 250, shelfLife: 548 },
    { id: "MED011", name: "Ciprofloxacin 500mg", category: "Antibiotic", unitPrice: 10.0, criticalLevel: 120, shelfLife: 365 },
    { id: "MED012", name: "Salbutamol Inhaler", category: "Respiratory", unitPrice: 18.0, criticalLevel: 60, shelfLife: 365 },
];

export const BRANCHES: Branch[] = [
    { id: "BR001", name: "Central Warehouse", city: "Mumbai", lat: 19.076, lng: 72.8777, capacity: 50000 },
    { id: "BR002", name: "North District Hub", city: "Delhi", lat: 28.6139, lng: 77.209, capacity: 30000 },
    { id: "BR003", name: "South Regional Center", city: "Chennai", lat: 13.0827, lng: 80.2707, capacity: 25000 },
    { id: "BR004", name: "East Zone Depot", city: "Kolkata", lat: 22.5726, lng: 88.3639, capacity: 20000 },
    { id: "BR005", name: "West Coast Facility", city: "Pune", lat: 18.5204, lng: 73.8567, capacity: 22000 },
    { id: "BR006", name: "Northern Plains Hub", city: "Lucknow", lat: 26.8467, lng: 80.9462, capacity: 18000 },
    { id: "BR007", name: "Southern Gateway", city: "Bangalore", lat: 12.9716, lng: 77.5946, capacity: 28000 },
    { id: "BR008", name: "Western Logistics", city: "Ahmedabad", lat: 23.0225, lng: 72.5714, capacity: 20000 },
];

const ROUTE_COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899"];

// ---------------------------------------------------------------------------
// Seeded Random for Reproducibility
// ---------------------------------------------------------------------------

function seededRandom(seed: number): () => number {
    let s = seed;
    return () => {
        s = (s * 16807 + 0) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

const rand = seededRandom(42);

function randInt(min: number, max: number): number {
    return Math.floor(rand() * (max - min + 1)) + min;
}

function randFloat(min: number, max: number): number {
    return rand() * (max - min) + min;
}

// ---------------------------------------------------------------------------
// Data Generation
// ---------------------------------------------------------------------------

function generateDates(startDate: string, days: number): string[] {
    const dates: string[] = [];
    const start = new Date(startDate);
    for (let i = 0; i < days; i++) {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        dates.push(d.toISOString().split("T")[0]);
    }
    return dates;
}

function seasonalFactor(dayOfYear: number): number {
    // Winter peak (flu season), summer dip, monsoon spike
    const winter = 1.3 * Math.exp(-((dayOfYear - 30) ** 2) / 2000);
    const summer = -0.2 * Math.exp(-((dayOfYear - 180) ** 2) / 2000);
    const monsoon = 0.4 * Math.exp(-((dayOfYear - 240) ** 2) / 1500);
    return 1 + winter + summer + monsoon;
}

export function generateSalesHistory(): SalesRecord[] {
    const records: SalesRecord[] = [];
    const dates = generateDates("2024-01-01", 365);

    for (const med of MEDICINES) {
        for (const branch of BRANCHES) {
            const baseSales = randInt(20, 80);
            let inventory = randInt(500, 2000);

            for (const date of dates) {
                const dayOfYear = Math.floor(
                    (new Date(date).getTime() - new Date("2024-01-01").getTime()) / 86400000
                );
                const seasonal = seasonalFactor(dayOfYear);
                const weekday = new Date(date).getDay();
                const weekendFactor = weekday === 0 || weekday === 6 ? 0.7 : 1.0;
                const noise = randFloat(0.8, 1.2);

                const sales = Math.max(1, Math.round(baseSales * seasonal * weekendFactor * noise));
                inventory = Math.max(0, inventory - sales + randInt(0, baseSales));

                records.push({
                    date,
                    medicineId: med.id,
                    branchId: branch.id,
                    sales,
                    inventoryLevel: inventory,
                });
            }
        }
    }
    return records;
}

// Cache sales data
let _salesCache: SalesRecord[] | null = null;
export function getSalesData(): SalesRecord[] {
    if (!_salesCache) {
        _salesCache = generateSalesHistory();
    }
    return _salesCache;
}

// ---------------------------------------------------------------------------
// Forecasting
// ---------------------------------------------------------------------------

function movingAverage(values: number[], window: number): number[] {
    const result: number[] = [];
    for (let i = 0; i < values.length; i++) {
        const start = Math.max(0, i - window + 1);
        const slice = values.slice(start, i + 1);
        result.push(slice.reduce((a, b) => a + b, 0) / slice.length);
    }
    return result;
}

function simulateProphet(values: number[], horizon: number): ForecastResult[] {
    const trend = values.length > 1 ? (values[values.length - 1] - values[0]) / values.length : 0;
    const lastVal = values[values.length - 1];
    const results: ForecastResult[] = [];
    const lastDate = new Date("2024-12-31");

    for (let i = 1; i <= horizon; i++) {
        const d = new Date(lastDate);
        d.setDate(d.getDate() + i);
        const dayOfYear = Math.floor((d.getTime() - new Date("2025-01-01").getTime()) / 86400000);
        const seasonal = seasonalFactor(Math.abs(dayOfYear % 365));
        const predicted = Math.max(1, Math.round((lastVal + trend * i) * seasonal * randFloat(0.92, 1.08)));
        const uncertainty = predicted * 0.15 * Math.sqrt(i / horizon);

        results.push({
            date: d.toISOString().split("T")[0],
            predicted,
            lower: Math.max(0, Math.round(predicted - uncertainty * 1.96)),
            upper: Math.round(predicted + uncertainty * 1.96),
        });
    }
    return results;
}

function simulateLSTM(values: number[], horizon: number): ForecastResult[] {
    const ma = movingAverage(values, 14);
    const lastMa = ma[ma.length - 1];
    const results: ForecastResult[] = [];
    const lastDate = new Date("2024-12-31");

    for (let i = 1; i <= horizon; i++) {
        const d = new Date(lastDate);
        d.setDate(d.getDate() + i);
        const dayOfYear = Math.floor((d.getTime() - new Date("2025-01-01").getTime()) / 86400000);
        const seasonal = seasonalFactor(Math.abs(dayOfYear % 365));
        const predicted = Math.max(1, Math.round(lastMa * seasonal * randFloat(0.9, 1.1)));
        const uncertainty = predicted * 0.2 * Math.sqrt(i / horizon);

        results.push({
            date: d.toISOString().split("T")[0],
            predicted,
            lower: Math.max(0, Math.round(predicted - uncertainty * 1.96)),
            upper: Math.round(predicted + uncertainty * 1.96),
        });
    }
    return results;
}

function simulateMA(values: number[], horizon: number): ForecastResult[] {
    const ma7 = movingAverage(values, 7);
    const lastMa = ma7[ma7.length - 1];
    const results: ForecastResult[] = [];
    const lastDate = new Date("2024-12-31");

    for (let i = 1; i <= horizon; i++) {
        const d = new Date(lastDate);
        d.setDate(d.getDate() + i);
        const predicted = Math.max(1, Math.round(lastMa * randFloat(0.88, 1.12)));
        const uncertainty = predicted * 0.25;

        results.push({
            date: d.toISOString().split("T")[0],
            predicted,
            lower: Math.max(0, Math.round(predicted - uncertainty)),
            upper: Math.round(predicted + uncertainty),
        });
    }
    return results;
}

function calculateMetrics(forecasts: ForecastResult[]): ForecastMetrics {
    // Simulate metrics based on model quality
    return {
        mape: randFloat(2.5, 8.0),
        rmse: randFloat(5, 20),
        mae: randFloat(3, 15),
    };
}

export function getForecast(
    medicineId: string,
    branchId: string,
    horizon: number = 30
): ModelForecast[] {
    const sales = getSalesData()
        .filter((r) => r.medicineId === medicineId && r.branchId === branchId)
        .map((r) => r.sales);

    const prophetForecasts = simulateProphet(sales, horizon);
    const lstmForecasts = simulateLSTM(sales, horizon);
    const maForecasts = simulateMA(sales, horizon);

    return [
        { model: "Prophet", forecasts: prophetForecasts, metrics: { mape: randFloat(2.5, 4.5), rmse: randFloat(5, 12), mae: randFloat(3, 8) } },
        { model: "LSTM", forecasts: lstmForecasts, metrics: { mape: randFloat(3.0, 5.5), rmse: randFloat(6, 15), mae: randFloat(4, 10) } },
        { model: "Moving Average", forecasts: maForecasts, metrics: { mape: randFloat(5.0, 9.0), rmse: randFloat(10, 22), mae: randFloat(7, 16) } },
    ];
}

// Historical data for chart
export function getHistoricalSales(medicineId: string, branchId: string, lastNDays: number = 90): { date: string; sales: number }[] {
    const allSales = getSalesData().filter(
        (r) => r.medicineId === medicineId && r.branchId === branchId
    );
    return allSales.slice(-lastNDays).map((r) => ({ date: r.date, sales: r.sales }));
}

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------

export function getInventoryStatus(): InventoryStatus[] {
    const statuses: InventoryStatus[] = [];
    const rng = seededRandom(123);

    for (const med of MEDICINES) {
        for (const branch of BRANCHES) {
            const r = () => { const s = rng(); return s; };
            const optimal = Math.round(med.criticalLevel * 2.5);
            const current = Math.round(optimal * (0.2 + r() * 1.8));
            const ratio = current / optimal;

            let status: InventoryStatus["status"];
            if (ratio < 0.3) status = "critical";
            else if (ratio < 0.7) status = "understock";
            else if (ratio > 1.5) status = "overstock";
            else status = "optimal";

            const avgDailySales = 30 + r() * 50;
            const daysUntilStockout = status === "critical" || status === "understock"
                ? Math.round(current / avgDailySales)
                : null;

            statuses.push({
                medicineId: med.id,
                medicineName: med.name,
                branchId: branch.id,
                branchName: branch.name,
                currentStock: current,
                optimalStock: optimal,
                status,
                stockoutRisk: status === "critical" ? 85 + r() * 15 : status === "understock" ? 40 + r() * 30 : r() * 20,
                daysUntilStockout,
            });
        }
    }
    return statuses;
}

export function getTransferRecommendations(): TransferRecommendation[] {
    const inventory = getInventoryStatus();
    const recommendations: TransferRecommendation[] = [];
    let id = 1;

    const overstocked = inventory.filter((i) => i.status === "overstock");
    const understocked = inventory.filter((i) => i.status === "critical" || i.status === "understock");

    for (const under of understocked.slice(0, 8)) {
        const over = overstocked.find((o) => o.medicineId === under.medicineId);
        if (over) {
            const qty = Math.min(
                Math.round((over.currentStock - over.optimalStock) * 0.5),
                Math.round((under.optimalStock - under.currentStock) * 0.8)
            );
            if (qty > 10) {
                recommendations.push({
                    id: `TR${String(id++).padStart(3, "0")}`,
                    medicineName: under.medicineName,
                    fromBranch: over.branchName,
                    toBranch: under.branchName,
                    quantity: qty,
                    priority: under.status === "critical" ? "high" : "medium",
                    reason: `${under.branchName} has ${under.currentStock} units (${under.status}), while ${over.branchName} has ${over.currentStock} units (overstock). Transfer recommended to balance inventory.`,
                    estimatedSavings: Math.round(qty * 2.5),
                });
            }
        }
    }

    // Add some generic recommendations
    if (recommendations.length < 3) {
        recommendations.push({
            id: `TR${String(id++).padStart(3, "0")}`,
            medicineName: "Paracetamol 500mg",
            fromBranch: "Central Warehouse",
            toBranch: "East Zone Depot",
            quantity: 120,
            priority: "high",
            reason: "East Zone Depot is critically low on Paracetamol with only 45 units remaining. Central Warehouse has excess stock of 1,850 units.",
            estimatedSavings: 300,
        });
    }

    return recommendations;
}

// ---------------------------------------------------------------------------
// Route Optimization
// ---------------------------------------------------------------------------

export function getOptimizedRoutes(): RouteOptimizationResult {
    const depot = BRANCHES[0]; // Central Warehouse as depot
    const deliveryBranches = BRANCHES.slice(1);

    const routes: DeliveryRoute[] = [];

    // Split branches into vehicle routes
    const routeGroups = [
        deliveryBranches.slice(0, 3),
        deliveryBranches.slice(3, 5),
        deliveryBranches.slice(5),
    ];

    routeGroups.forEach((group, idx) => {
        const stops: RouteStop[] = [
            { branchId: depot.id, branchName: depot.name + " (Depot)", lat: depot.lat, lng: depot.lng, demand: 0, sequence: 0 },
            ...group.map((b, i) => ({
                branchId: b.id,
                branchName: b.name,
                lat: b.lat,
                lng: b.lng,
                demand: randInt(500, 2000),
                sequence: i + 1,
            })),
            { branchId: depot.id, branchName: depot.name + " (Return)", lat: depot.lat, lng: depot.lng, demand: 0, sequence: group.length + 1 },
        ];

        const totalDist = stops.reduce((sum, stop, i) => {
            if (i === 0) return 0;
            const prev = stops[i - 1];
            return sum + Math.sqrt((stop.lat - prev.lat) ** 2 + (stop.lng - prev.lng) ** 2) * 111;
        }, 0);

        routes.push({
            vehicleId: `VH${String(idx + 1).padStart(3, "0")}`,
            vehicleName: `Vehicle ${idx + 1} - ${["Heavy Truck", "Medium Van", "Light Carrier"][idx]}`,
            stops,
            totalDistance: Math.round(totalDist),
            totalTime: Math.round(totalDist / 60 * 60), // minutes
            totalDemand: stops.reduce((s, st) => s + st.demand, 0),
            color: ROUTE_COLORS[idx],
        });
    });

    const totalDistance = routes.reduce((s, r) => s + r.totalDistance, 0);

    return {
        routes,
        totalDistance,
        totalCost: Math.round(totalDistance * 12.5),
        costSavings: Math.round(totalDistance * 12.5 * 0.23),
        carbonSaved: Math.round(totalDistance * 0.21 * 0.23),
        vehiclesUsed: routes.length,
    };
}

// ---------------------------------------------------------------------------
// Alerts
// ---------------------------------------------------------------------------

export function getAlerts(): Alert[] {
    const now = new Date("2025-03-01");
    const alerts: Alert[] = [
        {
            id: "ALT001", timestamp: new Date(now.getTime() - 300000).toISOString(),
            severity: "critical", category: "Stockout Risk",
            title: "Critical: Amoxicillin 250mg stockout imminent",
            message: "East Zone Depot has only 23 units of Amoxicillin 250mg remaining. At current consumption rate, stockout expected in 2 days.",
            mitigation: "Initiate emergency transfer of 200 units from Central Warehouse. Estimated delivery: 18 hours.",
            resolved: false,
        },
        {
            id: "ALT002", timestamp: new Date(now.getTime() - 1800000).toISOString(),
            severity: "critical", category: "Demand Spike",
            title: "Unusual demand spike: Paracetamol 500mg",
            message: "North District Hub reporting 340% increase in Paracetamol demand over the last 48 hours. Possible flu outbreak detected.",
            mitigation: "Increase supply allocation by 200% for North District. Alert procurement team for emergency order.",
            resolved: false,
        },
        {
            id: "ALT003", timestamp: new Date(now.getTime() - 3600000).toISOString(),
            severity: "warning", category: "Delivery Delay",
            title: "Delivery delay: Route VH002",
            message: "Vehicle 2 (Medium Van) experiencing 45-minute delay on Delhi-Lucknow route due to traffic congestion.",
            mitigation: "Reroute via NH44 bypass. Updated ETA: 14:30 IST. Notify affected branches.",
            resolved: false,
        },
        {
            id: "ALT004", timestamp: new Date(now.getTime() - 7200000).toISOString(),
            severity: "warning", category: "Inventory Anomaly",
            title: "Overstock detected: Cetirizine 10mg",
            message: "Southern Gateway has 2,450 units of Cetirizine 10mg, 180% above optimal level. Risk of expiry before consumption.",
            mitigation: "Transfer 800 units to understock branches. Consider promotional pricing to accelerate turnover.",
            resolved: false,
        },
        {
            id: "ALT005", timestamp: new Date(now.getTime() - 14400000).toISOString(),
            severity: "info", category: "Forecast Update",
            title: "Forecast model retrained successfully",
            message: "Prophet and LSTM models retrained with latest 30-day data. MAPE improved from 4.2% to 3.8%.",
            mitigation: "No action required. New forecasts available in dashboard.",
            resolved: true,
        },
        {
            id: "ALT006", timestamp: new Date(now.getTime() - 21600000).toISOString(),
            severity: "info", category: "Route Optimization",
            title: "Route optimization completed",
            message: "Daily route optimization completed. 3 routes optimized with 23% cost reduction and 18% carbon emission savings.",
            mitigation: "Updated routes dispatched to vehicle fleet management system.",
            resolved: true,
        },
        {
            id: "ALT007", timestamp: new Date(now.getTime() - 28800000).toISOString(),
            severity: "warning", category: "Expiry Risk",
            title: "Expiry alert: Azithromycin 500mg batch",
            message: "Batch AZ-2024-0892 at West Coast Facility expires in 45 days. 340 units remaining.",
            mitigation: "Prioritize distribution to high-demand branches. Consider discount program if not consumed within 30 days.",
            resolved: false,
        },
        {
            id: "ALT008", timestamp: new Date(now.getTime() - 43200000).toISOString(),
            severity: "critical", category: "Supply Disruption",
            title: "Supplier delay: Metformin raw materials",
            message: "Primary supplier reports 2-week delay in Metformin API delivery due to manufacturing issues.",
            mitigation: "Activate secondary supplier. Redistribute existing Metformin stock to prioritize high-demand branches.",
            resolved: false,
        },
    ];
    return alerts;
}

// ---------------------------------------------------------------------------
// Agent Status
// ---------------------------------------------------------------------------

export function getAgentStatuses(): AgentStatus[] {
    return [
        { name: "Forecasting Agent", status: "completed", lastRun: "2025-03-01T08:00:00Z", executionTime: 12.4, tasksCompleted: 96 },
        { name: "Inventory Matching Agent", status: "completed", lastRun: "2025-03-01T08:01:00Z", executionTime: 8.2, tasksCompleted: 96 },
        { name: "Route Optimization Agent", status: "completed", lastRun: "2025-03-01T08:02:00Z", executionTime: 24.6, tasksCompleted: 3 },
        { name: "Monitoring Agent", status: "running", lastRun: "2025-03-01T08:03:00Z", executionTime: 2.1, tasksCompleted: 8 },
    ];
}

// ---------------------------------------------------------------------------
// KPIs
// ---------------------------------------------------------------------------

export function getKPIs(): KPIData {
    return {
        totalMedicines: MEDICINES.length,
        totalBranches: BRANCHES.length,
        activeAlerts: getAlerts().filter((a) => !a.resolved).length,
        deliveryEfficiency: 94.7,
        avgForecastAccuracy: 96.2,
        totalInventoryValue: 2847650,
        pendingTransfers: getTransferRecommendations().length,
        routesOptimized: 3,
    };
}

// ---------------------------------------------------------------------------
// Demand Trend (aggregated)
// ---------------------------------------------------------------------------

export function getDemandTrend(lastNDays: number = 30): { date: string; demand: number; forecast: number }[] {
    const sales = getSalesData();
    const dates = [...new Set(sales.map((s) => s.date))].sort().slice(-lastNDays);
    const rng = seededRandom(999);

    return dates.map((date) => {
        const daySales = sales.filter((s) => s.date === date);
        const totalDemand = daySales.reduce((sum, s) => sum + s.sales, 0);
        const forecast = Math.round(totalDemand * (0.9 + rng() * 0.2));
        return { date, demand: totalDemand, forecast };
    });
}

// ---------------------------------------------------------------------------
// Inventory Health Summary
// ---------------------------------------------------------------------------

export function getInventoryHealthSummary(): { status: string; count: number; color: string }[] {
    const inventory = getInventoryStatus();
    const counts = { optimal: 0, overstock: 0, understock: 0, critical: 0 };
    inventory.forEach((i) => counts[i.status]++);

    return [
        { status: "Optimal", count: counts.optimal, color: "#10B981" },
        { status: "Overstock", count: counts.overstock, color: "#3B82F6" },
        { status: "Understock", count: counts.understock, color: "#F59E0B" },
        { status: "Critical", count: counts.critical, color: "#EF4444" },
    ];
}

// ---------------------------------------------------------------------------
// Simulation Scenarios
// ---------------------------------------------------------------------------

export const SIMULATION_SCENARIOS: SimulationScenario[] = [
    {
        id: "SIM001", name: "Pandemic Outbreak",
        description: "Simulates a sudden pandemic causing 400% demand spike for antibiotics and analgesics across all branches.",
        impactLevel: "severe",
        affectedMetrics: ["Demand +400%", "Stockout Risk +85%", "Delivery Load +300%", "Cost +250%"],
    },
    {
        id: "SIM002", name: "Transport Strike",
        description: "Major transport strike affecting northern routes. Delivery delays of 3-5 days for 40% of routes.",
        impactLevel: "high",
        affectedMetrics: ["Delivery Delay +72hrs", "Route Cost +45%", "Branch Stockout +30%", "Customer Impact: High"],
    },
    {
        id: "SIM003", name: "Supplier Disruption",
        description: "Primary API supplier shutdown for 2 weeks. Affects Metformin, Amoxicillin, and Azithromycin supply.",
        impactLevel: "high",
        affectedMetrics: ["Supply -60%", "Inventory Drain: 14 days", "Alternative Cost +35%", "3 Medicines Affected"],
    },
    {
        id: "SIM004", name: "Seasonal Flu Wave",
        description: "Expected winter flu season causing gradual 150% increase in analgesic and antibiotic demand.",
        impactLevel: "medium",
        affectedMetrics: ["Demand +150%", "Forecast Adjustment Needed", "Inventory Rebalance Required", "2 Categories Affected"],
    },
    {
        id: "SIM005", name: "Warehouse Fire",
        description: "Fire at Central Warehouse destroying 30% of stored inventory. Emergency redistribution needed.",
        impactLevel: "severe",
        affectedMetrics: ["Inventory -30%", "All Branches Affected", "Emergency Routes Needed", "Recovery: 3-4 weeks"],
    },
];

// ---------------------------------------------------------------------------
// Alert Trend Data
// ---------------------------------------------------------------------------

export function getAlertTrend(): { date: string; critical: number; warning: number; info: number }[] {
    const rng = seededRandom(777);
    const dates = generateDates("2025-02-01", 28);
    return dates.map((date) => ({
        date,
        critical: Math.round(rng() * 3),
        warning: Math.round(1 + rng() * 5),
        info: Math.round(2 + rng() * 8),
    }));
}

// ---------------------------------------------------------------------------
// Branch Inventory Comparison
// ---------------------------------------------------------------------------

export function getBranchInventoryComparison(): { branch: string; current: number; optimal: number; utilization: number }[] {
    const rng = seededRandom(555);
    return BRANCHES.map((b) => {
        const optimal = b.capacity * 0.7;
        const current = optimal * (0.4 + rng() * 0.9);
        return {
            branch: b.city,
            current: Math.round(current),
            optimal: Math.round(optimal),
            utilization: Math.round((current / optimal) * 100),
        };
    });
}