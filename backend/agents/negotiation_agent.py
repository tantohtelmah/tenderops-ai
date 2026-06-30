from typing import Dict, Any
from backend.agents.base import BaseAgent
from backend.agents.prompts import SYSTEM_PROMPT_NEGOTIATION

class NegotiationAgent(BaseAgent):
    def __init__(self):
        super().__init__("NegotiationAgent", SYSTEM_PROMPT_NEGOTIATION)

    def run(self, budget: float, scope: str, price: float, timeline: str, exclusions: str, warranty: str, risk_flags: list) -> Dict[str, Any]:
        variables = {
            "budget": budget,
            "scope": scope,
            "price": price,
            "timeline": timeline,
            "exclusions": exclusions,
            "warranty": warranty,
            "risk_flags": ", ".join(risk_flags) if risk_flags else "None"
        }

        mock_data = {
            "risk_report": f"### Contract Risk Report - Project Scope\n\n"
                           f"**1. Price & Liability Exposure:**\n"
                           f"- The proposed price of **${price:,.2f}** represents a substantial commitment. "
                           f"Contract lacks a clear Liquidated Damages (LD) clause for project delays.\n\n"
                           f"**2. Scope & Exclusion Risks:**\n"
                           f"- Exclusions list includes: *'{exclusions}'*. Excluding these items creates a risk of unforeseen change orders. "
                           f"This could inflate the final project cost by 10-15%.\n\n"
                           f"**3. Warranty & Completion:**\n"
                           f"- The warranty term of *'{warranty}'* is standard but should be negotiated to include comprehensive parts and labor coverage. "
                           f"- No performance bond or retention sum (typically 5-10% of contract value withheld until handoff) is specified.",
            "savings_opportunities": [
                f"Request inclusion of key excluded items ('{exclusions}') into the base bid to prevent post-award change orders.",
                "Negotiate a 5% billing retention clause, to be released only after a 30-day post-completion validation period.",
                "Incorporate a delay penalty of $500/day if milestones are missed by more than 7 business days.",
                "Propose extending the warranty period by an additional 12 months at no extra cost in exchange for a prompt 15% mobilization payment."
            ],
            "confidence_score": 0.89,
            "reasoning": "Identified standard contract gaps (retention, delay penalties, change-order exposure on exclusions) and drafted optimization terms."
        }

        return self.run_llm(variables, mock_data)
