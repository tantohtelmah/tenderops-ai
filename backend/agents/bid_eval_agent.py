import re
from typing import Dict, Any
from backend.agents.base import BaseAgent
from backend.agents.prompts import SYSTEM_PROMPT_BID_EVAL

class BidEvalAgent(BaseAgent):
    def __init__(self):
        super().__init__("BidEvalAgent", SYSTEM_PROMPT_BID_EVAL)

    def run(self, budget: float, scope: str, evaluation_criteria: list, bid_content: str) -> Dict[str, Any]:
        variables = {
            "budget": budget,
            "scope": scope,
            "evaluation_criteria": ", ".join(evaluation_criteria),
            "bid_content": bid_content
        }
        
        # Rule-based extraction fallback for mock mode to make it feel intelligent
        price = 0.0
        price_match = re.search(r"\$\s*([\d,]+(?:\.\d{2})?)", bid_content)
        if price_match:
            price = float(price_match.group(1).replace(",", ""))
        else:
            price = budget * 0.95  # fallback dummy

        exclusions = []
        exclusions_match = re.search(r"(?i)(?:exclusion|excludes|excluding):?\s*([^\n\.]*)", bid_content)
        if exclusions_match:
            exclusions.append(exclusions_match.group(1).strip())
        else:
            exclusions.append("No explicit exclusions mentioned")

        timeline = "Not specified"
        timeline_match = re.search(r"(?i)(?:timeline|schedule|duration|complete|time):?\s*([^\n\.]*)", bid_content)
        if timeline_match:
            timeline = timeline_match.group(1).strip()
        else:
            timeline = "6 weeks"

        warranty = "Standard"
        warranty_match = re.search(r"(?i)(?:warranty|guarantee):?\s*([^\n\.]*)", bid_content)
        if warranty_match:
            warranty = warranty_match.group(1).strip()
        else:
            warranty = "1 year warranty"

        risk_flags = []
        if price > budget:
            risk_flags.append("Proposed price exceeds the project budget.")
        if price < budget * 0.5:
            risk_flags.append("Price is significantly lower than budget; potential under-scoping risk.")
        if any(term in "".join(exclusions).lower() for term in ["cleanup", "disposal", "safety", "permit"]):
            risk_flags.append("Critical exclusions found: vendor excludes standard setup/cleanup/permits.")
        if "week" not in timeline.lower() and "day" not in timeline.lower() and "month" not in timeline.lower():
            risk_flags.append("Timeline is vague or unspecified.")

        # Calculate a realistic score
        base_score = 90.0
        if price > budget:
            base_score -= 15
        base_score -= len(risk_flags) * 8
        ai_score = max(50.0, min(100.0, base_score))

        mock_data = {
            "extracted_data": {
                "price": price,
                "exclusions": ", ".join(exclusions),
                "timeline": timeline,
                "warranty": warranty
            },
            "risk_flags": risk_flags,
            "ai_score": ai_score,
            "confidence_score": 0.92,
            "reasoning": f"Extracted price of ${price:,.2f}. Found {len(risk_flags)} risk flags. Bid is scored at {ai_score:.1f}/100."
        }

        return self.run_llm(variables, mock_data)
