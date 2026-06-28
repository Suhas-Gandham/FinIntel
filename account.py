from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, accounts, transactions, budgets, categories, chat

app = FastAPI(
    title="FinIntel API",
    description="ACID-compliant Personal Finance Intelligence Engine",
    version="1.0.0",
)

# ✅ ONLY ONE CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# routers
app.include_router(auth.router)
app.include_router(accounts.router)
app.include_router(transactions.router)
app.include_router(budgets.router)
app.include_router(categories.router)
app.include_router(chat.router)

@app.get("/")
async def root():
    return {"message": "FinIntel API is running", "docs": "/docs"}

@app.get("/health")
async def health():
    return {"status": "healthy"}