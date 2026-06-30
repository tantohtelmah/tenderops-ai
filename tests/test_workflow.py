import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import datetime
import json
from backend.database.db import Base, get_db
from backend.models.models import User, Project, Vendor, Bid, Contract, Payment, ProjectWorkflow
from backend.workflows.engine import advance_workflow, get_or_create_workflow

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    
    # Create test user
    user = User(id=1, name="Test Operator", email="test@tenderops.ai", password_hash="hash", role="manager")
    db.add(user)
    
    # Create test vendors
    vendor_a = Vendor(id=1, vendor_name="Apex HVAC", trade="HVAC", service_area="Metro", insurance_valid=True, license_valid=True)
    vendor_b = Vendor(id=2, vendor_name="VoltSafe", trade="HVAC", service_area="Metro", insurance_valid=True, license_valid=True)
    vendor_c = Vendor(id=3, vendor_name="Rogue Co", trade="HVAC", service_area="Metro", insurance_valid=False, license_valid=True) # Non-compliant
    
    db.add_all([vendor_a, vendor_b, vendor_c])
    db.commit()
    db.close()
    
    yield
    Base.metadata.drop_all(bind=engine)

def test_workflow_e2e():
    db = TestingSessionLocal()
    
    # 1. Start with Project Intake creation
    project = Project(
        id=1,
        building_name="Tower A",
        service_type="HVAC",
        urgency="High",
        budget=100000.0,
        scope="Replace cooling tower chillers and link to floor controls.",
        created_by=1
    )
    db.add(project)
    db.commit()
    
    # 2. Trigger first workflow advance (runs INTAKE and PREQUAL, then stops at SHORTLIST GATE)
    workflow = advance_workflow(project_id=1, db=db, user_id=1)
    
    assert workflow.current_node == "HUMAN_SHORTLIST_APPROVAL"
    db.refresh(project)
    assert project.status == "shortlist_pending"
    
    # Verify prequal outputs
    state_data = json.loads(workflow.state_data)
    assert "intake_result" in state_data
    assert "prequal_results" in state_data
    # Rogue Co (ID 3) should have compliance_score 0.0, Apex (ID 1) should have 0.95
    v3 = db.query(Vendor).filter(Vendor.id == 3).first()
    v1 = db.query(Vendor).filter(Vendor.id == 1).first()
    assert v3.compliance_score == 0.0
    assert v1.compliance_score == 0.95

    # 3. Human shortlist approval gate (Manager shortlists Vendor 1 and 2)
    workflow = advance_workflow(
        project_id=1, 
        db=db, 
        user_id=1, 
        human_input={"shortlisted_vendor_ids": [1, 2]}
    )
    
    # Generates Tender Pack and stops at RECEIVE_BIDS
    assert workflow.current_node == "RECEIVE_BIDS"
    db.refresh(project)
    assert project.status == "bids_pending"
    
    # Verify Tender Package exists
    pkg = db.query(Project).filter(Project.id == 1).first().tender_packages[0]
    assert pkg is not None
    assert "INVITATION TO TENDER" in pkg.tender_document

    # 4. Upload mock bids for shortlisted vendors
    bid_a = Bid(id=1, project_id=1, vendor_id=1, price=95000.0, timeline="6 weeks", warranty="2 Years", exclusions="Permits", risk_flags="[]")
    bid_b = Bid(id=2, project_id=1, vendor_id=2, price=105000.0, timeline="5 weeks", warranty="1 Year", exclusions="None", risk_flags="[]")
    db.add_all([bid_a, bid_b])
    db.commit()

    # 5. Trigger bid evaluation
    workflow = advance_workflow(
        project_id=1, 
        db=db, 
        user_id=1, 
        human_input={"trigger_evaluation": True}
    )
    
    # Evaluates bids and stops at HUMAN_DECISION
    assert workflow.current_node == "HUMAN_DECISION"
    db.refresh(project)
    assert project.status == "award_pending"
    
    db.refresh(bid_a)
    db.refresh(bid_b)
    # Bid A score should be valid
    assert bid_a.ai_score > 0.0

    # 6. Human manager selects Vendor 1 (Bid 1) to award
    workflow = advance_workflow(
        project_id=1,
        db=db,
        user_id=1,
        human_input={"selected_vendor_id": 1, "selected_bid_id": 1}
    )
    
    # Runs negotiation analysis and stops at HUMAN_CONTRACT_APPROVAL
    assert workflow.current_node == "HUMAN_CONTRACT_APPROVAL"
    db.refresh(project)
    assert project.status == "contract_pending"
    state_data = json.loads(workflow.state_data)
    assert "negotiation_result" in state_data
    assert len(state_data["negotiation_result"]["savings_opportunities"]) > 0

    # 7. Human contract sign-off
    # Note: For contract signature, we also call the contract approve route
    contract = Contract(
        id=1,
        project_id=1,
        vendor_id=1,
        contract_value=95000.0,
        payment_schedule=json.dumps([{"name": "M1", "amount": 95000.0, "description": "100%"}]),
        signed_status=False
    )
    db.add(contract)
    db.commit()
    
    # Advancing workflow with contract approval
    workflow = advance_workflow(
        project_id=1,
        db=db,
        user_id=1,
        human_input={"approve_contract": True}
    )
    
    assert workflow.current_node == "PAYMENT_VALIDATION"
    db.refresh(project)
    assert project.status == "contract_awarded"
    
    # Verify contract is signed
    db_contract = db.query(Contract).filter(Contract.id == 1).first()
    assert db_contract.signed_status is True

    db.close()
