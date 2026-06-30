import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List
from backend.database.db import get_db
from backend.models.models import Bid, Vendor, Project, User
from backend.models.schemas import BidResponse
from backend.services.security import get_current_user, validate_file, check_prompt_injection, sanitize_pii

router = APIRouter(prefix="/api/bids", tags=["bids"])

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "uploads"))
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload", response_model=BidResponse)
async def upload_bid(
    project_id: int = Form(...),
    vendor_id: int = Form(...),
    price: float = Form(...),
    timeline: str = Form(None),
    warranty: str = Form(None),
    exclusions: str = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify project and vendor exist
    project = db.query(Project).filter(Project.id == project_id).first()
    vendor = db.query(Vendor).filter(Vendor.id == vendor_id).first()
    if not project or not vendor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project or Vendor not found"
        )

    # Validate file
    # We need to read file size
    file.file.seek(0, os.SEEK_END)
    file_size = file.file.tell()
    file.file.seek(0)
    
    validate_file(file.filename, file_size)

    # Save file
    file_ext = file.filename.split(".")[-1]
    safe_filename = f"project_{project_id}_vendor_{vendor_id}.{file_ext}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Read and sanitize file content
    content_text = ""
    if file_ext.lower() in ["txt", "json", "csv"]:
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                content_text = f.read()
        except Exception:
            content_text = f"Draft bid submitted by {vendor.vendor_name} for ${price}."
    else:
        # Fallback for PDF, DOCX, etc., during MVP
        content_text = (
            f"BID PROPOSAL SUBMITTED BY {vendor.vendor_name.upper()}\n"
            f"Project: {project.service_type} - {project.building_name}\n"
            f"Proposed Contract Price: ${price:,.2f} USD\n"
            f"Project Timeline: {timeline or '6 weeks'}\n"
            f"Warranty Period: {warranty or '2 years labor and materials'}\n"
            f"Exclusions: {exclusions or 'Permit fees and structural structural upgrades excluded.'}\n"
            f"Attached documentation details full scope and structural guarantees."
        )

    # Security Checks
    # 1. Prompt Injection Protection
    if check_prompt_injection(content_text):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Security Alert: Potential prompt injection attempt detected in the uploaded document."
        )

    # 2. PII Protection
    sanitized_content = sanitize_pii(content_text)

    # Create or update bid record
    bid = db.query(Bid).filter(Bid.project_id == project_id, Bid.vendor_id == vendor_id).first()
    if bid:
        bid.price = price
        bid.timeline = timeline or bid.timeline
        bid.warranty = warranty or bid.warranty
        bid.exclusions = exclusions or bid.exclusions
        bid.bid_document_path = sanitized_content
    else:
        bid = Bid(
            project_id=project_id,
            vendor_id=vendor_id,
            price=price,
            timeline=timeline or "6 weeks",
            warranty=warranty or "1 Year",
            exclusions=exclusions or "None",
            bid_document_path=sanitized_content
        )
        db.add(bid)
        
    db.commit()
    db.refresh(bid)
    return bid

@router.get("/project/{project_id}", response_model=List[BidResponse])
def get_bids_for_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Bid).filter(Bid.project_id == project_id).all()
