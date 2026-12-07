"""
Qore Database Models
"""
from sqlalchemy import Column, String, DateTime, Boolean, Integer, Text, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
import uuid

Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, unique=True, nullable=False, index=True)
    name = Column(String, nullable=False)
    avatar = Column(String, nullable=True)
    role = Column(String, default="student")  # student, researcher, admin
    provider = Column(String, nullable=True)  # google, github, local
    provider_id = Column(String, nullable=True)
    hashed_password = Column(String, nullable=True)

    # Tracking
    created_at = Column(DateTime, default=datetime.utcnow)
    last_login = Column(DateTime, default=datetime.utcnow)
    streak = Column(String, default="1")
    is_active = Column(Boolean, default=True)


class LearningProgress(Base):
    __tablename__ = "learning_progress"

    user_id = Column(String, ForeignKey("users.id"), primary_key=True)
    xp = Column(Integer, default=0)
    completed_module_ids = Column(Text, default="[]")
    quiz_scores = Column(Text, default="{}")
    learning_interests = Column(Text, default="[]")
    lab_challenges = Column(Text, default="[]")
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ExperimentRecord(Base):
    __tablename__ = "experiments"

    id = Column(String, primary_key=True, default=lambda: f"exp_{uuid.uuid4().hex[:12]}")
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    dataset = Column(String, nullable=False)
    parameters_json = Column(Text, default="{}")
    metrics_json = Column(Text, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow)


class ModelRecord(Base):
    __tablename__ = "models"

    id = Column(String, primary_key=True, default=lambda: f"mod_{uuid.uuid4().hex[:12]}")
    user_id = Column(String, ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    dataset = Column(String, nullable=False)
    model_type = Column(String, default="Quantum VQC")
    parameters_json = Column(Text, default="{}")
    metrics_json = Column(Text, default="{}")
    weights = Column(Text, default="")
    ai_docs_json = Column(Text, nullable=True)
    resource_metrics_json = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
