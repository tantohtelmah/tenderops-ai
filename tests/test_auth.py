import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.main import app
from backend.database.db import get_db, Base
from backend.services.security import get_password_hash, verify_password

# Test database setup (in-memory SQLite)
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

def test_password_hashing():
    password = "supersecretpassword"
    hashed = get_password_hash(password)
    assert hashed != password
    assert verify_password(password, hashed) is True
    assert verify_password("wrongpassword", hashed) is False

def test_user_registration_and_login():
    # 1. Register a new operator
    reg_response = client.post("/api/auth/register", json={
        "name": "Bob Operator",
        "email": "bob@tenderops.ai",
        "password": "bobpassword",
        "role": "operator"
    })
    assert reg_response.status_code == 201
    assert reg_response.json()["email"] == "bob@tenderops.ai"
    assert reg_response.json()["role"] == "operator"

    # 2. Login with registered user
    login_response = client.post("/api/auth/login", data={
        "username": "bob@tenderops.ai",
        "password": "bobpassword"
    })
    assert login_response.status_code == 200
    assert "access_token" in login_response.json()
    token = login_response.json()["access_token"]

    # 3. Retrieve logged-in user profile
    me_response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_response.status_code == 200
    assert me_response.json()["name"] == "Bob Operator"

def test_rbac_restrictions():
    # 1. Register an operator
    client.post("/api/auth/register", json={
        "name": "Operator Joe",
        "email": "joe@tenderops.ai",
        "password": "joepassword",
        "role": "operator"
    })
    
    # 2. Login to get token
    token = client.post("/api/auth/login", data={
        "username": "joe@tenderops.ai",
        "password": "joepassword"
    }).json()["access_token"]

    # 3. Attempt to trigger prequal route (Requires Manager or Admin)
    # Vendor prequal requires manager/admin
    response = client.post("/api/vendors/1/prequal", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 403  # Forbidden for operators
    assert "role 'operator' is not authorized" in response.json()["detail"]
