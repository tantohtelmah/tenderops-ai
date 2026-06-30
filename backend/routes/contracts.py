from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.database.db import get_db
from backend.models.models import Contract, User, Project
from backend.models.schemas import ContractResponse
from backend.services.security import get_current_user, RoleChecker
from backend.workflows.engine import advance_workflow

router = APIRouter(prefix="/api/contracts", tags=["contracts"])

@router.get("/project/{project_id}", response_model=ContractResponse)
def get_contract_by_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    contract = db.query(Contract).filter(Contract.project_id == project_id).first()
    if not contract:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Contract not found for this project."
        )
    return contract

@router.get("/{contract_id}", response_model=ContractResponse)
def get_contract(
    contract_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Contract not found."
        )
    return contract

@router.post("/{contract_id}/approve", response_model=ContractResponse)
def approve_contract(
    contract_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["manager", "admin"]))
):
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Contract not found."
        )
    
    contract.signed_status = True
    db.commit()
    
    # Advance the workflow graph
    project_id = contract.project_id
    advance_workflow(project_id, db, user_id=current_user.id, human_input={"approve_contract": True})
    
    db.refresh(contract)
    return contract
