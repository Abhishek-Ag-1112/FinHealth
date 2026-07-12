import os
import sys

# Ensure reportlab is available
try:
    from reportlab.pdfgen import canvas
    from reportlab.lib.pagesizes import letter
except ImportError:
    print("❌ Error: reportlab is not installed in the active environment.")
    print("Please run: pip install reportlab")
    sys.exit(1)

def generate_pdf(filepath, title, lines):
    """Generate a clean, simple PDF statement for testing."""
    c = canvas.Canvas(filepath, pagesize=letter)
    
    # Title
    c.setFont("Helvetica-Bold", 16)
    c.drawString(50, 750, title)
    
    c.setStrokeColorRGB(0.7, 0.7, 0.7)
    c.line(50, 735, 550, 735)
    
    # Subtitle
    c.setFont("Helvetica-Oblique", 9)
    c.setFillColorRGB(0.5, 0.5, 0.5)
    c.drawString(50, 720, "CONFIDENTIAL DOCUMENT — SYSTEM EXTRACTED MOCK DATA")
    
    # Content body
    c.setFont("Helvetica", 10)
    c.setFillColorRGB(0.2, 0.2, 0.2)
    
    y = 680
    for line in lines:
        if line.startswith("■"):
            c.setFont("Helvetica-Bold", 10)
            c.drawString(50, y, line)
        else:
            c.setFont("Helvetica", 10)
            c.drawString(50, y, line)
        y -= 25
        if y < 100:
            c.showPage()
            y = 750
            
    c.save()
    print(f"✅ Generated: {filepath}")

# Create folder
os.makedirs("test_documents", exist_ok=True)

# 1. Generate PRIME Statement
generate_pdf(
    filepath="test_documents/sbi_bank_statement_prime.pdf",
    title="State Bank of India — Current Account Statement (Prime)",
    lines=[
        "■ ACCOUNT INFORMATION",
        "Entity Name: Prime Retailers India Pvt Ltd",
        "Account Number: 33948576100",
        "Currency: INR (Indian Rupee)",
        "Branch: Corporate Branch, Mumbai",
        "",
        "■ CORE FINANCIAL PARAMETERS",
        "Average Monthly Balance: INR 9,80,000.00",
        "Estimated Monthly Revenue: INR 35,00,000.00",
        "GST Compliance Rate: 98%",
        "UPI Inflow Ratio: 90%",
        "Regular EPFO Payroll Stream: Active",
        "Outstanding EMIs to Revenue: 8%",
        "",
        "■ AUDIT LOGS SUMMARY",
        "This profile represents a highly creditworthy business with high balance retention,",
        "exceptionally low debt-to-revenue ratio, and strong transactional velocity."
    ]
)

# 2. Generate SUB-PRIME Statement
generate_pdf(
    filepath="test_documents/hdfc_bad_credit.pdf",
    title="HDFC Bank — Current Account Statement (Sub-Prime)",
    lines=[
        "■ ACCOUNT INFORMATION",
        "Entity Name: Local General Store",
        "Account Number: 501002349586",
        "Currency: INR (Indian Rupee)",
        "Branch: Sector 15 Branch, Noida",
        "",
        "■ CORE FINANCIAL PARAMETERS",
        "Average Monthly Balance: INR 12,000.00",
        "Estimated Monthly Revenue: INR 4,50,000.00",
        "GST Compliance Rate: 55%",
        "UPI Inflow Ratio: 40%",
        "Regular EPFO Payroll Stream: Irregular / Inactive",
        "Outstanding EMIs to Revenue: 52%",
        "",
        "■ AUDIT LOGS SUMMARY",
        "This profile represents a high-risk borrower characterized by thin average balances,",
        "weak digital payment inflow density, and critically high EMI payout margins."
    ]
)

# 3. Generate STANDARD Statement
generate_pdf(
    filepath="test_documents/standard_statement.pdf",
    title="ICICI Bank — Current Account Statement (Standard)",
    lines=[
        "■ ACCOUNT INFORMATION",
        "Entity Name: Sunrise Enterprises",
        "Account Number: 000405968371",
        "Currency: INR (Indian Rupee)",
        "Branch: Gachibowli, Hyderabad",
        "",
        "■ CORE FINANCIAL PARAMETERS",
        "Average Monthly Balance: INR 2,40,000.00",
        "Estimated Monthly Revenue: INR 12,00,000.00",
        "GST Compliance Rate: 82%",
        "UPI Inflow Ratio: 75%",
        "Regular EPFO Payroll Stream: Semi-regular",
        "Outstanding EMIs to Revenue: 22%",
        "",
        "■ AUDIT LOGS SUMMARY",
        "This profile represents an average, stable business profile with regular cash flow,",
        "moderate tax compliance streaking, and standard debt ratio boundaries."
    ]
)

# 4. Generate GSTR-3B Return PDF (Real Tax Layout)
generate_pdf(
    filepath="test_documents/gst_return_prime.pdf",
    title="GOVERNMENT OF INDIA — FORM GSTR-3B [Rule 61(5)]",
    lines=[
        "■ GSTIN & ENTITY DETAILS",
        "GSTIN: 27AAAAA1111A1Z1",
        "Legal Name: Prime Retailers India Pvt Ltd",
        "Filing Year: 2026-2027",
        "",
        "■ 3.1 DETAILS OF OUTWARD SUPPLIES (SALES)",
        "Estimated Monthly Revenue: INR 35,00,000.00",
        "GST Compliance Rate: 98.0%",
        "",
        "■ FILING RECORD STATUS",
        "Filing Status: Filed On-Time",
        "Filing Date: 2026-06-10",
        "Filing Reference Number: AA270626019582",
        "",
        "■ AUDIT METRICS",
        "This tax log serves as verified evidence of consistent fiscal filing compliance."
    ]
)

# 5. Generate EPFO ECR Challan Text File (Real EPFO Format)
challan_path = "test_documents/epfo_challan_12_employees.txt"
try:
    with open(challan_path, "w", encoding="utf-8") as f:
        # Standard EPFO ECR file layout: UAN#~#MemberName#~#Wages#~#EPF_Contribution#~#...
        for i in range(1, 13):
            f.write(f"1009847581{i:02d}#~#Employee_Name_{i}#~#15000#~#1800#~#1800#~#0#~#0#~#0#~#Active\n")
    print(f"✅ Generated: {challan_path}")
except Exception as e:
    print(f"❌ Failed to generate EPFO challan: {e}")

print("\n🎉 Done! Three test documents and two real-world simulation logs have been generated in the './test_documents/' folder.")
