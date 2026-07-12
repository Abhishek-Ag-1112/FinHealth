from typing import List, Optional
from pydantic import BaseModel

class LoanProduct(BaseModel):
    id: str
    lender: str
    name: str
    max_amount: float
    interest_rate: float
    term_months: int
    product_type: str

# Pre-defined loan products catalog
LOAN_CATALOG = [
    {
        "id": "sbi-wc-unsecured",
        "lender": "State Bank of India",
        "name": "MSME Unsecured Working Capital Loan",
        "max_amount": 2500000.0,
        "interest_rate": 10.5,
        "term_months": 36,
        "product_type": "Working Capital",
    },
    {
        "id": "hdfc-cl-business",
        "lender": "HDFC Bank",
        "name": "Business Growth Credit Line",
        "max_amount": 1500000.0,
        "interest_rate": 11.25,
        "term_months": 24,
        "product_type": "Credit Line",
    },
    {
        "id": "icici-equip-finance",
        "lender": "ICICI Bank",
        "name": "Machinery & Equipment Term Loan",
        "max_amount": 1000000.0,
        "interest_rate": 12.0,
        "term_months": 60,
        "product_type": "Term Loan",
    },
    {
        "id": "sidbi-green-msme",
        "lender": "SIDBI",
        "name": "Green MSME Solar & Energy Efficiency Scheme",
        "max_amount": 3000000.0,
        "interest_rate": 8.75,
        "term_months": 84,
        "product_type": "Term Loan",
    },
    {
        "id": "mufin-merchant-advance",
        "lender": "Mufin Finance (NBFC)",
        "name": "UPI Daily Settlement Cash Advance",
        "max_amount": 300000.0,
        "interest_rate": 16.5,
        "term_months": 12,
        "product_type": "Merchant Cash Advance",
    },
]

def match_loan_products(score: float, risk_band: str) -> List[LoanProduct]:
    """
    Match an MSME to eligible loan products based on their Credit score.
    Higher score unlocks better rates and higher credit limits.
    """
    eligible = []
    
    # Very High Risk / default scores below 500 do not qualify for pre-approved automated offers
    if score < 500:
        return []

    for prod in LOAN_CATALOG:
        # Base eligibility rules
        if risk_band == "LOW_RISK":
            # Low Risk qualifies for everything with best rates
            rate = prod["interest_rate"]
            amount = prod["max_amount"]
            eligible.append(
                LoanProduct(
                    id=prod["id"],
                    lender=prod["lender"],
                    name=prod["name"],
                    max_amount=amount,
                    interest_rate=rate,
                    term_months=prod["term_months"],
                    product_type=prod["product_type"]
                )
            )
        elif risk_band == "MEDIUM_RISK":
            # Medium Risk qualifies for most loans, but with a +1.5% interest rate premium and 70% max loan amount cap
            if prod["id"] == "sidbi-green-msme":
                continue # SIDBI requires Low Risk
            rate = prod["interest_rate"] + 1.5
            amount = prod["max_amount"] * 0.7
            eligible.append(
                LoanProduct(
                    id=prod["id"],
                    lender=prod["lender"],
                    name=prod["name"],
                    max_amount=amount,
                    interest_rate=rate,
                    term_months=prod["term_months"],
                    product_type=prod["product_type"]
                )
            )
        elif risk_band == "HIGH_RISK":
            # High Risk only qualifies for Equipment term loans and NBFC Merchant Cash Advance
            if prod["id"] in ["icici-equip-finance", "mufin-merchant-advance"]:
                rate = prod["interest_rate"] + 3.0
                amount = prod["max_amount"] * 0.5
                eligible.append(
                    LoanProduct(
                        id=prod["id"],
                        lender=prod["lender"],
                        name=prod["name"],
                        max_amount=amount,
                        interest_rate=rate,
                        term_months=prod["term_months"],
                        product_type=prod["product_type"]
                    )
                )

    return eligible
