"""
Qore Platform - FastAPI Backend with Auth, Persistence & AI Proxy
"""
from datetime import datetime, timedelta
import json
from typing import Any, Dict, List, Optional

from authlib.integrations.starlette_client import OAuth
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
import httpx
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.middleware.sessions import SessionMiddleware

from auth import create_access_token, decode_access_token, hash_password, verify_password
from config import get_settings
from database import async_session, get_db, init_db
from models import ExperimentRecord, LearningProgress, ModelRecord, User
import quantum_engine

settings = get_settings()

app = FastAPI(
    title="Qore Quantum ML Platform API",
    description="Backend API for Qore - AI Enhanced Quantum ML Platform",
    version="2.0.0",
)

app.add_middleware(SessionMiddleware, secret_key=settings.secret_key)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url,
        "http://localhost:3000",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth = OAuth()

oauth.register(
    name="google",
    client_id=settings.google_client_id,
    client_secret=settings.google_client_secret,
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={"scope": "openid email profile"},
)

oauth.register(
    name="github",
    client_id=settings.github_client_id,
    client_secret=settings.github_client_secret,
    access_token_url="https://github.com/login/oauth/access_token",
    authorize_url="https://github.com/login/oauth/authorize",
    api_base_url="https://api.github.com/",
    client_kwargs={"scope": "user:email"},
)


# ==================== PYDANTIC SCHEMAS ====================


class UserCreate(BaseModel):
    email: str
    password: str
    name: str
    role: str = "student"


class UserLogin(BaseModel):
    email: str
    password: str


class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    avatar: Optional[str] = None
    provider: Optional[str] = None
    joinedAt: Optional[str] = None
    lastLoginDate: Optional[str] = None
    streak: int = 1
    xp: int = 0
    completedModuleIds: List[str] = []
    quizScores: Dict[str, int] = {}
    learningInterests: List[str] = []
    labChallenges: List[str] = []
    token: Optional[str] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class LearningProgressUpdate(BaseModel):
    xp: Optional[int] = None
    completedModuleIds: Optional[List[str]] = None
    quizScores: Optional[Dict[str, int]] = None
    learningInterests: Optional[List[str]] = None
    labChallenges: Optional[List[str]] = None


class ExperimentPayload(BaseModel):
    id: Optional[str] = None
    name: str
    dataset: str
    parameters: Dict[str, Any] = {}
    metrics: Dict[str, Any] = {}
    timestamp: Optional[str] = None


class ModelPayload(BaseModel):
    id: Optional[str] = None
    name: str
    dataset: str
    type: str = "Quantum VQC"
    parameters: Dict[str, Any] = {}
    metrics: Dict[str, Any] = {}
    weights: str = ""
    aiDocs: Optional[Dict[str, Any]] = None
    resourceMetrics: Optional[Dict[str, Any]] = None
    timestamp: Optional[str] = None


class AIGenerateRequest(BaseModel):
    prompt: str
    model: str = "gemini-2.0-flash"
    json_mode: bool = False
    system_instruction: Optional[str] = None


class QuantumStateRequest(BaseModel):
    features: List[float]


class QuantumPredictRequest(BaseModel):
    features: List[float]
    dataset: str
    mode: str = "quantum"  # "quantum" or "classical"
    classical_model: str = "Logistic Regression"


class QuantumEvaluateRequest(BaseModel):
    dataset: str


class QuantumMitigateRequest(BaseModel):
    samples: List[int] = [1]
    strategy: str = "ZNE"


# ==================== HELPERS ====================


def _safe_json_loads(raw: Optional[str], fallback: Any) -> Any:
    if not raw:
        return fallback
    try:
        return json.loads(raw)
    except Exception:
        return fallback


def _update_user_streak(user: User) -> None:
    now = datetime.utcnow()
    today = now.date()
    last_date = user.last_login.date() if user.last_login else None
    try:
        current_streak = int(user.streak or "1")
    except ValueError:
        current_streak = 1

    if last_date is None:
        current_streak = 1
    elif last_date == today:
        pass
    elif last_date == today - timedelta(days=1):
        current_streak += 1
    else:
        current_streak = 1

    user.streak = str(current_streak)
    user.last_login = now


async def _get_or_create_progress(db: AsyncSession, user_id: str) -> LearningProgress:
    result = await db.execute(select(LearningProgress).where(LearningProgress.user_id == user_id))
    prog = result.scalar_one_or_none()
    if not prog:
        prog = LearningProgress(user_id=user_id)
        db.add(prog)
        await db.commit()
        await db.refresh(prog)
    return prog


def _build_user_response(
    user: User, prog: Optional[LearningProgress], token: Optional[str] = None
) -> UserResponse:
    try:
        streak_int = int(user.streak or "1")
    except ValueError:
        streak_int = 1

    return UserResponse(
        id=user.id,
        email=user.email,
        name=user.name,
        role=user.role,
        avatar=user.avatar,
        provider=user.provider,
        joinedAt=user.created_at.isoformat() if user.created_at else datetime.utcnow().isoformat(),
        lastLoginDate=user.last_login.isoformat() if user.last_login else datetime.utcnow().isoformat(),
        streak=streak_int,
        xp=prog.xp if prog else 0,
        completedModuleIds=_safe_json_loads(prog.completed_module_ids if prog else None, []),
        quizScores=_safe_json_loads(prog.quiz_scores if prog else None, {}),
        learningInterests=_safe_json_loads(prog.learning_interests if prog else None, []),
        labChallenges=_safe_json_loads(prog.lab_challenges if prog else None, []),
        token=token,
    )


async def get_current_db_user(
    request: Request, db: AsyncSession = Depends(get_db)
) -> User:
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")

    token = auth_header.split(" ", 1)[1]
    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    result = await db.execute(select(User).where(User.id == payload["sub"]))
    user = result.scalar_one_or_none()
    if not user or not user.is_active:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ==================== STARTUP ====================


async def _seed_admin_user() -> None:
    if not settings.admin_email or not settings.admin_password:
        return
    admin_email = settings.admin_email.strip().lower()
    async with async_session() as db:
        result = await db.execute(select(User).where(User.email == admin_email))
        user = result.scalar_one_or_none()
        if not user:
            user = User(
                email=admin_email,
                name=settings.admin_name or "Administrator",
                role="admin",
                hashed_password=hash_password(settings.admin_password),
                provider="local",
                avatar=f"https://api.dicebear.com/7.x/avataaars/svg?seed={settings.admin_name or 'Admin'}",
                streak="1",
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)
            await _get_or_create_progress(db, user.id)
            print(f"👑 Seeded admin account: {admin_email}")
        elif user.role != "admin":
            user.role = "admin"
            await db.commit()


@app.on_event("startup")
async def startup():
    await init_db()
    await _seed_admin_user()
    print("✅ Database initialized")
    print(f"🔗 Frontend URL: {settings.frontend_url}")
    print(f"🔐 Google OAuth: {'Configured' if settings.google_client_id else 'Not configured'}")
    print(f"🔐 GitHub OAuth: {'Configured' if settings.github_client_id else 'Not configured'}")
    print(f"🤖 Gemini Proxy: {'Configured' if settings.gemini_api_key else 'Not configured'}")


# ==================== HEALTH CHECK ====================


@app.get("/")
async def root():
    return {
        "message": "Qore Backend API is running!",
        "version": "2.0.0",
        "oauth": {
            "google": bool(settings.google_client_id),
            "github": bool(settings.github_client_id),
        },
        "ai": {
            "gemini": bool(settings.gemini_api_key),
            "youtube": bool(settings.youtube_api_key),
        },
    }


@app.get("/health")
@app.get("/api/health")
async def health_check():
    return {"status": "healthy"}


@app.get("/api/status")
async def api_status():
    return {
        "status": "healthy",
        "oauth": {
            "google": bool(settings.google_client_id),
            "github": bool(settings.github_client_id),
        },
        "ai": {
            "gemini": bool(settings.gemini_api_key),
            "youtube": bool(settings.youtube_api_key),
        },
    }


# ==================== LOCAL AUTH ====================


@app.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate, db: AsyncSession = Depends(get_db)):
    email = user_data.email.strip().lower()
    if not email or len(user_data.password) < 6:
        raise HTTPException(status_code=400, detail="Valid email and password (min 6 chars) required")

    result = await db.execute(select(User).where(User.email == email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    safe_role = user_data.role if user_data.role in ("student", "researcher") else "student"

    new_user = User(
        email=email,
        name=user_data.name.strip() or email.split("@")[0],
        role=safe_role,
        hashed_password=hash_password(user_data.password),
        provider="local",
        avatar=f"https://api.dicebear.com/7.x/avataaars/svg?seed={user_data.name}",
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)

    prog = await _get_or_create_progress(db, new_user.id)
    token = create_access_token({"sub": new_user.id, "email": new_user.email})

    return TokenResponse(
        access_token=token,
        user=_build_user_response(new_user, prog, token=token),
    )


@app.post("/auth/login", response_model=TokenResponse)
async def login(user_data: UserLogin, db: AsyncSession = Depends(get_db)):
    email = user_data.email.strip().lower()
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user or not user.hashed_password:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not verify_password(user_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    _update_user_streak(user)
    await db.commit()
    await db.refresh(user)

    prog = await _get_or_create_progress(db, user.id)
    token = create_access_token({"sub": user.id, "email": user.email})

    return TokenResponse(
        access_token=token,
        user=_build_user_response(user, prog, token=token),
    )


# ==================== GOOGLE OAUTH ====================


@app.get("/auth/google")
async def google_login(request: Request):
    if not settings.google_client_id:
        raise HTTPException(status_code=501, detail="Google OAuth not configured")

    redirect_uri = f"{settings.backend_url}/auth/google/callback"
    return await oauth.google.authorize_redirect(request, redirect_uri)


@app.get("/auth/google/callback")
async def google_callback(request: Request, db: AsyncSession = Depends(get_db)):
    try:
        token = await oauth.google.authorize_access_token(request)
        user_info = token.get("userinfo")
        if not user_info:
            raise HTTPException(status_code=400, detail="Failed to get user info from Google")

        email = user_info["email"].strip().lower()
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()

        if not user:
            user = User(
                email=email,
                name=user_info.get("name", email),
                avatar=user_info.get("picture"),
                provider="google",
                provider_id=user_info.get("sub"),
                role="student",
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)
        else:
            _update_user_streak(user)
            await db.commit()

        await _get_or_create_progress(db, user.id)
        access_token = create_access_token({"sub": user.id, "email": user.email})

        return RedirectResponse(
            url=f"{settings.frontend_url}/auth/callback?token={access_token}&provider=google"
        )
    except Exception as e:
        print(f"Google OAuth Error: {e}")
        return RedirectResponse(url=f"{settings.frontend_url}/auth/callback?error=google_auth_failed")


# ==================== GITHUB OAUTH ====================


@app.get("/auth/github")
async def github_login(request: Request):
    if not settings.github_client_id:
        raise HTTPException(status_code=501, detail="GitHub OAuth not configured")

    redirect_uri = f"{settings.backend_url}/auth/github/callback"
    return await oauth.github.authorize_redirect(request, redirect_uri)


@app.get("/auth/github/callback")
async def github_callback(request: Request, db: AsyncSession = Depends(get_db)):
    try:
        token = await oauth.github.authorize_access_token(request)

        async with httpx.AsyncClient() as client:
            headers = {"Authorization": f"Bearer {token['access_token']}"}
            user_resp = await client.get("https://api.github.com/user", headers=headers)
            user_info = user_resp.json()

            if not user_info.get("email"):
                email_resp = await client.get("https://api.github.com/user/emails", headers=headers)
                emails = email_resp.json()
                primary_email = next((e["email"] for e in emails if e.get("primary")), None)
                user_info["email"] = primary_email or f"{user_info['login']}@github.local"

        email = user_info["email"].strip().lower()
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()

        if not user:
            user = User(
                email=email,
                name=user_info.get("name") or user_info["login"],
                avatar=user_info.get("avatar_url"),
                provider="github",
                provider_id=str(user_info["id"]),
                role="student",
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)
        else:
            _update_user_streak(user)
            await db.commit()

        await _get_or_create_progress(db, user.id)
        access_token = create_access_token({"sub": user.id, "email": user.email})

        return RedirectResponse(
            url=f"{settings.frontend_url}/auth/callback?token={access_token}&provider=github"
        )
    except Exception as e:
        print(f"GitHub OAuth Error: {e}")
        return RedirectResponse(url=f"{settings.frontend_url}/auth/callback?error=github_auth_failed")


# ==================== USER & LEARNING PROGRESS ====================


@app.get("/auth/me", response_model=UserResponse)
async def get_current_user(
    current_user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    prog = await _get_or_create_progress(db, current_user.id)
    return _build_user_response(current_user, prog)


@app.get("/api/admin/users", response_model=List[UserResponse])
async def list_all_users(
    current_user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    result = await db.execute(select(User).order_by(User.created_at.desc()))
    users = result.scalars().all()
    responses: List[UserResponse] = []
    for u in users:
        prog_res = await db.execute(select(LearningProgress).where(LearningProgress.user_id == u.id))
        prog = prog_res.scalar_one_or_none()
        responses.append(_build_user_response(u, prog))
    return responses


@app.put("/api/learning/progress", response_model=UserResponse)
async def update_learning_progress(
    payload: LearningProgressUpdate,
    current_user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    prog = await _get_or_create_progress(db, current_user.id)

    if payload.xp is not None:
        prog.xp = max(0, payload.xp)
    if payload.completedModuleIds is not None:
        prog.completed_module_ids = json.dumps(payload.completedModuleIds)
    if payload.quizScores is not None:
        prog.quiz_scores = json.dumps(payload.quizScores)
    if payload.learningInterests is not None:
        prog.learning_interests = json.dumps(payload.learningInterests)
    if payload.labChallenges is not None:
        prog.lab_challenges = json.dumps(payload.labChallenges)

    prog.updated_at = datetime.utcnow()
    await db.commit()
    await db.refresh(prog)
    return _build_user_response(current_user, prog)


# ==================== EXPERIMENTS & MODELS ====================


@app.get("/api/experiments")
async def list_experiments(
    current_user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ExperimentRecord)
        .where(ExperimentRecord.user_id == current_user.id)
        .order_by(ExperimentRecord.created_at.desc())
    )
    rows = result.scalars().all()
    return [
        {
            "id": r.id,
            "userId": r.user_id,
            "name": r.name,
            "timestamp": r.created_at.isoformat() if r.created_at else "",
            "dataset": r.dataset,
            "parameters": _safe_json_loads(r.parameters_json, {}),
            "metrics": _safe_json_loads(r.metrics_json, {}),
        }
        for r in rows
    ]


@app.post("/api/experiments")
async def create_experiment(
    payload: ExperimentPayload,
    current_user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    rec = ExperimentRecord(
        id=payload.id or None,
        user_id=current_user.id,
        name=payload.name,
        dataset=payload.dataset,
        parameters_json=json.dumps(payload.parameters),
        metrics_json=json.dumps(payload.metrics),
    )
    db.add(rec)
    await db.commit()
    await db.refresh(rec)
    return {"id": rec.id, "status": "saved"}


@app.delete("/api/experiments/{exp_id}")
async def delete_experiment(
    exp_id: str,
    current_user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ExperimentRecord).where(
            ExperimentRecord.id == exp_id,
            ExperimentRecord.user_id == current_user.id,
        )
    )
    rec = result.scalar_one_or_none()
    if not rec:
        raise HTTPException(status_code=404, detail="Experiment not found")
    await db.delete(rec)
    await db.commit()
    return {"status": "deleted"}


@app.get("/api/models")
async def list_models(
    current_user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ModelRecord)
        .where(ModelRecord.user_id == current_user.id)
        .order_by(ModelRecord.created_at.desc())
    )
    rows = result.scalars().all()
    return [
        {
            "id": r.id,
            "userId": r.user_id,
            "name": r.name,
            "timestamp": r.created_at.isoformat() if r.created_at else "",
            "dataset": r.dataset,
            "type": r.model_type,
            "parameters": _safe_json_loads(r.parameters_json, {}),
            "metrics": _safe_json_loads(r.metrics_json, {}),
            "weights": r.weights,
            "aiDocs": _safe_json_loads(r.ai_docs_json, None),
            "resourceMetrics": _safe_json_loads(r.resource_metrics_json, None),
        }
        for r in rows
    ]


@app.post("/api/models")
async def save_model(
    payload: ModelPayload,
    current_user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    rec = None
    if payload.id:
        result = await db.execute(
            select(ModelRecord).where(
                ModelRecord.id == payload.id,
                ModelRecord.user_id == current_user.id,
            )
        )
        rec = result.scalar_one_or_none()

    if rec:
        rec.name = payload.name
        rec.dataset = payload.dataset
        rec.model_type = payload.type
        rec.parameters_json = json.dumps(payload.parameters)
        rec.metrics_json = json.dumps(payload.metrics)
        rec.weights = payload.weights
        rec.ai_docs_json = json.dumps(payload.aiDocs) if payload.aiDocs else None
        rec.resource_metrics_json = (
            json.dumps(payload.resourceMetrics) if payload.resourceMetrics else None
        )
    else:
        rec = ModelRecord(
            id=payload.id or None,
            user_id=current_user.id,
            name=payload.name,
            dataset=payload.dataset,
            model_type=payload.type,
            parameters_json=json.dumps(payload.parameters),
            metrics_json=json.dumps(payload.metrics),
            weights=payload.weights,
            ai_docs_json=json.dumps(payload.aiDocs) if payload.aiDocs else None,
            resource_metrics_json=(
                json.dumps(payload.resourceMetrics) if payload.resourceMetrics else None
            ),
        )
        db.add(rec)

    await db.commit()
    await db.refresh(rec)
    return {"id": rec.id, "status": "saved"}


@app.delete("/api/models/{model_id}")
async def delete_model(
    model_id: str,
    current_user: User = Depends(get_current_db_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ModelRecord).where(
            ModelRecord.id == model_id,
            ModelRecord.user_id == current_user.id,
        )
    )
    rec = result.scalar_one_or_none()
    if not rec:
        raise HTTPException(status_code=404, detail="Model not found")
    await db.delete(rec)
    await db.commit()
    return {"status": "deleted"}


# ==================== SERVER-SIDE AI & YOUTUBE PROXY ====================


@app.get("/api/ai/status")
async def ai_status():
    return {
        "geminiConfigured": bool(settings.gemini_api_key),
        "youtubeConfigured": bool(settings.youtube_api_key),
    }


@app.post("/api/ai/generate")
async def ai_generate(req: AIGenerateRequest):
    if not settings.gemini_api_key:
        raise HTTPException(status_code=503, detail="Gemini API key not configured on server")

    model_name = req.model or "gemini-2.0-flash"
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model_name}:generateContent?key={settings.gemini_api_key}"
    )

    body: Dict[str, Any] = {
        "contents": [{"parts": [{"text": req.prompt}]}],
    }
    if req.system_instruction:
        body["systemInstruction"] = {"parts": [{"text": req.system_instruction}]}
    if req.json_mode:
        body["generationConfig"] = {"responseMimeType": "application/json"}

    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(url, json=body)
        if resp.status_code >= 400:
            raise HTTPException(status_code=502, detail="Upstream Gemini request failed")
        data = resp.json()

    text = ""
    candidates = data.get("candidates") or []
    if candidates:
        parts = candidates[0].get("content", {}).get("parts", [])
        text = "".join(p.get("text", "") for p in parts)

    return {"text": text}


@app.get("/api/youtube/search")
async def youtube_search(q: str, max_results: int = 3):
    if not settings.youtube_api_key:
        return {"items": []}

    url = "https://www.googleapis.com/youtube/v3/search"
    params = {
        "part": "snippet",
        "q": q,
        "type": "video",
        "maxResults": min(max(1, max_results), 10),
        "videoDuration": "medium",
        "videoEmbeddable": "true",
        "key": settings.youtube_api_key,
    }
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(url, params=params)
        if resp.status_code >= 400:
            return {"items": []}
        return resp.json()


# ==================== QUANTUM SIMULATION ENGINE ====================


@app.post("/api/quantum/state")
async def quantum_state_endpoint(req: QuantumStateRequest):
    return quantum_engine.compute_quantum_state(req.features)


@app.post("/api/quantum/predict")
async def quantum_predict_endpoint(req: QuantumPredictRequest):
    if req.mode == "classical":
        return quantum_engine.predict_classical(req.features, req.dataset, req.classical_model)
    return quantum_engine.predict_quantum(req.features, req.dataset)


@app.post("/api/quantum/evaluate")
async def quantum_evaluate_endpoint(req: QuantumEvaluateRequest):
    return quantum_engine.evaluate_dataset(req.dataset)


@app.post("/api/quantum/mitigate")
async def quantum_mitigate_endpoint(req: QuantumMitigateRequest):
    return quantum_engine.run_error_mitigation(req.samples, req.strategy)


# ==================== MAIN ====================


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
