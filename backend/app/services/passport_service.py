"""
Passport service — handles cryptographic signing, decoding of verification tokens,
and generation of the verifiable PDF Credit Passport with embedded QR codes.
"""

import io
import json
import base64
import hmac
import hashlib
import logging
from datetime import datetime
from typing import Any, Dict

from app.config import get_settings

logger = logging.getLogger(__name__)

# Try to import PDF generation libraries (fallbacks handled gracefully if not installed yet)
try:
    import qrcode
    from reportlab.lib.pagesizes import letter
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib import colors
    PDF_LIBS_AVAILABLE = True
except ImportError:
    PDF_LIBS_AVAILABLE = False
    logger.warning("PDF generation dependencies (reportlab/qrcode) are not installed. PDF features will raise ImportError.")


def generate_passport_token(
    msme_id: str,
    business_name: str,
    score: float,
    risk_band: str,
    computed_at: str,
    sub_scores: Dict[str, float]
) -> str:
    """
    Generate a cryptographically signed token containing core score metrics.
    Algorithm: HMAC-SHA256(JWT_SECRET, Base64Url(JSON_Payload))
    """
    settings = get_settings()
    
    # Minimize payload size for dense QR codes
    payload = {
        "id": msme_id,
        "name": business_name,
        "score": round(score, 1),
        "risk": risk_band,
        "date": computed_at,
        "subs": {
            "cf": sub_scores.get("cash_flow", 0),
            "gst": sub_scores.get("gst_compliance", 0),
            "upi": sub_scores.get("upi_velocity", 0),
            "epf": sub_scores.get("epfo", 0),
            "dr": sub_scores.get("debt_ratio", 0)
        }
    }
    
    payload_json = json.dumps(payload, separators=(',', ':'))
    payload_bytes = payload_json.encode('utf-8')
    payload_b64 = base64.urlsafe_b64encode(payload_bytes).decode('utf-8').rstrip('=')
    
    # Compute signature
    key = settings.JWT_SECRET.encode('utf-8')
    sig = hmac.new(key, payload_bytes, hashlib.sha256).hexdigest()
    
    return f"{payload_b64}.{sig}"


def verify_passport_token(token: str) -> Dict[str, Any]:
    """
    Verify the HMAC signature of a passport token and return the decoded payload.
    No database queries are executed.
    """
    settings = get_settings()
    try:
        parts = token.split('.')
        if len(parts) != 2:
            raise ValueError("Invalid token format")
            
        payload_b64, signature = parts
        
        # Add padding back for base64 decoding
        padding = '=' * (4 - len(payload_b64) % 4)
        payload_bytes = base64.urlsafe_b64decode((payload_b64 + padding).encode('utf-8'))
        
        # Verify HMAC
        key = settings.JWT_SECRET.encode('utf-8')
        expected_sig = hmac.new(key, payload_bytes, hashlib.sha256).hexdigest()
        
        if not hmac.compare_digest(signature, expected_sig):
            raise ValueError("Signature verification failed")
            
        payload = json.loads(payload_bytes.decode('utf-8'))
        
        # Format payload to be user-friendly for client response
        subs = payload.get("subs", {})
        return {
            "msme_id": payload.get("id"),
            "business_name": payload.get("name"),
            "composite_score": payload.get("score"),
            "risk_band": payload.get("risk"),
            "computed_at": payload.get("date"),
            "sub_scores": {
                "cash_flow": subs.get("cf", 0),
                "gst_compliance": subs.get("gst", 0),
                "upi_velocity": subs.get("upi", 0),
                "epfo": subs.get("epf", 0),
                "debt_ratio": subs.get("dr", 0)
            },
            "verified": True
        }
    except Exception as e:
        logger.error(f"Verification of passport token failed: {e}")
        raise ValueError("Invalid or tampered Credit Passport token")


def generate_passport_pdf(
    msme_id: str,
    business_name: str,
    score: float,
    risk_band: str,
    computed_at: str,
    sub_scores: Dict[str, float]
) -> bytes:
    """
    Generate a beautiful, cryptographically verifiable PDF Credit Passport
    containing core credit health statistics and a scannable verification QR code.
    """
    if not PDF_LIBS_AVAILABLE:
        raise ImportError("PDF generation dependencies are missing. Run pip install reportlab qrcode.")
        
    settings = get_settings()
    
    # 1. Generate Token & Verification URL
    token = generate_passport_token(msme_id, business_name, score, risk_band, computed_at, sub_scores)
    verification_url = f"{settings.FRONTEND_ORIGIN}/verify-passport?token={token}"
    
    # 2. Generate QR Code in memory
    qr = qrcode.QRCode(version=1, error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=4, border=1)
    qr.add_data(verification_url)
    qr.make(fit=True)
    qr_img = qr.make_image(fill_color="black", back_color="white")
    
    qr_buffer = io.BytesIO()
    qr_img.save(qr_buffer, format="PNG")
    qr_buffer.seek(0)
    
    # 3. Create PDF layout
    pdf_buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        pdf_buffer,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36
    )
    
    styles = getSampleStyleSheet()
    
    # Custom premium styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        textColor=colors.HexColor('#ffffff'),
        alignment=1, # Center
        spaceAfter=5
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.HexColor('#99f6e4'), # light teal
        alignment=1, # Center
        spaceAfter=15
    )
    
    section_title = ParagraphStyle(
        'SecTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        textColor=colors.HexColor('#0f172a'), # slate-900
        spaceBefore=12,
        spaceAfter=8,
        borderPadding=2
    )
    
    body_bold = ParagraphStyle(
        'BodyBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        textColor=colors.HexColor('#334155')
    )
    
    body_text = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.HexColor('#475569')
    )
    
    score_display = ParagraphStyle(
        'ScoreVal',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=42,
        textColor=colors.HexColor('#0d9488'), # primary teal
        alignment=1
    )
    
    risk_display = ParagraphStyle(
        'RiskBandText',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        textColor=colors.HexColor('#0f766e'),
        alignment=1
    )
    
    footer_text = ParagraphStyle(
        'FooterText',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8,
        textColor=colors.HexColor('#94a3b8'),
        alignment=1
    )

    story = []
    
    # ── HEADER BANNER (Dark Teal Background) ─────────────────
    header_data = [
        [Paragraph("MSME FINANCIAL HEALTH SCORE", title_style)],
        [Paragraph("CRYPTOGRAPHICALLY VERIFIABLE CREDIT PASSPORT", subtitle_style)]
    ]
    header_table = Table(header_data, colWidths=[540])
    header_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#0f172a')), # Slate-900
        ('TOPPADDING', (0,0), (-1,-1), 18),
        ('BOTTOMPADDING', (0,0), (-1,-1), 18),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 20))
    
    # ── CORE DATA COLUMNS (Business Info vs Score) ───────────
    # Format dates
    date_str = datetime.fromisoformat(computed_at.replace("Z", "+00:00")).strftime("%B %d, %Y | %I:%M %p UTC")
    
    left_col = [
        Paragraph("BUSINESS PROFILE", section_title),
        Spacer(1, 4),
        Table([
            [Paragraph("Business Name:", body_bold), Paragraph(business_name, body_text)],
            [Paragraph("MSME ID:", body_bold), Paragraph(msme_id[:18] + "...", body_text)],
            [Paragraph("Issuance Date:", body_bold), Paragraph(date_str, body_text)],
            [Paragraph("Report Version:", body_bold), Paragraph("v1.0 (Signed)", body_text)],
        ], colWidths=[100, 180], rowHeights=20)
    ]
    
    right_col = [
        Spacer(1, 10),
        Paragraph(str(round(score)), score_display),
        Paragraph(f"RISK BAND: {risk_band.replace('_', ' ')}", risk_display),
        Spacer(1, 5)
    ]
    
    # Layout left & right side-by-side
    profile_score_table = Table([[left_col, right_col]], colWidths=[280, 260])
    profile_score_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BACKGROUND', (1,0), (1,0), colors.HexColor('#f0fdfa')), # teal-50
        ('BOX', (1,0), (1,0), 1, colors.HexColor('#ccfbf1')), # teal-100 border
        ('BOTTOMPADDING', (1,0), (1,0), 15),
        ('TOPPADDING', (1,0), (1,0), 15),
    ]))
    story.append(profile_score_table)
    story.append(Spacer(1, 20))
    
    # ── SUB-SCORES BREAKDOWN ───────────────────────────────
    story.append(Paragraph("FINANCIAL METRIC BREAKDOWN (0 - 100 SCALE)", section_title))
    
    def get_progress_bar_color(val: float) -> colors.HexColor:
        if val >= 75: return colors.HexColor('#0d9488') # Teal
        if val >= 50: return colors.HexColor('#d97706') # Amber
        return colors.HexColor('#e11d48') # Rose

    subscore_rows = [
        [Paragraph("<b>Credit Dimension</b>", body_bold), Paragraph("<b>Score</b>", body_bold), Paragraph("<b>Strength indicator</b>", body_bold)]
    ]
    
    sub_scores_map = [
        ("Cash Flow Stability", sub_scores.get("cash_flow", 0)),
        ("GST Compliance Rate", sub_scores.get("gst_compliance", 0)),
        ("UPI Transaction Velocity", sub_scores.get("upi_velocity", 0)),
        ("EPFO Payroll Regularity", sub_scores.get("epfo", 0)),
        ("Debt Ratio Health", sub_scores.get("debt_ratio", 0))
    ]
    
    for label, val in sub_scores_map:
        color = get_progress_bar_color(val)
        bar_text = f"<font color='{color.hexval()}'>■■■■■■■■■■</font>"
        # Scale block count by value
        blocks = int(val / 10)
        bar_text = f"<font color='{color.hexval()}'>{'■' * blocks}</font><font color='#e2e8f0'>{'■' * (10 - blocks)}</font>"
        
        subscore_rows.append([
            Paragraph(label, body_text),
            Paragraph(f"{val:.1f}/100", body_bold),
            Paragraph(bar_text, body_text)
        ])
        
    subscore_table = Table(subscore_rows, colWidths=[200, 100, 240], rowHeights=22)
    subscore_table.setStyle(TableStyle([
        ('LINEBELOW', (0,0), (-1,-1), 0.5, colors.HexColor('#f1f5f9')),
        ('LINEBELOW', (0,0), (-1,0), 1.5, colors.HexColor('#cbd5e1')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('TOPPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(subscore_table)
    story.append(Spacer(1, 25))
    
    # ── CRYPTOGRAPHIC TRUST & VERIFICATION FOOTER ────────────
    verification_desc = (
        "<b>Verifiable Cryptographic Signature:</b><br/>"
        "This credit health statement is cryptographically signed using an HMAC-SHA256 key managed by the "
        "MSME FinHealth platform. It contains a self-verifying payload. Lenders can scan the QR code to "
        "verify the authenticity of this score and view the official registry. If any score value or business details "
        "in this PDF have been tampered with, verification will fail immediately."
    )
    
    ver_para = Paragraph(verification_desc, ParagraphStyle(
        'VerPara',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        textColor=colors.HexColor('#475569'),
        leading=13
    ))
    
    qr_img_flowable = Image(qr_buffer, width=110, height=110)
    
    bottom_table = Table([[ver_para, qr_img_flowable]], colWidths=[400, 140])
    bottom_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')), # Slate-50
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#e2e8f0')), # Slate-200 border
        ('PADDING', (0,0), (-1,-1), 12),
    ]))
    
    story.append(bottom_table)
    story.append(Spacer(1, 20))
    
    # Hash check
    story.append(Paragraph(f"SHA-256 Checksum: {hashlib.sha256(token.encode()).hexdigest()}", footer_text))
    
    # Build Document
    doc.build(story)
    pdf_bytes = pdf_buffer.getvalue()
    
    return pdf_bytes
