from sqlalchemy.orm import Session
from backend.database.db import SessionLocal, Base, engine
from backend.models.models import User, Vendor
from backend.services.security import get_password_hash

def seed_db():
    # Make sure tables exist
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Check if users already seeded
        if db.query(User).count() > 0:
            print("Database already seeded with users.")
            return

        print("Seeding database...")

        # 1. Seed Users
        users = [
            User(
                name="John Operator",
                email="operator@tenderops.ai",
                password_hash=get_password_hash("operator123"),
                role="operator"
            ),
            User(
                name="Jane Manager",
                email="manager@tenderops.ai",
                password_hash=get_password_hash("manager123"),
                role="manager"
            ),
            User(
                name="Alice Admin",
                email="admin@tenderops.ai",
                password_hash=get_password_hash("admin123"),
                role="admin"
            )
        ]
        db.add_all(users)
        
        # 2. Seed Vendors
        vendors = [
            Vendor(
                vendor_name="Apex HVAC Services",
                trade="HVAC",
                service_area="Metro Area",
                insurance_valid=True,
                license_valid=True,
                compliance_score=1.0,
                risk_score=0.0
            ),
            Vendor(
                vendor_name="VoltSafe Electrical",
                trade="Electrical",
                service_area="Metro Area",
                insurance_valid=True,
                license_valid=True,
                compliance_score=1.0,
                risk_score=0.0
            ),
            Vendor(
                vendor_name="EcoPlumb Commercial",
                trade="Plumbing",
                service_area="North District",
                insurance_valid=True,
                license_valid=True,
                compliance_score=1.0,
                risk_score=0.0
            ),
            Vendor(
                vendor_name="Fly-By-Night Roofing",
                trade="Roofing",
                service_area="Metro Area",
                insurance_valid=True,
                license_valid=False,  # Invalid License
                compliance_score=0.0,
                risk_score=1.0
            ),
            Vendor(
                vendor_name="Risky Business Masonry",
                trade="Masonry",
                service_area="South District",
                insurance_valid=False,  # Invalid Insurance
                license_valid=True,
                compliance_score=0.0,
                risk_score=1.0
            )
        ]
        db.add_all(vendors)
        
        db.commit()
        print("Seeding complete! Log in details:")
        print("  Operator: operator@tenderops.ai / operator123")
        print("  Manager:  manager@tenderops.ai / manager123")
        print("  Admin:    admin@tenderops.ai / admin123")
        
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_db()
