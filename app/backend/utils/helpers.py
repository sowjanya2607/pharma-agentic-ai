"""
Utility helper functions.

Provides common utility functions used across the application
including data processing, calculations, and formatting.
"""

import math
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional

import numpy as np


def generate_date_range(start_date: str, days: int) -> List[str]:
    """
    Generate a list of date strings from a start date.

    Args:
        start_date: Start date in YYYY-MM-DD format.
        days: Number of days to generate.

    Returns:
        List of date strings in YYYY-MM-DD format.
    """
    start = datetime.strptime(start_date, "%Y-%m-%d")
    return [(start + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(days)]


def calculate_mape(actual: List[float], predicted: List[float]) -> float:
    """
    Calculate Mean Absolute Percentage Error.

    Args:
        actual: List of actual values.
        predicted: List of predicted values.

    Returns:
        MAPE as a percentage.
    """
    actual_arr = np.array(actual)
    predicted_arr = np.array(predicted)
    mask = actual_arr != 0
    if not mask.any():
        return 0.0
    return float(np.mean(np.abs((actual_arr[mask] - predicted_arr[mask]) / actual_arr[mask])) * 100)


def calculate_rmse(actual: List[float], predicted: List[float]) -> float:
    """
    Calculate Root Mean Squared Error.

    Args:
        actual: List of actual values.
        predicted: List of predicted values.

    Returns:
        RMSE value.
    """
    actual_arr = np.array(actual)
    predicted_arr = np.array(predicted)
    return float(np.sqrt(np.mean((actual_arr - predicted_arr) ** 2)))


def calculate_mae(actual: List[float], predicted: List[float]) -> float:
    """
    Calculate Mean Absolute Error.

    Args:
        actual: List of actual values.
        predicted: List of predicted values.

    Returns:
        MAE value.
    """
    actual_arr = np.array(actual)
    predicted_arr = np.array(predicted)
    return float(np.mean(np.abs(actual_arr - predicted_arr)))


def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate the great-circle distance between two points on Earth.

    Args:
        lat1: Latitude of point 1 in degrees.
        lon1: Longitude of point 1 in degrees.
        lat2: Latitude of point 2 in degrees.
        lon2: Longitude of point 2 in degrees.

    Returns:
        Distance in kilometers.
    """
    R = 6371.0  # Earth's radius in km
    lat1_r, lon1_r = math.radians(lat1), math.radians(lon1)
    lat2_r, lon2_r = math.radians(lat2), math.radians(lon2)

    dlat = lat2_r - lat1_r
    dlon = lon2_r - lon1_r

    a = math.sin(dlat / 2) ** 2 + math.cos(lat1_r) * math.cos(lat2_r) * math.sin(dlon / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c


def seasonal_factor(day_of_year: int) -> float:
    """
    Calculate seasonal demand factor based on day of year.

    Models winter flu peak, summer dip, and monsoon spike.

    Args:
        day_of_year: Day of the year (1-365).

    Returns:
        Seasonal multiplier factor.
    """
    winter = 1.3 * math.exp(-((day_of_year - 30) ** 2) / 2000)
    summer = -0.2 * math.exp(-((day_of_year - 180) ** 2) / 2000)
    monsoon = 0.4 * math.exp(-((day_of_year - 240) ** 2) / 1500)
    return 1.0 + winter + summer + monsoon


def format_currency(amount: float, currency: str = "INR") -> str:
    """
    Format a number as currency string.

    Args:
        amount: Numeric amount.
        currency: Currency code.

    Returns:
        Formatted currency string.
    """
    if currency == "INR":
        return f"₹{amount:,.2f}"
    return f"${amount:,.2f}"