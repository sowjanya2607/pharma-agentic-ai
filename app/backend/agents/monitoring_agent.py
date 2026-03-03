"""
Monitoring Agent.

Continuously monitors supply chain health, detects anomalies,
generates alerts, and provides recommended mitigation actions.

Alert severity levels: Critical, Warning, Info.
"""

from typing import Dict, Any, List, Optional

from services.monitor_service import (
    check_system_health,
    generate_alerts,
    get_alerts,
)
from utils.logger import get_logger

logger = get_logger(__name__)


class MonitoringAgent:
    """
    AI Agent for supply chain monitoring and alerting.

    Analyzes system state, detects anomalies, and generates
    actionable alerts with recommended mitigations.
    """

    def __init__(self) -> None:
        """Initialize the Monitoring Agent."""
        self.name = "Monitoring Agent"
        logger.info(f"{self.name} initialized")

    async def run(
        self,
        inventory_data: Optional[Dict[str, Any]] = None,
        route_data: Optional[Dict[str, Any]] = None,
        forecast_data: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Execute monitoring analysis and alert generation.

        Args:
            inventory_data: Data from Inventory Matching Agent.
            route_data: Data from Route Optimization Agent.
            forecast_data: Data from Forecasting Agent.

        Returns:
            Monitoring report with health status and alerts.
        """
        logger.info(f"{self.name}: Running monitoring analysis...")

        # Check system health
        health = await check_system_health()

        # Generate alerts based on current state
        inventory_levels = (
            inventory_data.get("inventory_levels", []) if inventory_data else None
        )
        new_alerts = await generate_alerts(inventory_levels)

        # Analyze route issues
        if route_data:
            route_alerts = self._check_route_issues(route_data)
            new_alerts.extend(route_alerts)

        # Analyze forecast accuracy
        if forecast_data:
            forecast_alerts = self._check_forecast_issues(forecast_data)
            new_alerts.extend(forecast_alerts)

        # Categorize alerts
        critical_count = sum(1 for a in new_alerts if a.get("severity") == "critical")
        warning_count = sum(1 for a in new_alerts if a.get("severity") == "warning")
        info_count = sum(1 for a in new_alerts if a.get("severity") == "info")

        output = {
            "health": health,
            "alerts": new_alerts,
            "alert_summary": {
                "total": len(new_alerts),
                "critical": critical_count,
                "warning": warning_count,
                "info": info_count,
            },
        }

        logger.info(
            f"{self.name}: Generated {len(new_alerts)} alerts "
            f"(Critical: {critical_count}, Warning: {warning_count}, Info: {info_count})"
        )

        return output

    def _check_route_issues(self, route_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Check for route-related issues.

        Args:
            route_data: Route optimization results.

        Returns:
            List of route-related alerts.
        """
        alerts: List[Dict[str, Any]] = []

        # Check if optimization took too long
        opt_time = route_data.get("optimization_time", 0)
        if opt_time > 25:
            alerts.append({
                "id": "ALT-ROUTE-001",
                "timestamp": "",
                "severity": "warning",
                "category": "Route Optimization",
                "title": "Route optimization took longer than expected",
                "message": f"Optimization completed in {opt_time}s (threshold: 25s). Consider reducing problem complexity.",
                "mitigation": "Review vehicle count and branch assignments. Consider splitting into sub-problems.",
                "resolved": False,
            })

        # Check vehicle utilization
        for route in route_data.get("routes", []):
            if route.get("total_demand", 0) < 500:
                alerts.append({
                    "id": f"ALT-ROUTE-{route['vehicle_id']}",
                    "timestamp": "",
                    "severity": "info",
                    "category": "Route Efficiency",
                    "title": f"Low utilization for {route['vehicle_name']}",
                    "message": f"Vehicle carrying only {route['total_demand']} units. Consider consolidating routes.",
                    "mitigation": "Merge with adjacent routes or use a smaller vehicle.",
                    "resolved": False,
                })

        return alerts

    def _check_forecast_issues(self, forecast_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Check for forecast accuracy issues.

        Args:
            forecast_data: Forecasting results.

        Returns:
            List of forecast-related alerts.
        """
        alerts: List[Dict[str, Any]] = []

        best_mape = forecast_data.get("best_mape", 0)
        if best_mape > 5.0:
            alerts.append({
                "id": "ALT-FORECAST-001",
                "timestamp": "",
                "severity": "warning",
                "category": "Forecast Accuracy",
                "title": f"Forecast accuracy below target (MAPE: {best_mape}%)",
                "message": f"Best model MAPE is {best_mape}%, above the 5% target. Model retraining recommended.",
                "mitigation": "Retrain models with latest data. Consider adding external features (weather, events).",
                "resolved": False,
            })

        return alerts

    async def get_historical_alerts(
        self,
        severity: Optional[str] = None,
        resolved: Optional[bool] = None,
        limit: int = 50,
    ) -> List[Dict[str, Any]]:
        """
        Retrieve historical alerts from the database.

        Args:
            severity: Filter by severity.
            resolved: Filter by resolved status.
            limit: Max number of alerts.

        Returns:
            List of historical alerts.
        """
        return await get_alerts(severity=severity, resolved=resolved, limit=limit)