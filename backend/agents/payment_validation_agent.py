import json
from typing import Dict, Any
from backend.agents.base import BaseAgent
from backend.agents.prompts import SYSTEM_PROMPT_PAYMENT_VAL

class PaymentValidationAgent(BaseAgent):
    def __init__(self):
        super().__init__("PaymentValidationAgent", SYSTEM_PROMPT_PAYMENT_VAL)

    def run(self, contract_value: float, payment_schedule: str, invoice_amount: float, milestone_or_date: str, invoice_text: str) -> Dict[str, Any]:
        # payment_schedule is expected to be a JSON string or descriptive text
        variables = {
            "contract_value": contract_value,
            "payment_schedule": payment_schedule,
            "invoice_amount": invoice_amount,
            "milestone_or_date": milestone_or_date,
            "invoice_text": invoice_text
        }

        # Local rule-based anomaly detection for mock fallback
        anomaly_flag = False
        anomaly_reasons = []

        # Try to parse payment schedule if it is JSON
        schedule_list = []
        try:
            schedule_list = json.loads(payment_schedule)
        except Exception:
            pass

        # Check if amount is abnormally large compared to contract value
        if invoice_amount > contract_value:
            anomaly_flag = True
            anomaly_reasons.append(f"Invoice amount (${invoice_amount:,.2f}) exceeds total contract value (${contract_value:,.2f}).")

        # If schedule is parsed, find matching milestone
        matched_milestone = None
        if schedule_list:
            for milestone in schedule_list:
                if milestone_or_date.lower() in milestone.get("name", "").lower() or milestone_or_date.lower() in milestone.get("description", "").lower():
                    matched_milestone = milestone
                    break
            
            if matched_milestone:
                expected_amount = matched_milestone.get("amount", 0.0)
                # Check for tolerance (e.g. 1%)
                if invoice_amount > expected_amount * 1.01:
                    anomaly_flag = True
                    anomaly_reasons.append(f"Invoice amount (${invoice_amount:,.2f}) exceeds the contractually scheduled milestone amount (${expected_amount:,.2f}) for '{milestone_or_date}'.")
            else:
                anomaly_flag = True
                anomaly_reasons.append(f"Milestone '{milestone_or_date}' was not found in the approved contract payment schedule.")

        # Check text for suspicious keywords
        invoice_lower = invoice_text.lower()
        if "surcharge" in invoice_lower or "service charge" in invoice_lower or "convenience fee" in invoice_lower:
            anomaly_flag = True
            anomaly_reasons.append("Invoice text contains unapproved surcharges, service charges, or processing fees.")
        if "administrative fee" in invoice_lower:
            anomaly_flag = True
            anomaly_reasons.append("Invoice text contains unapproved administrative fees.")

        # Finalize report
        reason_str = "; ".join(anomaly_reasons) if anomaly_flag else None
        
        mock_data = {
            "anomaly_flag": anomaly_flag,
            "anomaly_reason": reason_str,
            "validation_report": f"### Invoice Audit Report\n\n"
                                 f"- **Contract Value:** ${contract_value:,.2f}\n"
                                 f"- **Invoice Claim:** ${invoice_amount:,.2f} for milestone/date '{milestone_or_date}'\n"
                                 f"- **Audit Status:** {'🔴 ANOMALY DETECTED' if anomaly_flag else '🟢 VALIDATED - MATCHES SCHEDULE'}\n\n"
                                 f"#### Audit Findings:\n"
                                 f"{'- ' + reason_str if anomaly_flag else '- Invoice amount aligns with payment milestones. No unauthorized fees found.'}\n\n"
                                 f"#### Summary Recommendation:\n"
                                 f"{'DO NOT APPROVE. Request revision from vendor for flagged billing issues.' if anomaly_flag else 'Approved for payment disbursement.'}",
            "confidence_score": 0.95,
            "reasoning": f"Compared invoice value ${invoice_amount:,.2f} against schedule. Checked for surcharges. Anomaly status: {anomaly_flag}."
        }

        return self.run_llm(variables, mock_data)
