from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from backend.database.db import get_db
from backend.models.models import ProjectWorkflow, AuditLog, User, Project
from backend.models.schemas import WorkflowResponse, AuditLogResponse
from backend.services.security import get_current_user
from backend.workflows.engine import advance_workflow, get_or_create_workflow

router = APIRouter(prefix="/api/workflow", tags=["workflow"])

@router.get("/project/{project_id}", response_model=WorkflowResponse)
def get_workflow_state(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    workflow = get_or_create_workflow(project_id, db)
    return workflow

@router.get("/project/{project_id}/audit-logs", response_model=List[AuditLogResponse])
def get_project_audit_logs(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Retrieve audit logs sorted chronologically
    return db.query(AuditLog).filter(AuditLog.project_id == project_id).order_by(AuditLog.timestamp.asc()).all()

@router.post("/project/{project_id}/submit-approval", response_model=WorkflowResponse)
def submit_human_approval(
    project_id: int,
    approval_payload: Dict[str, Any],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found."
        )

    try:
        workflow = advance_workflow(
            project_id=project_id,
            db=db,
            user_id=current_user.id,
            human_input=approval_payload
        )
        return workflow
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An unexpected error occurred while advancing workflow: {str(e)}"
        )
