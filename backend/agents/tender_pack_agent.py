from typing import Dict, Any
from backend.agents.base import BaseAgent
from backend.agents.prompts import SYSTEM_PROMPT_TENDER_PACK

class TenderPackAgent(BaseAgent):
    def __init__(self):
        super().__init__("TenderPackAgent", SYSTEM_PROMPT_TENDER_PACK)

    def run(self, building_name: str, service_type: str, scope: str, tender_requirements: list, deadline: str) -> Dict[str, Any]:
        req_str = "\n".join([f"- {r}" for r in tender_requirements])
        variables = {
            "building_name": building_name,
            "service_type": service_type,
            "scope": scope,
            "tender_requirements": req_str,
            "deadline": deadline
        }
        
        mock_data = {
            "tender_document": f"# INVITATION TO TENDER (ITT)\n\n"
                               f"**Project Name:** {service_type} Services at {building_name}\n"
                               f"**Issue Date:** [CURRENT_DATE]\n"
                               f"**Submission Deadline:** {deadline}\n\n"
                               f"## 1. Introduction\n"
                               f"Building management invites qualified vendors to submit a bid for {service_type} services at {building_name}. "
                               f"We expect high standards of compliance, quality, and prompt communication.\n\n"
                               f"## 2. Scope of Work\n"
                               f"{scope}\n\n"
                               f"## 3. Prequalification Requirements\n"
                               f"{req_str}\n\n"
                               f"## 4. Instructions to Bidders\n"
                               f"- All bids must be submitted through the portal before the deadline.\n"
                               f"- Provide detailed cost breakdown, timeline, warranty terms, and exclusions.",
            "submission_template": f"# BID SUBMISSION TEMPLATE\n\n"
                                  f"**Vendor Name:** [Insert Company Name]\n"
                                  f"**Tender Reference:** {service_type} - {building_name}\n\n"
                                  f"### 1. Total Price Proposal\n"
                                  f"Total cost: $[Insert Amount] USD\n\n"
                                  f"### 2. Timeline\n"
                                  f"Start Date: [Insert Date]\n"
                                  f"Completion Date: [Insert Date]\n\n"
                                  f"### 3. Exclusions & Notes\n"
                                  f"List all exclusions (e.g., permits, out-of-scope work):\n- \n\n"
                                  f"### 4. Warranty & Guarantee\n"
                                  f"Describe your warranty terms:\n- ",
            "confidence_score": 0.95,
            "reasoning": "Standard commercial tendering format used. Drafted ITT and Bid templates matching project requirements."
        }
        
        return self.run_llm(variables, mock_data)
