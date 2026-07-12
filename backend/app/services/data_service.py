"""
Data service — simulates fetching financial data from Account Aggregator,
GST, UPI, and EPFO data sources.

In production: replace with real Setu AA SDK / GST API calls.
"""

import random
import hashlib
from typing import Any


def simulate_financial_data(msme_id: str) -> dict[str, Any]:
    """
    Simulate realistic financial data for an MSME.
    Uses msme_id as seed for deterministic-ish but varied results.

    In production: replace with real Setu AA SDK / GST API / UPI / EPFO API calls.

    Returns a dictionary of financial features used by the scoring model.
    """
    # Use msme_id hash for pseudo-random but reproducible values
    seed = int(hashlib.sha256(msme_id.encode()).hexdigest()[:8], 16)
    rng = random.Random(seed)

    monthly_revenue = rng.uniform(100000, 5000000)  # ₹1L to ₹50L
    bank_balance_avg = rng.uniform(50000, 2000000)

    features = {
        # Bank / Account Aggregator data
        "monthly_revenue": round(monthly_revenue, 2),
        "bank_balance_avg": round(bank_balance_avg, 2),
        "cash_inflow_volatility": round(rng.uniform(0.05, 0.60), 4),
        "loan_outstanding": round(rng.uniform(0, monthly_revenue * 12), 2),
        "credit_history_months": rng.randint(6, 120),

        # UPI transaction data
        "upi_txn_count": rng.randint(50, 5000),
        "upi_unique_payers": rng.randint(10, 500),
        "upi_inflow_ratio": round(rng.uniform(0.3, 0.95), 4),
        "upi_avg_ticket_size": round(rng.uniform(100, 10000), 2),

        # GST compliance data
        "gst_compliance_rate": round(rng.uniform(0.5, 1.0), 4),
        "gst_monthly_filing_streak": rng.randint(0, 36),
        "gst_annual_turnover": round(monthly_revenue * 12 * rng.uniform(0.8, 1.2), 2),

        # EPFO (Employee Provident Fund) data
        "epfo_num_employees": rng.randint(1, 50),
        "employee_count": rng.randint(1, 50),
        "epfo_regular": round(rng.uniform(0.5, 1.0), 4),  # regularity of contributions
        "epfo_contribution_trend": round(rng.uniform(-0.1, 0.3), 4),

        # Derived ratios
        "emi_to_revenue_ratio": round(rng.uniform(0.05, 0.60), 4),
        "working_capital_ratio": round(bank_balance_avg / max(monthly_revenue, 1), 4),
        "revenue_growth_6m": round(rng.uniform(-0.2, 0.5), 4),
    }

    return features


def simulate_financial_data_with_params(
    msme_id: str,
    score_bias: float = 0.0,
) -> dict[str, Any]:
    """
    Simulate data with optional bias for demo purposes.
    score_bias: positive = better financials, negative = worse. Range: [-0.3, 0.3]

    In production: replace with real Setu AA SDK / GST API calls.
    """
    features = simulate_financial_data(msme_id)

    # Apply bias to key metrics
    bias = max(-0.3, min(0.3, score_bias))

    features["gst_compliance_rate"] = min(1.0, features["gst_compliance_rate"] + bias)
    features["upi_inflow_ratio"] = min(1.0, features["upi_inflow_ratio"] + bias)
    features["epfo_regular"] = min(1.0, features["epfo_regular"] + bias)
    features["emi_to_revenue_ratio"] = max(0.01, features["emi_to_revenue_ratio"] - bias)
    features["cash_inflow_volatility"] = max(0.01, features["cash_inflow_volatility"] - bias * 0.5)

    return features


# Feature list expected by the model (order matters for model input)
MODEL_FEATURE_NAMES = [
    "monthly_revenue",
    "gst_compliance_rate",
    "upi_inflow_ratio",
    "upi_unique_payers",
    "upi_txn_count",
    "epfo_regular",
    "employee_count",
    "emi_to_revenue_ratio",
    "credit_history_months",
    "bank_balance_avg",
]
