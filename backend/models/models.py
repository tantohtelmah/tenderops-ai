from sqlalchemy import Column, Integer, String, Float, Boolean, Text, ForeignKey, DateTime, DateTime as SqlDateTime
from sqlalchemy.orm import relationship
import datetime
from backend.database.db import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="operator")  # operator, manager, admin

    projects = relationship("Project", back_populates="creator")

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    building_name = Column(String, nullable=False)
    service_type = Column(String, nullable=False)
    urgency = Column(String, nullable=False)  # Low, Medium, High, Critical
    budget = Column(Float, nullable=False)
    scope = Column(Text, nullable=True)
    status = Column(String, default="intake")  # intake, prequal, shortlist_pending, tender_pack, bids_pending, bid_eval, award_pending, negotiation, contract_pending, contract_awarded, payment_validation, completed
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    creator = relationship("User", back_populates="projects")
    tender_packages = relationship("TenderPackage", back_populates="project")
    bids = relationship("Bid", back_populates="project")
    contracts = relationship("Contract", back_populates="project")
    workflow = relationship("ProjectWorkflow", back_populates="project", uselist=False)

class Vendor(Base):
    __tablename__ = "vendors"

    id = Column(Integer, primary_key=True, index=True)
    vendor_name = Column(String, nullable=False)
    trade = Column(String, nullable=False)
    service_area = Column(String, nullable=False)
    insurance_valid = Column(Boolean, default=True)
    license_valid = Column(Boolean, default=True)
    compliance_score = Column(Float, default=1.0)
    risk_score = Column(Float, default=0.0)

    bids = relationship("Bid", back_populates="vendor")
    contracts = relationship("Contract", back_populates="vendor")

class TenderPackage(Base):
    __tablename__ = "tender_packages"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    tender_document = Column(Text, nullable=False)
    issue_date = Column(DateTime, default=datetime.datetime.utcnow)
    deadline = Column(DateTime, nullable=False)

    project = relationship("Project", back_populates="tender_packages")

class Bid(Base):
    __tablename__ = "bids"

    id = Column(Integer, primary_key=True, index=True)
    vendor_id = Column(Integer, ForeignKey("vendors.id"))
    project_id = Column(Integer, ForeignKey("projects.id"))
    price = Column(Float, nullable=False)
    exclusions = Column(Text, nullable=True)
    timeline = Column(String, nullable=True)
    warranty = Column(String, nullable=True)
    ai_score = Column(Float, default=0.0)
    risk_flags = Column(Text, nullable=True)  # JSON or comma-separated string
    bid_document_path = Column(String, nullable=True)

    vendor = relationship("Vendor", back_populates="bids")
    project = relationship("Project", back_populates="bids")

class Contract(Base):
    __tablename__ = "contracts"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    vendor_id = Column(Integer, ForeignKey("vendors.id"))
    contract_value = Column(Float, nullable=False)
    payment_schedule = Column(Text, nullable=False)  # JSON representation of schedule
    signed_status = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    project = relationship("Project", back_populates="contracts")
    vendor = relationship("Vendor", back_populates="contracts")
    payments = relationship("Payment", back_populates="contract")

class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    contract_id = Column(Integer, ForeignKey("contracts.id"))
    invoice_amount = Column(Float, nullable=False)
    due_date = Column(DateTime, nullable=False)
    anomaly_flag = Column(Boolean, default=False)
    anomaly_reason = Column(Text, nullable=True)
    status = Column(String, default="pending")  # pending, approved, rejected
    invoice_document_path = Column(String, nullable=True)

    contract = relationship("Contract", back_populates="payments")

class ProjectWorkflow(Base):
    __tablename__ = "project_workflows"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), unique=True)
    current_node = Column(String, default="INTAKE")
    state_data = Column(Text, default="{}")  # JSON string
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    project = relationship("Project", back_populates="workflow")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    action = Column(String, nullable=False)  # AI_RECOMMENDATION, HUMAN_DECISION, SYSTEM_UPDATE
    component = Column(String, nullable=False)  # INTAKE, PREQUAL, TENDER_PACK, BID_EVAL, NEGOTIATION, PAYMENT_VAL
    details = Column(Text, nullable=False)  # JSON or descriptive text
