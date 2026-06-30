import json
import logging
import datetime
from sqlalchemy.orm import Session
from backend.models.models import (
    Project, Vendor, Bid, TenderPackage, Contract, Payment, ProjectWorkflow, AuditLog
)
from backend.agents.intake_agent import IntakeAgent
from backend.agents.prequal_agent import PrequalAgent
from backend.agents.tender_pack_agent import TenderPackAgent
from backend.agents.bid_eval_agent import BidEvalAgent
from backend.agents.negotiation_agent import NegotiationAgent
from backend.agents.payment_validation_agent import PaymentValidationAgent

logger = logging.getLogger("tenderops_ai.workflow")

def get_or_create_workflow(project_id: int, db: Session) -> ProjectWorkflow:
    workflow = db.query(ProjectWorkflow).filter(ProjectWorkflow.project_id == project_id).first()
    if not workflow:
        workflow = ProjectWorkflow(project_id=project_id, current_node="INTAKE", state_data="{}")
        db.add(workflow)
        db.commit()
        db.refresh(workflow)
    return workflow

def log_audit(db: Session, project_id: int, user_id: int, action: str, component: str, details: dict):
    audit = AuditLog(
        project_id=project_id,
        user_id=user_id,
        action=action,
        component=component,
        details=json.dumps(details),
        timestamp=datetime.datetime.utcnow()
    )
    db.add(audit)
    db.commit()

def advance_workflow(project_id: int, db: Session, user_id: int = None, human_input: dict = None) -> ProjectWorkflow:
    workflow = get_or_create_workflow(project_id, db)
    project = db.query(Project).filter(Project.id == project_id).first()
    
    if not project:
        raise ValueError(f"Project with ID {project_id} not found.")

    state_data = json.loads(workflow.state_data) if workflow.state_data else {}
    
    # Run the state machine loop
    max_steps = 10  # Prevent infinite loops
    steps = 0
    
    while steps < max_steps:
        steps += 1
        current_node = workflow.current_node
        logger.info(f"Advancing workflow for project {project_id}. Current Node: {current_node}")

        if current_node == "INTAKE":
            # 1. Run Intake Agent
            agent = IntakeAgent()
            result = agent.run(
                building_name=project.building_name,
                service_type=project.service_type,
                urgency=project.urgency,
                budget=project.budget,
                raw_scope=project.scope or ""
            )
            
            # Save results
            project.scope = result.get("scope")
            state_data["intake_result"] = result
            project.status = "prequal"
            
            # Audit log
            log_audit(db, project_id, None, "AI_RECOMMENDATION", "INTAKE", {
                "message": "Intake Agent generated structured scope of work",
                "confidence_score": result.get("confidence_score"),
                "reasoning": result.get("reasoning"),
                "missing_questions": result.get("missing_questions")
            })
            
            workflow.current_node = "PREQUAL"
            workflow.state_data = json.dumps(state_data)
            db.commit()

        elif current_node == "PREQUAL":
            # 2. Run Vendor Prequal Agent
            # Get all vendors to run prequalification
            vendors = db.query(Vendor).all()
            agent = PrequalAgent()
            
            prequal_results = {}
            for vendor in vendors:
                result = agent.run(
                    vendor_name=vendor.vendor_name,
                    trade=vendor.trade,
                    service_area=vendor.service_area,
                    insurance_valid=vendor.insurance_valid,
                    license_valid=vendor.license_valid
                )
                # Update vendor scores dynamically
                vendor.compliance_score = result.get("compliance_score", 1.0)
                vendor.risk_score = result.get("risk_score", 0.0)
                
                prequal_results[vendor.id] = result
                
                log_audit(db, project_id, None, "AI_RECOMMENDATION", "PREQUAL", {
                    "vendor_id": vendor.id,
                    "vendor_name": vendor.vendor_name,
                    "status": result.get("status"),
                    "compliance_score": result.get("compliance_score"),
                    "risk_score": result.get("risk_score"),
                    "justification": result.get("justification"),
                    "confidence_score": result.get("confidence_score")
                })
            
            state_data["prequal_results"] = prequal_results
            project.status = "shortlist_pending"
            workflow.current_node = "HUMAN_SHORTLIST_APPROVAL"
            workflow.state_data = json.dumps(state_data)
            db.commit()
            break  # Stop: Wait for human approval of shortlist

        elif current_node == "HUMAN_SHORTLIST_APPROVAL":
            # 3. Gate - Human Shortlist Approval
            if not human_input or "shortlisted_vendor_ids" not in human_input:
                logger.info("Halting at HUMAN_SHORTLIST_APPROVAL. Waiting for human input.")
                break
                
            shortlisted_ids = human_input["shortlisted_vendor_ids"]
            state_data["shortlisted_vendor_ids"] = shortlisted_ids
            
            log_audit(db, project_id, user_id, "HUMAN_DECISION", "PREQUAL", {
                "message": f"Human Operator selected shortlist of vendors: {shortlisted_ids}",
                "shortlisted_vendor_ids": shortlisted_ids
            })
            
            project.status = "tender_pack"
            workflow.current_node = "TENDER_PACK"
            workflow.state_data = json.dumps(state_data)
            db.commit()

        elif current_node == "TENDER_PACK":
            # 4. Run Tender Pack Agent
            intake_res = state_data.get("intake_result", {})
            tender_requirements = intake_res.get("tender_requirements", [])
            
            agent = TenderPackAgent()
            # Deadline is default to 14 days from now
            deadline_dt = datetime.datetime.utcnow() + datetime.timedelta(days=14)
            result = agent.run(
                building_name=project.building_name,
                service_type=project.service_type,
                scope=project.scope,
                tender_requirements=tender_requirements,
                deadline=deadline_dt.strftime("%Y-%m-%d %H:%M:%S")
            )
            
            # Save TenderPackage
            package = TenderPackage(
                project_id=project_id,
                tender_document=result.get("tender_document"),
                issue_date=datetime.datetime.utcnow(),
                deadline=deadline_dt
            )
            db.add(package)
            state_data["tender_package_id"] = package.id
            state_data["tender_pack_result"] = result
            
            project.status = "bids_pending"
            workflow.current_node = "RECEIVE_BIDS"
            workflow.state_data = json.dumps(state_data)
            db.commit()
            
            log_audit(db, project_id, None, "AI_RECOMMENDATION", "TENDER_PACK", {
                "message": "Tender Pack Agent generated ITT documentation",
                "confidence_score": result.get("confidence_score"),
                "reasoning": result.get("reasoning")
            })
            break  # Stop: Wait for bids to be uploaded

        elif current_node == "RECEIVE_BIDS":
            # 5. Gate - Wait for bids evaluation trigger
            if not human_input or not human_input.get("trigger_evaluation"):
                logger.info("Halting at RECEIVE_BIDS. Awaiting bids upload and user command to evaluate.")
                break
            
            # Verify if we have bids uploaded for the shortlisted vendors
            shortlisted_ids = state_data.get("shortlisted_vendor_ids", [])
            bids = db.query(Bid).filter(
                Bid.project_id == project_id, 
                Bid.vendor_id.in_(shortlisted_ids)
            ).all()
            
            if not bids:
                raise ValueError("Cannot evaluate bids: No bids uploaded for the shortlisted vendors yet.")
                
            workflow.current_node = "BID_EVALUATION"
            db.commit()

        elif current_node == "BID_EVALUATION":
            # 6. Run Bid Evaluation Agent
            shortlisted_ids = state_data.get("shortlisted_vendor_ids", [])
            bids = db.query(Bid).filter(
                Bid.project_id == project_id,
                Bid.vendor_id.in_(shortlisted_ids)
            ).all()
            
            intake_res = state_data.get("intake_result", {})
            criteria = intake_res.get("evaluation_criteria", [])
            
            agent = BidEvalAgent()
            eval_results = {}
            
            for bid in bids:
                # Load vendor details
                vendor = db.query(Vendor).filter(Vendor.id == bid.vendor_id).first()
                bid_text = (
                    f"Vendor: {vendor.vendor_name if vendor else 'Unknown'}\n"
                    f"Bid Price Proposal: ${bid.price}\n"
                    f"Timeline: {bid.timeline or 'Not specified'}\n"
                    f"Warranty: {bid.warranty or 'Not specified'}\n"
                    f"Exclusions: {bid.exclusions or 'None'}\n"
                    f"Additional Document Text: {bid.bid_document_path or ''}"
                )
                
                result = agent.run(
                    budget=project.budget,
                    scope=project.scope,
                    evaluation_criteria=criteria,
                    bid_content=bid_text
                )
                
                # Update bid records
                ext_data = result.get("extracted_data", {})
                bid.price = ext_data.get("price", bid.price)
                bid.exclusions = ext_data.get("exclusions", bid.exclusions)
                bid.timeline = ext_data.get("timeline", bid.timeline)
                bid.warranty = ext_data.get("warranty", bid.warranty)
                bid.ai_score = result.get("ai_score", 0.0)
                
                # Serialize risk flags
                flags = result.get("risk_flags", [])
                bid.risk_flags = json.dumps(flags)
                
                eval_results[bid.id] = result
                
                log_audit(db, project_id, None, "AI_RECOMMENDATION", "BID_EVAL", {
                    "bid_id": bid.id,
                    "vendor_name": vendor.vendor_name if vendor else "Unknown",
                    "ai_score": bid.ai_score,
                    "risk_flags": flags,
                    "confidence_score": result.get("confidence_score"),
                    "reasoning": result.get("reasoning")
                })
                
            state_data["bid_evaluation_results"] = eval_results
            project.status = "award_pending"
            workflow.current_node = "HUMAN_DECISION"
            workflow.state_data = json.dumps(state_data)
            db.commit()
            break  # Stop: Wait for operator to award the bid

        elif current_node == "HUMAN_DECISION":
            # 7. Gate - Select vendor to award contract
            if not human_input or "selected_vendor_id" not in human_input or "selected_bid_id" not in human_input:
                logger.info("Halting at HUMAN_DECISION. Awaiting vendor selection.")
                break
                
            selected_vendor_id = human_input["selected_vendor_id"]
            selected_bid_id = human_input["selected_bid_id"]
            
            state_data["selected_vendor_id"] = selected_vendor_id
            state_data["selected_bid_id"] = selected_bid_id
            
            vendor = db.query(Vendor).filter(Vendor.id == selected_vendor_id).first()
            log_audit(db, project_id, user_id, "HUMAN_DECISION", "BID_EVAL", {
                "message": f"Human Manager selected Vendor '{vendor.vendor_name if vendor else selected_vendor_id}' for contract negotiation.",
                "selected_vendor_id": selected_vendor_id,
                "selected_bid_id": selected_bid_id
            })
            
            project.status = "negotiation"
            workflow.current_node = "NEGOTIATION"
            workflow.state_data = json.dumps(state_data)
            db.commit()

        elif current_node == "NEGOTIATION":
            # 8. Run Negotiation Agent
            selected_bid_id = state_data.get("selected_bid_id")
            bid = db.query(Bid).filter(Bid.id == selected_bid_id).first()
            
            if not bid:
                raise ValueError("Selected bid not found in database.")
                
            agent = NegotiationAgent()
            result = agent.run(
                budget=project.budget,
                scope=project.scope,
                price=bid.price,
                timeline=bid.timeline,
                exclusions=bid.exclusions,
                warranty=bid.warranty,
                risk_flags=json.loads(bid.risk_flags) if bid.risk_flags else []
            )
            
            state_data["negotiation_result"] = result
            project.status = "contract_pending"
            workflow.current_node = "HUMAN_CONTRACT_APPROVAL"
            workflow.state_data = json.dumps(state_data)
            db.commit()
            
            log_audit(db, project_id, None, "AI_RECOMMENDATION", "NEGOTIATION", {
                "message": "Negotiation Agent compiled contract risks and opportunities report",
                "confidence_score": result.get("confidence_score"),
                "reasoning": result.get("reasoning")
            })
            break  # Stop: Wait for contract approval/signature

        elif current_node == "HUMAN_CONTRACT_APPROVAL":
            # 9. Gate - Contract Approval / Signature
            if not human_input or not human_input.get("approve_contract"):
                logger.info("Halting at HUMAN_CONTRACT_APPROVAL. Waiting for contract sign-off.")
                break
                
            log_audit(db, project_id, user_id, "HUMAN_DECISION", "NEGOTIATION", {
                "message": "Human Manager signed off and approved contract award.",
                "approved": True
            })
            
            workflow.current_node = "CONTRACT_AWARD"
            db.commit()

        elif current_node == "CONTRACT_AWARD":
            # 10. System action - Create Contract
            selected_vendor_id = state_data.get("selected_vendor_id")
            selected_bid_id = state_data.get("selected_bid_id")
            bid = db.query(Bid).filter(Bid.id == selected_bid_id).first()
            
            # Simple payment milestone schedule (3 milestones)
            milestones = [
                {"name": "Mobilization Milestone", "amount": bid.price * 0.30, "description": "30% upon mobilization and site prep"},
                {"name": "Mid-point Milestone", "amount": bid.price * 0.40, "description": "40% upon rough-in completion and structural inspections"},
                {"name": "Final Acceptance Milestone", "amount": bid.price * 0.30, "description": "30% upon project handover and sign-off"}
            ]
            
            contract = Contract(
                project_id=project_id,
                vendor_id=selected_vendor_id,
                contract_value=bid.price,
                payment_schedule=json.dumps(milestones),
                signed_status=True,
                created_at=datetime.datetime.utcnow()
            )
            db.add(contract)
            db.commit()
            
            state_data["contract_id"] = contract.id
            project.status = "contract_awarded"
            workflow.current_node = "PAYMENT_VALIDATION"
            workflow.state_data = json.dumps(state_data)
            db.commit()
            
            log_audit(db, project_id, None, "SYSTEM_UPDATE", "NEGOTIATION", {
                "message": f"Contract #{contract.id} generated and marked as SIGNED.",
                "contract_id": contract.id,
                "contract_value": contract.contract_value,
                "payment_schedule": milestones
            })
            break  # Stop: Wait for invoices to be submitted in PAYMENT_VALIDATION phase

    return workflow
