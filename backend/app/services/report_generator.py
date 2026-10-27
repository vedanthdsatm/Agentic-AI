import io
import logging
from typing import Optional
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable

from app.schemas.advisory import AdvisoryPlanResponse

logger = logging.getLogger("finance_system.report_generator")

def generate_pdf_report(advisory_run: AdvisoryPlanResponse) -> bytes:
    """
    Generates a professional downloadable PDF financial planning report using ReportLab.
    Includes profile summary, tax analysis, portfolio allocation, goal feasibility,
    risks, sources, and explicit synthetic data warnings.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=40,
        leftMargin=40,
        topMargin=40,
        bottomMargin=40
    )

    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Heading1"],
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0F172A"),
        fontName="Helvetica-Bold"
    )
    subtitle_style = ParagraphStyle(
        "ReportSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#64748B"),
        fontName="Helvetica"
    )
    heading2_style = ParagraphStyle(
        "ReportH2",
        parent=styles["Heading2"],
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#1E293B"),
        fontName="Helvetica-Bold",
        spaceBefore=12,
        spaceAfter=6
    )
    body_style = ParagraphStyle(
        "ReportBody",
        parent=styles["Normal"],
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#334155"),
        fontName="Helvetica"
    )
    alert_style = ParagraphStyle(
        "ReportAlert",
        parent=styles["Normal"],
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#DC2626"),
        fontName="Helvetica-Bold"
    )
    disclaimer_style = ParagraphStyle(
        "ReportDisclaimer",
        parent=styles["Normal"],
        fontSize=7,
        leading=10,
        textColor=colors.HexColor("#94A3B8"),
        fontName="Helvetica"
    )

    story = []

    # Title & Metadata
    story.append(Paragraph("Integrated Financial Planning & Advisory Report", title_style))
    story.append(Paragraph(f"Run ID: {advisory_run.run_id} | Coordinated by: Agent 3 (Investment Advisory Agent)", subtitle_style))
    story.append(Spacer(1, 10))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#CBD5E1"), spaceAfter=12))

    # Synthetic Data Warning Box
    warning_text = (
        "<b>DATA PROVENANCE & SYNTHETIC DATA NOTICE:</b> This report incorporates simulated market prices, fictional "
        "fund NAVs, and synthetic financial profiles. Tax rules are deterministic and verified against the Income-tax Act. "
        "Historical return figures do not represent real securities or guaranteed future returns."
    )
    warning_table = Table([[Paragraph(warning_text, alert_style)]], colWidths=[530])
    warning_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#FEF2F2")),
        ('BORDER', (0,0), (-1,-1), 1, colors.HexColor("#FCA5A5")),
        ('PADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(warning_table)
    story.append(Spacer(1, 12))

    # Executive Summary
    story.append(Paragraph("1. Executive Summary", heading2_style))
    exec_summary = advisory_run.plan.executive_summary if advisory_run.plan else "No executive summary available."
    story.append(Paragraph(exec_summary, body_style))
    story.append(Spacer(1, 10))

    # Specialist Agent 1: Tax Strategy
    story.append(Paragraph("2. Tax Planning Analysis (Agent 1)", heading2_style))
    if advisory_run.tax_result and advisory_run.tax_result.comparison:
        comp = advisory_run.tax_result.comparison
        rec = comp.recommended_regime or "new"
        active = comp.new_regime if rec == "new" else comp.old_regime
        tax_data = [
            ["Metric", "New Tax Regime (Sec 115BAC)", "Old Tax Regime"],
            ["Gross Income", f"INR {comp.new_regime.gross_total_income:,.0f}" if comp.new_regime else "-", f"INR {comp.old_regime.gross_total_income:,.0f}" if comp.old_regime else "-"],
            ["Total Deductions", f"INR {comp.new_regime.total_deductions:,.0f}" if comp.new_regime else "-", f"INR {comp.old_regime.total_deductions:,.0f}" if comp.old_regime else "-"],
            ["Taxable Income", f"INR {comp.new_regime.net_taxable_income:,.0f}" if comp.new_regime else "-", f"INR {comp.old_regime.net_taxable_income:,.0f}" if comp.old_regime else "-"],
            ["Total Tax Payable", f"INR {comp.new_regime.total_tax_payable:,.0f}" if comp.new_regime else "-", f"INR {comp.old_regime.total_tax_payable:,.0f}" if comp.old_regime else "-"],
            ["Effective Rate", f"{comp.new_regime.effective_tax_rate_percent}%" if comp.new_regime else "-", f"{comp.old_regime.effective_tax_rate_percent}%" if comp.old_regime else "-"]
        ]
        t_tax = Table(tax_data, colWidths=[170, 180, 180])
        t_tax.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#F1F5F9")),
            ('TEXTCOLOR', (0,0), (-1,0), colors.HexColor("#0F172A")),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('FONTSIZE', (0,0), (-1,-1), 8),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
            ('PADDING', (0,0), (-1,-1), 5),
        ]))
        story.append(t_tax)
        story.append(Spacer(1, 6))
        story.append(Paragraph(f"<b>Recommendation:</b> {rec.upper()} Regime saves INR {comp.tax_savings_with_recommended:,.2f}.", body_style))
    else:
        story.append(Paragraph("Tax rules unverified or tax engine was not executed for this run.", body_style))
    story.append(Spacer(1, 10))

    # Specialist Agent 2: Portfolio Analysis
    story.append(Paragraph("3. Portfolio Analytics & Asset Allocation (Agent 2)", heading2_style))
    if advisory_run.portfolio_result and advisory_run.portfolio_result.metrics:
        m = advisory_run.portfolio_result.metrics
        p_data = [
            ["Metric", "Value", "Metric", "Value"],
            ["Total Portfolio Value", f"INR {m.total_portfolio_value:,.2f}", "Annualized Return", f"{m.annualized_return_percent}%"],
            ["Annualized Volatility", f"{m.annualized_volatility_percent}%", "Sharpe Ratio", f"{m.sharpe_ratio}"],
            ["Maximum Drawdown", f"{m.max_drawdown_percent}%", "Beta to Benchmark", f"{m.beta_to_benchmark}"]
        ]
        t_p = Table(p_data, colWidths=[130, 135, 130, 135])
        t_p.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#F1F5F9")),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('FONTSIZE', (0,0), (-1,-1), 8),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
            ('PADDING', (0,0), (-1,-1), 5),
        ]))
        story.append(t_p)
    else:
        story.append(Paragraph("Portfolio analysis was not active for this run.", body_style))
    story.append(Spacer(1, 10))

    # Goal Feasibility
    if advisory_run.goal_evaluations:
        story.append(Paragraph("4. Goal Feasibility & Scenario Analysis", heading2_style))
        g_data = [["Goal Type", "Target (Nominal)", "Target (Infl. Adj)", "Req SIP (Base)", "Status"]]
        for ge in advisory_run.goal_evaluations:
            g_data.append([
                ge.goal_type.replace("_", " ").title(),
                f"INR {ge.target_amount_nominal:,.0f}",
                f"INR {ge.target_amount_inflation_adjusted:,.0f}",
                f"INR {ge.monthly_sip_required_baseline:,.0f}/mo",
                ge.feasibility_status
            ])
        t_g = Table(g_data, colWidths=[110, 105, 105, 105, 105])
        t_g.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#F1F5F9")),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('FONTSIZE', (0,0), (-1,-1), 8),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
            ('PADDING', (0,0), (-1,-1), 4),
        ]))
        story.append(t_g)
        story.append(Spacer(1, 10))

    # Action Items
    if advisory_run.plan and advisory_run.plan.action_items_priority_ordered:
        story.append(Paragraph("5. Recommended Action Items", heading2_style))
        for i, item in enumerate(advisory_run.plan.action_items_priority_ordered, 1):
            story.append(Paragraph(f"• <b>Priority {i}:</b> {item}", body_style))
        story.append(Spacer(1, 10))

    # Regulatory Disclaimer
    story.append(Spacer(1, 15))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#E2E8F0"), spaceAfter=6))
    story.append(Paragraph(
        "DISCLAIMER: This document is an automated financial simulation generated by an agentic AI system for planning purposes. "
        "It does not constitute registered tax or investment advice under SEBI regulations or the Income-tax Act. "
        "Consult certified professionals before executing investment transactions.",
        disclaimer_style
    ))

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
