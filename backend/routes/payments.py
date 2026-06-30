import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from backend.database.db import get_db
from backend.models.models import Contract, Payment, User
from backend.models.schemas import PaymentResponse
from backend.services.security import get_current_user, validate_file, check_prompt_injection, sanitize_pii, RoleChecker
from backend.agents.payment_validation_agent import PaymentValidationAgent
from backend.workflows.engine import log_audit

router = APIRouter(prefix="/api/payments", tags=["payments"])

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "uploads"))
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload", response_model=PaymentResponse)
async def upload_invoice(
    contract_id: int = Form(...),
    invoice_amount: float = Form(...),
    milestone_name: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify contract exists
    contract = db.query(Contract).filter(Contract.id == contract_id).first()
    if not contract:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Contract not found"
        )

    # Validate file
    file.file.seek(0, os.SEEK_END)
    file_size = file.file.tell()
    file.file.seek(0)
    validate_file(file.filename, file_size)

    # Save invoice file
    file_ext = file.filename.split(".")[-1]
    safe_filename = f"contract_{contract_id}_invoice_{datetime.utcnow().timestamp()}.{file_ext}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Extract invoice text
    invoice_text = ""
    if file_ext.lower() in ["txt", "json", "csv"]:
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                invoice_text = f.read()
        except Exception:
            invoice_text = f"Invoice of ${invoice_amount} for milestone '{milestone_name}'."
    else:
        # Fallback raw text representing a typical invoice
        invoice_text = (
            f"COMMERCIAL INVOICE - PAYMENT DEMAND\n"
            f"Bill To: building operators\n"
            f"Contract ID Reference: #{contract_id}\n"
            f"Milestone Claimed: {milestone_name}\n"
            f"Amount Due: ${invoice_amount:,.2f} USD\n"
            f"Payment Due Date: Immediate\n"
            f"Summary details: billing for completed milestone {milestone_name}. "
            f"Includes standard parts, service labor fees, and site cleanup."
        )

    # Security check 1: prompt injection
    if check_prompt_injection(invoice_text):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Security Alert: Potential prompt injection attempt detected in the invoice file."
        )

    # Security check 2: PII protection
    sanitized_text = sanitize_pii(invoice_text)

    # Run AI Payment Validation Agent
    agent = PaymentValidationAgent()
    validation = agent.run(
        contract_value=contract.contract_value,
        payment_schedule=contract.payment_schedule,
        invoice_amount=invoice_amount,
        milestone_or_date=milestone_name,
        invoice_text=sanitized_text
    )

    # Create Payment record
    payment = Payment(
        contract_id=contract_id,
        invoice_amount=invoice_amount,
        due_date=datetime.utcnow(),
        anomaly_flag=validation.get("anomaly_flag", False),
        anomaly_reason=validation.get("anomaly_reason"),
        status="pending",
        invoice_document_path=safe_filename
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)

    # Audit log
    log_audit(db, contract.project_id, None, "AI_RECOMMENDATION", "PAYMENT_VAL", {
        "invoice_id": payment.id,
        "contract_id": contract_id,
        "amount": invoice_amount,
        "milestone": milestone_name,
        "anomaly_flag": payment.anomaly_flag,
        "anomaly_reason": payment.anomaly_reason,
        "validation_report": validation.get("validation_report"),
        "confidence_score": validation.get("confidence_score")
    })

    return payment

@router.get("/contract/{contract_id}", response_model=List[PaymentResponse])
def get_payments_for_contract(
    contract_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Payment).filter(Payment.contract_id == contract_id).all()

@router.post("/{payment_id}/approve", response_model=PaymentResponse)
def approve_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["manager", "admin"]))
):
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment invoice not found."
        )
    
    payment.status = "approved"
    contract = db.query(Contract).filter(Contract.id == payment.contract_id).first()
    db.commit()
    
    # Audit log
    log_audit(db, contract.project_id, current_user.id, "HUMAN_DECISION", "PAYMENT_VAL", {
        "message": f"Human Manager approved invoice payment #{payment_id} for ${payment.invoice_amount:,.2f}.",
        "payment_id": payment_id,
        "status": "approved"
    })
    
    return payment

@router.post("/{payment_id}/reject", response_model=PaymentResponse)
def reject_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker(["manager", "admin"]))
):
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment invoice not found."
        )
    
    payment.status = "rejected"
    contract = db.query(Contract).filter(Contract.id == payment.contract_id).first()
    db.commit()
    
    # Audit log
    log_audit(db, contract.project_id, current_user.id, "HUMAN_DECISION", "PAYMENT_VAL", {
        "message": f"Human Manager rejected invoice payment #{payment_id} for ${payment.invoice_amount:,.2f}.",
        "payment_id": payment_id,
        "status": "rejected"
    })
    
    return payment
