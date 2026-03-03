"""
Monitoring API routes.

Provides REST endpoints for supply chain health monitoring,
alert retrieval, and system status checks.
"""

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from models.api_models import (
    AlertsResponse,
    AlertItem,
    AlertSeverity,
    MonitorHealthResponse,
)
from agents.monitoring_agent import MonitoringAgent
from utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/monitor", tags=["Monitoring"])


@router.get("/alerts", response_model=AlertsResponse)
async def get_alerts(
    severity: Optional[str] = Query(None, description="Filter by severity: critical, warning, info"),
    resolved: Optional[bool] = Query(None, description="Filter by resolved status"),
    limit: int = Query(50, ge=1, le=200, description="Maximum alerts to return"),
) -> AlertsResponse:
    """
    Retrieve supply chain alerts.

    Args:
        severity: Optional severity filter.
        resolved: Optional resolved status filter.
        limit: Maximum number of alerts.

    Returns:
        AlertsResponse with filtered alerts and counts.

    Raises:
        HTTPException: If alert retrieval fails.
    """
    logger.info(f"Get alerts: severity={severity}, resolved={resolved}, limit={limit}")

    try:
        agent = MonitoringAgent()
        alerts_data = await agent.get_historical_alerts(
            severity=severity,
            resolved=resolved,
            limit=limit,
        )

        alerts = []
        for a in alerts_data:
            try:
                ts = a.get("timestamp", "")
                if isinstance(ts, str) and ts:
                    timestamp = datetime.fromisoformat(ts)
                elif isinstance(ts, datetime):
                    timestamp = ts
                else:
                    timestamp = datetime.utcnow()

                alerts.append(
                    AlertItem(
                        id=a.get("id", a.get("alert_id", "")),
                        timestamp=timestamp,
                        severity=AlertSeverity(a.get("severity", "info").lower()),
                        category=a.get("category", ""),
                        title=a.get("title", ""),
                        message=a.get("message", ""),
                        mitigation=a.get("mitigation", ""),
                        resolved=a.get("resolved", False),
                    )
                )
            except Exception as parse_err:
                logger.warning(f"Failed to parse alert: {parse_err}")

        critical = sum(1 for a in alerts if a.severity == AlertSeverity.critical)
        warning = sum(1 for a in alerts if a.severity == AlertSeverity.warning)
        info = sum(1 for a in alerts if a.severity == AlertSeverity.info)

        return AlertsResponse(
            alerts=alerts,
            total=len(alerts),
            critical_count=critical,
            warning_count=warning,
            info_count=info,
        )

    except Exception as e:
        logger.error(f"Get alerts failed: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to retrieve alerts: {str(e)}")


@router.get("/health", response_model=MonitorHealthResponse)
async def get_health() -> MonitorHealthResponse:
    """
    Get system health status and KPIs.

    Returns:
        MonitorHealthResponse with system status, agent statuses, and KPIs.

    Raises:
        HTTPException: If health check fails.
    """
    logger.info("Health check requested")

    try:
        agent = MonitoringAgent()
        result = await agent.run()

        health = result.get("health", {})

        return MonitorHealthResponse(
            status=health.get("status", "unknown"),
            agents=health.get("agents", []),
            kpis=health.get("kpis", {}),
            last_check=datetime.utcnow(),
        )

    except Exception as e:
        logger.error(f"Health check failed: {e}")
        raise HTTPException(status_code=500, detail=f"Health check failed: {str(e)}")