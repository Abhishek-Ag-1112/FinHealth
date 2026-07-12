"""
MSME Financial Health Score — FastAPI Application

Production-ready banking API with:
- JWT + TOTP authentication
- XGBoost scoring with SHAP explainability
- Claude AI explanations
- Fernet encryption for PII
- Audit logging
- Rate limiting
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from app.config import get_settings
from app.routers import auth, msme, consent, score
from app.services.scoring_service import load_model

# ── Logging ───────────────────────────────────────────────

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


# ── Lifespan (startup/shutdown) ───────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load ML model on startup."""
    logger.info("Starting MSME Financial Health Score API...")
    try:
        load_model()
        logger.info("ML model loaded successfully")
    except Exception as e:
        logger.warning(f"ML model not loaded (will use fallback): {e}")
    yield
    logger.info("Shutting down...")


# ── App Instance ──────────────────────────────────────────

settings = get_settings()

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Financial Health Score API for MSMEs — AI-powered creditworthiness assessment",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


# ── CORS Middleware ───────────────────────────────────────
# SECURITY: Only allow configured frontend origin, Netlify, and localhost
allowed_origins = []
if settings.FRONTEND_ORIGIN:
    if "," in settings.FRONTEND_ORIGIN:
        allowed_origins = [o.strip() for o in settings.FRONTEND_ORIGIN.split(",") if o.strip()]
    else:
        allowed_origins = [settings.FRONTEND_ORIGIN]

# Pre-register common fallbacks to guarantee uptime on Netlify/Local
for fallback in ["http://localhost:3000", "http://localhost:5173", "https://finhealth-msme.netlify.app"]:
    if fallback not in allowed_origins:
        allowed_origins.append(fallback)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


# ── Global Exception Handler ─────────────────────────────
# SECURITY: Never return raw stack traces to the client

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Catch unhandled exceptions, log internally, return generic error."""
    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal error occurred. Please try again later."},
    )


# ── Routers ───────────────────────────────────────────────

app.include_router(auth.router)
app.include_router(msme.router)
app.include_router(consent.router)
app.include_router(score.router)


# ── Health Check ──────────────────────────────────────────

@app.get("/health", tags=["System"])
async def health_check():
    """Health check endpoint."""
    return {"status": "ok"}


@app.get("/", tags=["System"])
async def root():
    """Root endpoint."""
    return {
        "app": settings.APP_NAME,
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health",
    }
