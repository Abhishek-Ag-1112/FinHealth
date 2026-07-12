from pydantic import BaseModel, Field

class ScoreSimulationRequest(BaseModel):
    monthly_revenue: float = Field(..., description="Monthly Revenue in INR")
    gst_compliance_rate: float = Field(..., description="GST filing compliance rate (0.0 to 1.0)")
    upi_inflow_ratio: float = Field(..., description="UPI inflow to total revenue ratio (0.0 to 1.0)")
    upi_unique_payers: int = Field(..., description="Unique UPI payers count")
    upi_txn_count: int = Field(..., description="Total UPI transaction count")
    epfo_regular: float = Field(..., description="EPFO contribution regularity (0.0 to 1.0)")
    employee_count: int = Field(..., description="Total workforce employee count")
    emi_to_revenue_ratio: float = Field(..., description="EMI to monthly revenue ratio (0.0 to 1.0)")
    credit_history_months: int = Field(..., description="Credit history duration in months")
    bank_balance_avg: float = Field(..., description="Average bank balance in INR")
