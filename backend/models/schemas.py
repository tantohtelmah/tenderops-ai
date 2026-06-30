from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime

# Auth Schemas
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str  # operator, manager, admin

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str

    class Config:
        orm_mode = True

# Project Schemas
class ProjectCreate(BaseModel):
    building_name: str
    service_type: str
    urgency: str
    budget: float
    scope: str

class ProjectResponse(BaseModel):
    id: int
    building_name: str
    service_type: str
    urgency: str
    budget: float
    scope: Optional[str] = None
    status: str
    created_by: int
    created_at: datetime

    class Config:
        orm_mode = True

# Vendor Schemas
class VendorCreate(BaseModel):
    vendor_name: str
    trade: str
    service_area: str
    insurance_valid: bool = True
    license_valid: bool = True

class VendorResponse(BaseModel):
    id: int
    vendor_name: str
    trade: str
    service_area: str
    insurance_valid: bool
    license_valid: bool
    compliance_score: float
    risk_score: float

    class Config:
        orm_mode = True

# Bid Schemas
class BidCreate(BaseModel):
    vendor_id: int
    price: float
    exclusions: Optional[str] = None
    timeline: Optional[str] = None
    warranty: Optional[str] = None
    bid_document_path: Optional[str] = None

class BidResponse(BaseModel):
    id: int
    vendor_id: int
    project_id: int
    price: float
    exclusions: Optional[str] = None
    timeline: Optional[str] = None
    warranty: Optional[str] = None
    ai_score: float
    risk_flags: Optional[str] = None
    bid_document_path: Optional[str] = None

    class Config:
        orm_mode = True

# Contract Schemas
class ContractResponse(BaseModel):
    id: int
    project_id: int
    vendor_id: int
    contract_value: float
    payment_schedule: str
    signed_status: bool
    created_at: datetime

    class Config:
        orm_mode = True

# Payment Schemas
class PaymentCreate(BaseModel):
    contract_id: int
    invoice_amount: float
    due_date: datetime
    invoice_document_path: Optional[str] = None

class PaymentResponse(BaseModel):
    id: int
    contract_id: int
    invoice_amount: float
    due_date: datetime
    anomaly_flag: bool
    anomaly_reason: Optional[str] = None
    status: str
    invoice_document_path: Optional[str] = None

    class Config:
        orm_mode = True

# Workflow Schemas
class WorkflowResponse(BaseModel):
    id: int
    project_id: int
    current_node: str
    state_data: str
    updated_at: datetime

    class Config:
        orm_mode = True

# Audit Log Schemas
class AuditLogResponse(BaseModel):
    id: int
    project_id: Optional[int] = None
    user_id: Optional[int] = None
    timestamp: datetime
    action: str
    component: str
    details: str

    class Config:
        orm_mode = True
