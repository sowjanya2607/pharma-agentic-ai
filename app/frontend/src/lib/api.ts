// src/lib/api.ts

const BASE_URL = 'http://localhost:8000/api';

// --- TypeScript Interfaces ---
export interface ForecastRequest {
    medicine_id: string;
    branch_id: string;
    horizon_days: number;
}

export interface Alert {
    id?: string;
    severity: 'Critical' | 'Warning' | 'Info';
    message: string;
    recommended_action: string;
    created_at: string;
}

// --- Generic Fetch Wrapper ---
async function fetchWrapper<T>(endpoint: string, options?: RequestInit): Promise<T> {
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
            },
            ...options,
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => null);
            const errorMessage = errorData?.detail || `HTTP Error ${response.status}`;
            throw new Error(errorMessage);
        }

        return await response.json();
    } catch (error) {
        console.error(`API Error on ${endpoint}:`, error);
        throw error;
    }
}

// --- API Functions ---

/**
 * Predicts pharmaceutical demand using ML models (Prophet/LSTM)
 */
export async function forecastDemand(data: ForecastRequest) {
    return fetchWrapper('/forecast/predict', {
        method: 'POST',
        body: JSON.stringify(data),
    });
}

/**
 * Detects supply chain imbalances and returns transfer recommendations
 */
export async function matchInventory(item_id: string) {
    return fetchWrapper('/inventory/match', {
        method: 'POST',
        body: JSON.stringify({
            item_id
        }),
    });
}

/**
 * Solves Vehicle Routing Problem using OR-Tools
 */
export async function optimizeRoutes(data: any) {
    return fetchWrapper('/routes/optimize', {
        method: 'POST',
        body: JSON.stringify(data)
    });
}

/**
 * Fetches real-time system alerts
 */
export async function getAlerts(): Promise<Alert[]> {
    // Adjust endpoint based on your exact FastAPI route (e.g., /monitor/alerts or /alerts)
    return fetchWrapper('/monitor/alerts', {
        method: 'GET',
    });
}

/**
 * Executes the full LangGraph Agentic AI pipeline
 */
export async function executeWorkflow() {
    return fetchWrapper('/workflow/execute', {
        method: 'POST',
    });
}
// Add this to your src/lib/api.ts
export interface ForecastDataPoint {
    date: string;
    predicted_demand: number;
    lower_bound?: number;
    upper_bound?: number;
}

export interface ForecastResponse {
    medicine_id: string;
    branch_id: string;
    horizon_days: number;
    metrics: {
        MAPE: number;
        RMSE: number;
        MAE: number;
    };
    forecast: ForecastDataPoint[];
}