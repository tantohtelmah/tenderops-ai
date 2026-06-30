from typing import Dict, Any
from backend.agents.base import BaseAgent
from backend.agents.prompts import SYSTEM_PROMPT_PREQUAL

class PrequalAgent(BaseAgent):
    def __init__(self):
        super().__init__("PrequalAgent", SYSTEM_PROMPT_PREQUAL)

    def run(self, vendor_name: str, trade: str, service_area: str, insurance_valid: bool, license_valid: bool) -> Dict[str, Any]:
        variables = {
            "vendor_name": vendor_name,
            "trade": trade,
            "service_area": service_area,
            "insurance_valid": "VALID" if insurance_valid else "INVALID",
            "license_valid": "VALID" if license_valid else "INVALID"
        }
        
        # Automatic rule: if insurance or license is invalid, compliance is 0 and status is REJECTED
        is_compliant = insurance_valid and license_valid
        
        if not is_compliant:
            mock_data = {
                "status": "REJECTED",
                "compliance_score": 0.0,
                "risk_score": 1.0,
                "justification": f"Vendor '{vendor_name}' fails compliance requirements: "
                                f"{'Insurance is expired or invalid' if not insurance_valid else ''} "
                                f"{'License is missing or inactive' if not license_valid else ''}.",
                "confidence_score": 1.0,
                "reasoning": "Hard failure triggered due to critical compliance violations (invalid license or insurance)."
            }
        else:
            mock_data = {
                "status": "QUALIFIED",
                "compliance_score": 0.95,
                "risk_score": 0.15,
                "justification": f"Vendor '{vendor_name}' meets prequalification thresholds. "
                                f"Active trade registry for '{trade}' in '{service_area}' verified. "
                                f"Active commercial general liability insurance confirmed.",
                "confidence_score": 0.98,
                "reasoning": "All required credentials are in order. Low operational risk profile."
            }
            
        return self.run_llm(variables, mock_data)
