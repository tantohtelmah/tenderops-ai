from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend.database.db import get_db
from backend.models.models import Project, User
from backend.models.schemas import ProjectCreate, ProjectResponse
from backend.services.security import get_current_user, RoleChecker
from backend.workflows.engine import advance_workflow

router = APIRouter(prefix="/api/projects", tags=["projects"])

# Allow operators, managers, admins to create projects
@router.post("/", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    project_in: ProjectCreate, 
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["operator", "manager", "admin"]))
):
    project = Project(
        building_name=project_in.building_name,
        service_type=project_in.service_type,
        urgency=project_in.urgency,
        budget=project_in.budget,
        scope=project_in.scope,
        created_by=current_user.id
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    
    # Automatically kick off the workflow state machine
    try:
        advance_workflow(project.id, db, user_id=current_user.id)
        db.refresh(project)
    except Exception as e:
        # Log error and continue; user can retry advancing
        import logging
        logging.getLogger("tenderops_ai").error(f"Failed to auto-advance workflow: {e}")
        
    return project

@router.get("/", response_model=List[ProjectResponse])
def list_projects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Project).all()

@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: int, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    return project
