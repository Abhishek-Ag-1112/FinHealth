"""
Train a synthetic XGBoost model for MSME default prediction.
Generates model.pkl containing the model, SHAP TreeExplainer, and feature names.

Run: python -m scripts.train_model
"""

import numpy as np
import pandas as pd
import xgboost as xgb
import shap
import pickle
from pathlib import Path
import sys

# Add parent to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))
from app.services.data_service import MODEL_FEATURE_NAMES


def generate_synthetic_data(n_samples: int = 5000) -> tuple[pd.DataFrame, np.ndarray]:
    """Generate synthetic MSME financial data with realistic correlations."""
    rng = np.random.RandomState(42)

    data = {}

    # Generate base features
    data["monthly_revenue"] = rng.lognormal(mean=12, sigma=1.0, size=n_samples)
    data["bank_balance_avg"] = data["monthly_revenue"] * rng.uniform(0.1, 2.0, size=n_samples)
    data["cash_inflow_volatility"] = rng.beta(2, 5, size=n_samples)
    data["loan_outstanding"] = data["monthly_revenue"] * rng.uniform(0, 12, size=n_samples)

    data["upi_txn_count"] = rng.randint(10, 5000, size=n_samples)
    data["upi_unique_payers"] = (data["upi_txn_count"] * rng.uniform(0.05, 0.5, size=n_samples)).astype(int)
    data["upi_inflow_ratio"] = rng.beta(5, 2, size=n_samples)
    data["upi_avg_ticket_size"] = rng.lognormal(mean=6, sigma=1.5, size=n_samples)

    data["gst_compliance_rate"] = rng.beta(8, 2, size=n_samples)
    data["gst_monthly_filing_streak"] = rng.randint(0, 37, size=n_samples)
    data["gst_annual_turnover"] = data["monthly_revenue"] * 12 * rng.uniform(0.8, 1.2, size=n_samples)

    data["epfo_num_employees"] = rng.randint(1, 51, size=n_samples)
    data["employee_count"] = rng.randint(1, 51, size=n_samples)
    data["epfo_regular"] = rng.beta(6, 2, size=n_samples)
    data["epfo_contribution_trend"] = rng.normal(0.05, 0.1, size=n_samples)

    data["emi_to_revenue_ratio"] = rng.beta(2, 5, size=n_samples) * 0.7
    data["working_capital_ratio"] = data["bank_balance_avg"] / np.maximum(data["monthly_revenue"], 1)
    data["revenue_growth_6m"] = rng.normal(0.1, 0.2, size=n_samples)
    data["credit_history_months"] = rng.randint(6, 120, size=n_samples)

    df = pd.DataFrame(data)

    # Generate target: default probability based on features
    # Higher EMI ratio, volatility → more default risk
    # Higher GST compliance, UPI inflow, EPFO regularity → less default risk
    logit = (
        -2.0
        + 3.0 * df["emi_to_revenue_ratio"]
        + 2.0 * df["cash_inflow_volatility"]
        - 2.5 * df["gst_compliance_rate"]
        - 1.5 * df["upi_inflow_ratio"]
        - 1.0 * df["epfo_regular"]
        - 0.5 * np.clip(df["revenue_growth_6m"], -1, 1)
        + 0.3 * np.log1p(df["loan_outstanding"] / np.maximum(df["monthly_revenue"] * 12, 1))
        + rng.normal(0, 0.3, size=n_samples)
    )

    default_prob = 1 / (1 + np.exp(-logit))
    labels = (default_prob > 0.5).astype(int)

    # Ensure ~20% default rate
    threshold = np.percentile(default_prob, 80)
    labels = (default_prob > threshold).astype(int)

    print(f"Generated {n_samples} samples, default rate: {labels.mean():.2%}")
    return df[MODEL_FEATURE_NAMES], labels


def train_and_save():
    """Train XGBoost model and save bundle with SHAP explainer."""
    print("Generating synthetic training data...")
    X, y = generate_synthetic_data(5000)

    print("Training XGBoost model...")
    model = xgb.XGBClassifier(
        n_estimators=100,
        max_depth=5,
        learning_rate=0.1,
        objective="binary:logistic",
        eval_metric="auc",
        random_state=42,
        use_label_encoder=False,
    )
    model.fit(X, y)

    print("Creating SHAP TreeExplainer...")
    explainer = shap.TreeExplainer(model)

    # Verify SHAP works
    sample_shap = explainer.shap_values(X.iloc[:1])
    print(f"SHAP values shape: {np.array(sample_shap).shape}")

    # Bundle everything
    bundle = {
        "model": model,
        "explainer": explainer,
        "feature_names": MODEL_FEATURE_NAMES,
        "model_version": "v1.0",
    }

    output_path = Path(__file__).parent.parent / "app" / "ml" / "model.pkl"
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with open(output_path, "wb") as f:
        pickle.dump(bundle, f)

    print(f"Model saved to {output_path}")
    print(f"Features: {MODEL_FEATURE_NAMES}")

    # Quick test
    test_prob = model.predict_proba(X.iloc[:1])[0][1]
    test_score = 900 - (test_prob * 600)
    print(f"Test prediction — Default prob: {test_prob:.4f}, Score: {test_score:.0f}")


if __name__ == "__main__":
    train_and_save()
