import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database.db import engine, Base
from backend.routes import auth, projects, vendors, bids, contracts, payments, workflow

# Initialize database tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="TenderOps AI API",
    description="Human-in-the-loop AI Assistant for commercial building operators to manage the tendering process.",
    version="1.0.0"
)

# Configure CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Routers
app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(vendors.router)
app.include_router(bids.router)
app.include_router(contracts.router)
app.include_router(payments.router)
app.include_router(workflow.router)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "app": "TenderOps AI Backend",
        "api_docs": "/docs"
    }

if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
