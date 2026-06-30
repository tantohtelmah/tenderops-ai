from typing import Dict, Any
from backend.agents.base import BaseAgent
from backend.agents.prompts import SYSTEM_PROMPT_INTAKE

class IntakeAgent(BaseAgent):
    def __init__(self):
        super().__init__("IntakeAgent", SYSTEM_PROMPT_INTAKE)

    def run(self, building_name: str, service_type: str, urgency: str, budget: float, raw_scope: str) -> Dict[str, Any]:
        variables = {
            "building_name": building_name,
            "service_type": service_type,
            "urgency": urgency,
            "budget": budget,
            "raw_scope": raw_scope
        }
        
        # Prepare mock responses in case LLM is unavailable
        missing_questions = []
        if not raw_scope or len(raw_scope.strip()) < 20:
            missing_questions.append("Can you provide more details about the specific areas of the building requiring service?")
        if budget <= 0:
            missing_questions.append("Is there an approximate budget threshold or cost limit for this project?")
        
        mock_data = {
            "scope": f"### Scope of Work: {service_type} at {building_name}\n\n"
                     f"**1. Project Summary:**\nProvide professional {service_type} services for {building_name}. The project is classified as **{urgency}** urgency.\n\n"
                     f"**2. Detailed Requirements:**\n"
                     f"- Complete full site inspection of existing systems.\n"
                     f"- Repair or replace any elements failing standard operating codes.\n"
                     f"- Adhere to local safety regulations and commercial building compliance.\n"
                     f"- Clean up site post-work and dispose of waste material responsibly.\n\n"
                     f"**3. Logistics & Site Access:**\n"
                     f"- Working hours must be coordinated with facility management.\n"
                     f"- Work area must be cordoned off to prevent tenant disruption.",
            "tender_requirements": [
                "Active business license in local jurisdiction.",
                "Commercial General Liability Insurance of at least $2,000,000.",
                "Workers' Compensation Insurance matching statutory limits.",
                "Lead technician must have at least 5 years of relevant trade experience."
            ],
            "evaluation_criteria": [
                "Cost/Bid Price Competitiveness (40%)",
                "Technical Capability & Past Experience (30%)",
                "Proposed Timeline and Schedule (20%)",
                "Warranty Length & Coverage Terms (10%)"
            ],
            "missing_questions": missing_questions,
            "confidence_score": 0.95,
            "reasoning": f"Constructed scope structure for {service_type}. Flagged {len(missing_questions)} clarifications."
        }
        
        return self.run_llm(variables, mock_data)
