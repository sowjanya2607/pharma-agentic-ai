// src/components/Dashboard.tsx

import React, { useState, useEffect } from 'react';
import { getAlerts, executeWorkflow, Alert } from '../lib/api';

export default function Dashboard() {
    // State for Alerts
    const [alerts, setAlerts] = useState<Alert[]>([]);
    const [alertsLoading, setAlertsLoading] = useState<boolean>(true);
    const [alertsError, setAlertsError] = useState<string | null>(null);

    // State for LangGraph Workflow execution
    const [isExecuting, setIsExecuting] = useState<boolean>(false);
    const [workflowResult, setWorkflowResult] = useState<any>(null);

    // Fetch initial data on component mount
    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        setAlertsLoading(true);
        setAlertsError(null);
        try {
            const data = await getAlerts();
            setAlerts(data);
        } catch (err: any) {
            setAlertsError(err.message || 'Failed to fetch alerts.');
        } finally {
            setAlertsLoading(false);
        }
    };

    const handleRunWorkflow = async () => {
        setIsExecuting(true);
        try {
            const result = await executeWorkflow();
            setWorkflowResult(result);
            // Refresh alerts after workflow finishes, as agents might have generated new ones
            await fetchDashboardData();
        } catch (err: any) {
            alert(`Workflow execution failed: ${err.message}`);
        } finally {
            setIsExecuting(false);
        }
    };

    return (
        <div className="p-6 bg-gray-50 min-h-screen">
            <header className="mb-8 flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Supply Chain Control Tower</h1>
                    <p className="text-gray-500">Agentic AI Optimization Dashboard</p>
                </div>

                {/* Trigger LangGraph Workflow */}
                <button
                    onClick={handleRunWorkflow}
                    disabled={isExecuting}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition disabled:opacity-50 flex items-center gap-2"
                >
                    {isExecuting ? (
                        <>
                            <span className="animate-spin border-2 border-white border-t-transparent rounded-full w-4 h-4"></span>
                            Agents Running...
                        </>
                    ) : (
                        'Run AI Agents Pipeline'
                    )}
                </button>
            </header>

            {/* Workflow Result Banner */}
            {workflowResult && (
                <div className="mb-8 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800">
                    <h3 className="font-bold mb-1">✅ Workflow Completed Successfully</h3>
                    <p className="text-sm">Processed Demand, Inventory, Routes, and Monitoring.</p>
                </div>
            )}

            {/* Alerts Section */}
            <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-bold text-gray-800 mb-4">System Alerts</h2>

                {/* Loading State */}
                {alertsLoading && (
                    <div className="flex justify-center py-8">
                        <div className="animate-spin border-4 border-blue-600 border-t-transparent rounded-full w-8 h-8"></div>
                    </div>
                )}

                {/* Error State */}
                {alertsError && (
                    <div className="text-red-600 bg-red-50 p-4 rounded-lg">
                        Error: {alertsError}
                        <button onClick={fetchDashboardData} className="ml-4 underline text-sm">Retry</button>
                    </div>
                )}

                {/* Data State */}
                {!alertsLoading && !alertsError && alerts.length === 0 && (
                    <p className="text-gray-500 text-center py-4">No active alerts. Supply chain is healthy.</p>
                )}

                {!alertsLoading && !alertsError && alerts.length > 0 && (
                    <div className="space-y-3">
                        {alerts.map((alert, index) => (
                            <div
                                key={alert.id || index}
                                className={`p-4 border-l-4 rounded-r-lg bg-gray-50 ${alert.severity === 'Critical' ? 'border-red-500' :
                                        alert.severity === 'Warning' ? 'border-yellow-500' : 'border-blue-500'
                                    }`}
                            >
                                <div className="flex justify-between items-start">
                                    <div>
                                        <span className={`text-xs font-bold uppercase px-2 py-1 rounded-full mb-2 inline-block ${alert.severity === 'Critical' ? 'bg-red-100 text-red-700' :
                                                alert.severity === 'Warning' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'
                                            }`}>
                                            {alert.severity}
                                        </span>
                                        <h4 className="font-semibold text-gray-800">{alert.message}</h4>
                                        <p className="text-sm text-gray-600 mt-1">
                                            <span className="font-medium">AI Recommendation:</span> {alert.recommended_action}
                                        </p>
                                    </div>
                                    <span className="text-xs text-gray-400">
                                        {new Date(alert.created_at).toLocaleDateString()}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}