"""
Scoring service — loads XGBoost model, computes financial health score,
generates SHAP explanations, and calls Claude for plain-English explanation.
"""

import pickle
import numpy as np
import pandas as pd
import logging
from pathlib import Path
from typing import Any, Optional

from app.config import get_settings
from app.services.data_service import MODEL_FEATURE_NAMES
from app.schemas.score import RiskBand, SubScores, ShapFactor

logger = logging.getLogger(__name__)

# ── Global model state (loaded once at startup) ──────────

_model = None
_explainer = None
_feature_names = None


def load_model() -> None:
    """Load model.pkl at app startup. Contains XGBoost model, SHAP explainer, and feature list."""
    global _model, _explainer, _feature_names

    model_path = Path(__file__).parent.parent / "ml" / "model.pkl"

    if not model_path.exists():
        logger.warning(f"Model file not found at {model_path}. Scoring will use fallback.")
        return

    try:
        with open(model_path, "rb") as f:
            bundle = pickle.load(f)

        _model = bundle["model"]
        _explainer = bundle["explainer"]
        _feature_names = bundle.get("feature_names", MODEL_FEATURE_NAMES)
        logger.info(f"Model loaded successfully with {len(_feature_names)} features")
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        raise


def _get_risk_band(score: float) -> RiskBand:
    """Map composite score to risk band."""
    if score >= 750:
        return RiskBand.LOW_RISK
    elif score >= 650:
        return RiskBand.MEDIUM_RISK
    elif score >= 500:
        return RiskBand.HIGH_RISK
    else:
        return RiskBand.VERY_HIGH_RISK


def _compute_sub_scores(features: dict[str, Any]) -> SubScores:
    """Compute 5 sub-scores (0-100 each) from raw features."""
    # Cash flow: based on UPI inflow ratio and bank balance / monthly revenue
    upi_inflow = features.get("upi_inflow_ratio", 0.5)
    balance_ratio = min(
        features.get("bank_balance_avg", 0) / max(features.get("monthly_revenue", 1), 1),
        2.0
    )
    cash_flow = min(100, (upi_inflow * 60 + min(balance_ratio, 1.0) * 40))

    # GST compliance: direct percentage
    gst_compliance = min(100, features.get("gst_compliance_rate", 0.5) * 100)

    # UPI velocity: weighted combo of unique payers and txn count
    upi_payers = min(features.get("upi_unique_payers", 0) / 500, 1.0)
    upi_txns = min(features.get("upi_txn_count", 0) / 5000, 1.0)
    upi_velocity = min(100, (upi_payers * 60 + upi_txns * 40) * 100)

    # EPFO: regularity of contributions
    epfo = min(100, features.get("epfo_regular", 0.5) * 100)

    # Debt ratio: inverse of EMI-to-revenue ratio
    emi_ratio = features.get("emi_to_revenue_ratio", 0.3)
    debt_ratio = min(100, max(0, (1 - emi_ratio) * 100))

    return SubScores(
        cash_flow=round(cash_flow, 2),
        gst_compliance=round(gst_compliance, 2),
        upi_velocity=round(upi_velocity, 2),
        epfo=round(epfo, 2),
        debt_ratio=round(debt_ratio, 2),
    )


async def _get_claude_explanation(
    composite_score: float,
    sub_scores: SubScores,
    top_factors: list[ShapFactor],
    risk_band: RiskBand,
) -> str:
    """Call Claude API to generate a plain-English explanation of the score."""
    try:
        import httpx
        settings = get_settings()

        top_factors_text = "\n".join(
            f"- {f.feature}: SHAP value {f.value:+.3f} ({f.impact} impact)"
            for f in top_factors[:3]
        )

        prompt = f"""You are a financial advisor explaining an MSME's Financial Health Score to a small business owner in India.

Score Details:
- Composite Score: {composite_score:.0f}/900 (Risk: {risk_band.value.replace('_', ' ')})
- Cash Flow Score: {sub_scores.cash_flow:.0f}/100
- GST Compliance Score: {sub_scores.gst_compliance:.0f}/100
- UPI Velocity Score: {sub_scores.upi_velocity:.0f}/100
- EPFO Score: {sub_scores.epfo:.0f}/100
- Debt Ratio Score: {sub_scores.debt_ratio:.0f}/100

Top 3 factors influencing the score (from SHAP analysis):
{top_factors_text}

Write a 3-paragraph explanation (max 150 words total):
1. What this score means for their business creditworthiness
2. What is working in their favor (strengths)
3. Two specific, actionable improvement steps they can take

Use simple language. No jargon. Be encouraging but honest."""

        headers = {
            "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
            "Content-Type": "application/json",
        }
        
        payload = {
            "model": settings.OPENROUTER_MODEL,
            "messages": [{"role": "user", "content": prompt}],
            "max_tokens": 300,
        }

        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{settings.OPENROUTER_BASE_URL.rstrip('/')}/chat/completions",
                headers=headers,
                json=payload,
                timeout=30.0,
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]

    except Exception as e:
        logger.error(f"Claude API call failed: {e}")
        # Graceful fallback
        return (
            f"Your Financial Health Score is {composite_score:.0f} out of 900, "
            f"placing you in the {risk_band.value.replace('_', ' ')} category. "
            f"Your strongest area is GST compliance ({sub_scores.gst_compliance:.0f}/100). "
            f"To improve, focus on maintaining regular cash flows and reducing your debt-to-revenue ratio."
        )


async def compute_score(features: dict[str, Any]) -> dict[str, Any]:
    """
    Full scoring pipeline:
    1. Model prediction (default probability)
    2. Composite score (300-900)
    3. Sub-scores (0-100 each)
    4. SHAP explanations
    5. Claude AI narrative

    Returns a dict ready to be stored and returned to the client.
    """
    global _model, _explainer, _feature_names

    # Prepare feature vector
    if _feature_names:
        feature_vector = [features.get(f, 0) for f in _feature_names]
    else:
        feature_vector = [features.get(f, 0) for f in MODEL_FEATURE_NAMES]

    feature_array = np.array([feature_vector])
    feature_df = pd.DataFrame(feature_array, columns=_feature_names or MODEL_FEATURE_NAMES)

    # 1. Model prediction
    if _model is not None:
        default_prob = float(_model.predict_proba(feature_df)[0][1])
    else:
        # Fallback: simple heuristic if model not loaded
        default_prob = 0.15 + (features.get("emi_to_revenue_ratio", 0.3) * 0.5)
        default_prob = min(0.95, max(0.02, default_prob))

    # 2. Composite score: 300-900 range
    composite_score = round(900 - (default_prob * 600), 2)
    composite_score = max(300, min(900, composite_score))

    # 3. Risk band
    risk_band = _get_risk_band(composite_score)

    # 4. Sub-scores
    sub_scores = _compute_sub_scores(features)

    # 5. SHAP values
    shap_values_dict = {}
    top_factors = []

    if _explainer is not None:
        try:
            shap_vals = _explainer.shap_values(feature_df)
            # For binary classification, take class 1 (default) SHAP values
            if isinstance(shap_vals, list):
                shap_arr = shap_vals[1][0]
            else:
                shap_arr = shap_vals[0]

            names = _feature_names or MODEL_FEATURE_NAMES
            shap_values_dict = {
                name: round(float(val), 4) for name, val in zip(names, shap_arr)
            }

            # Top 3 most impactful factors by absolute SHAP value
            sorted_factors = sorted(
                shap_values_dict.items(), key=lambda x: abs(x[1]), reverse=True
            )[:3]
            top_factors = [
                ShapFactor(
                    feature=name,
                    value=val,
                    impact="positive" if val < 0 else "negative"  # Negative SHAP = reduces default prob = good
                )
                for name, val in sorted_factors
            ]
        except Exception as e:
            logger.error(f"SHAP computation failed: {e}")
    else:
        # Fallback SHAP values
        names = _feature_names or MODEL_FEATURE_NAMES
        shap_values_dict = {name: 0.0 for name in names}
        top_factors = [
            ShapFactor(feature="gst_compliance_rate", value=-0.15, impact="positive"),
            ShapFactor(feature="emi_to_revenue_ratio", value=0.12, impact="negative"),
            ShapFactor(feature="upi_inflow_ratio", value=-0.08, impact="positive"),
        ]

    # 6. Claude explanation
    claude_explanation = await _get_claude_explanation(
        composite_score, sub_scores, top_factors, risk_band
    )

    return {
        "composite_score": composite_score,
        "risk_band": risk_band,
        "sub_scores": sub_scores,
        "default_probability": round(default_prob, 4),
        "shap_values": shap_values_dict,
        "top_factors": top_factors,
        "claude_explanation": claude_explanation,
        "model_version": "v1.0",
    }
