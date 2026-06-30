from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from backend.database.db import get_db
from backend.models.models import Vendor, User
from backend.models.schemas import VendorCreate, VendorResponse
from backend.services.security import get_current_user, RoleChecker
from backend.agents.prequal_agent import PrequalAgent

router = APIRouter(prefix="/api/vendors", tags=["vendors"])

@router.post("/", response_model=VendorResponse, status_code=status.HTTP_201_CREATED)
def create_vendor(
    vendor_in: VendorCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["manager", "admin", "operator"]))
):
    vendor = Vendor(
        vendor_name=vendor_in.vendor_name,
        trade=vendor_in.trade,
        service_area=vendor_in.service_area,
        insurance_valid=vendor_in.insurance_valid,
        license_valid=vendor_in.license_valid
    )
    db.add(vendor)
    db.commit()
    db.refresh(vendor)
    return vendor

@router.get("/", response_model=List[VendorResponse])
def list_vendors(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Vendor).all()

@router.post("/{vendor_id}/prequal", response_model=VendorResponse)
def prequalify_vendor(
    vendor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["manager", "admin"]))
):
    vendor = db.query(Vendor).filter(Vendor.id == vendor_id).first()
    if not vendor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vendor not found"
        )
    
    agent = PrequalAgent()
    result = agent.run(
        vendor_name=vendor.vendor_name,
        trade=vendor.trade,
        service_area=vendor.service_area,
        insurance_valid=vendor.insurance_valid,
        license_valid=vendor.license_valid
    )
    
    vendor.compliance_score = result.get("compliance_score", 1.0)
    vendor.risk_score = result.get("risk_score", 0.0)
    db.commit()
    db.refresh(vendor)
    return vendor
