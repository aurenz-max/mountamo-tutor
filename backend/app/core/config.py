# backend/app/core/config.py

from pydantic_settings import BaseSettings
from pydantic import Field  # ← ADD THIS IMPORT
from typing import Optional
from pathlib import Path

class Settings(BaseSettings):
    # Declared so local dotenv validation accepts the generation credential.
    # Never include this value in settings repr/log output.
    LUMINA_GENERATION_SIGNING_KEY: str = Field(default="", repr=False)
    PROJECT_NAME: str = "AI Tutor"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"

    # Deployment environment marker. Dev-only affordances (fault injection)
    # refuse to arm unless this explicitly says dev — defaulting to production
    # keeps them impossible to trip by setting a single stray env var.
    ENVIRONMENT: str = Field(default="production", env="ENVIRONMENT")

    # Fault injection for the Lumina tutor transport (DI BACKLOG item 5's
    # verification path — dev ONLY, gated on ENVIRONMENT above). When > 0, the
    # first cue-classified client text of a session arms a mute: model output
    # (audio + transcription + text) is dropped for this many seconds, which
    # reproduces the mid-run "dead session behind a silent Listening…" stall so
    # the client's liveness ladder can be exercised without a human sitting.
    # NEVER persist this in .env — the arming site (lumina_tutor.py) refuses
    # values that aren't in the PROCESS environment, so it can only be armed
    # shell-scoped for a single run ($env:LUMINA_FAULT_MUTE_S='25'; uvicorn …).
    LUMINA_FAULT_MUTE_S: int = Field(default=0, env="LUMINA_FAULT_MUTE_S")
    # How many sessions (one mute episode each) the fault arms for before going
    # inert, counted per server process. 1 = stall once, recovery's reconnect
    # gets a healthy session (ladder level 2 must END COHERENT); 2 = the
    # reconnected session stalls too (ladder must reach the level-3 card).
    LUMINA_FAULT_MUTE_EPISODES: int = Field(default=1, env="LUMINA_FAULT_MUTE_EPISODES")
    # Companion fault: forced mid-session Gemini connection drop. When > 0, the
    # first cue-classified client text of a session arms a timer; that many
    # seconds later the receive loop raises, reproducing the observed 1011/1008
    # "connection died mid-sentence" class so the transparent-resume path (and
    # its continue-don't-regreet steering) can be exercised on demand. Same
    # rules as the mute flag: dev ONLY, process-env only, NEVER persist in .env
    # (the arming site refuses persisted forms loudly).
    LUMINA_FAULT_DROP_S: int = Field(default=0, env="LUMINA_FAULT_DROP_S")
    LUMINA_FAULT_DROP_EPISODES: int = Field(default=1, env="LUMINA_FAULT_DROP_EPISODES")
    
    # Database settings
    DATABASE_URL: str = "sqlite:///./ai_tutor.db"

    DEFAULT_AI_SERVICE: str

    DEFAULT_AI_REVIEW_SERVICE: str
    
    # Azure Text-to-Speech settings
    TTS_KEY: Optional[str] = None
    TTS_REGION: Optional[str] = None
    
    # Security settings
    SECRET_KEY: str = "your-secret-key-here"  # Change this!
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 8  # 8 days

    COSMOS_ENDPOINT: str
    COSMOS_KEY: str 
    COSMOS_DATABASE: str

    GEMINI_API_KEY: str
    GEMINI_GENERATE_KEY: str
    GEMINI_ASSESSMENT_PROMPT: str
    GEMINI_TUTOR_PROMPT: str

    GEMINI_STT_API_KEY: str

    # OpenAI. The live tutor runs on it when LUMINA_LIVE_PROVIDER=openai, for the accounts services/ai_provider.py allows.
    OPENAI_API_KEY: str = Field(default="", repr=False)
    LUMINA_LIVE_PROVIDER: str = "gemini"
    LUMINA_HOME_ACCOUNTS: str = ""
    # The backend's text calls: services/genai_client.py.
    LUMINA_CONTENT_AI: str = "gemini"
    LUMINA_LEARNER_AI: str = "gemini"
    OPENAI_ZDR_APPROVED: str = ""
    # Most that pictures made on demand may cost in one UTC day (services/picture_maker.py). 0 turns making off.
    LUMINA_PICTURES_DAILY_USD: float = 2.0
    # Google Cloud Storage bucket that computers share those pictures through (services/picture_cloud.py). Empty keeps them on this one.
    LUMINA_PICTURES_BUCKET: str = ""
    LUMINA_OPENAI_LIVE_MODEL: str = "gpt-realtime-2.1-mini"
    LUMINA_OPENAI_LIVE_EFFORT: str = "low"
    LUMINA_OPENAI_VOICE: str = "shimmer"
    # Who decides when the child has started and finished speaking. "app": the client's detector (voiceTurnMachine.ts).
    # "semantic_vad" or "server_vad": OpenAI's, and the client's brackets are ignored. Eagerness is for semantic_vad.
    # On 14 recordings (tests/tutor_live/turn_detection_check.py, 2026-12-22) semantic_vad "auto" got 12 right, ours 10.
    LUMINA_OPENAI_TURNS: str = "semantic_vad"
    LUMINA_OPENAI_EAGERNESS: str = "auto"
    # A child who talks over a line that is still playing stops it. False: the line plays to its end.
    LUMINA_OPENAI_TALK_OVER: bool = True
    LUMINA_OPENAI_TRANSCRIBE_MODEL: str = "gpt-transcribe"

    IMAGE_LIBRARY_PATH: str
    
    # Azure Blob Storage Configuration
    AZURE_STORAGE_CONNECTION_STRING: str = ""
    AZURE_STORAGE_ACCOUNT_KEY: str = ""
    AZURE_STORAGE_CONTAINER_NAME: str = "audio-files"
    
    # Curriculum-specific storage settings
    CURRICULUM_CONTAINER_NAME: str = "curriculum-data"
    CURRICULUM_CACHE_TTL_MINUTES: int = 60  # Cache curriculum for 1 hour

    # Cross-grade progression (backend/docs/ISSUE_CROSS_GRADE_PROGRESSION.md):
    # when a subject's grade frontier is exhausted the planner always records
    # a promotion-ready signal; with this flag on it also auto-applies the
    # per-subject grade override so the next plan draws from the next grade.
    # Default ON: a student who masters their grade advances automatically —
    # the frontier never dead-ends. Set AUTO_GRADE_PROMOTION=false to hold
    # promotion behind an explicit approval step instead (promotion_ready is
    # still recorded either way).
    AUTO_GRADE_PROMOTION: bool = Field(default=True, env="AUTO_GRADE_PROMOTION")

    LEARNING_PATHS_CONTAINER_NAME: str = "learning-paths-data"

    # BigQuery Configuration
    GCP_PROJECT_ID: str = Field(env="GCP_PROJECT_ID")
    BIGQUERY_DATASET_ID: str = Field(default="analytics", env="BIGQUERY_DATASET_ID")
    
    # Google Cloud Authentication
    GOOGLE_APPLICATION_CREDENTIALS: Optional[str] = Field(None, env="GOOGLE_APPLICATION_CREDENTIALS")


    # Cache Configuration
    ANALYTICS_CACHE_TTL_MINUTES: int = Field(default=15, env="ANALYTICS_CACHE_TTL_MINUTES")
    ENABLE_QUERY_CACHING: bool = Field(default=True, env="ENABLE_QUERY_CACHING")
    
    # ETL Configuration
    ETL_BATCH_SIZE: int = Field(default=1000, env="ETL_BATCH_SIZE")
    ETL_MAX_RETRIES: int = Field(default=3, env="ETL_MAX_RETRIES")
    
    # Cost Management
    DAILY_QUERY_BUDGET_USD: float = Field(default=1.0, env="DAILY_QUERY_BUDGET_USD")
    ALERT_ON_HIGH_COSTS: bool = Field(default=True, env="ALERT_ON_HIGH_COSTS")


    # ================================
    # 🔥 FIREBASE AUTHENTICATION CONFIG
    # ================================
    
    # Firebase Admin SDK Configuration
    FIREBASE_ADMIN_CREDENTIALS_PATH: str = Field(
        default="backend/credentials/firebase-admin.json",
        env="FIREBASE_ADMIN_CREDENTIALS_PATH"
    )

    # Firebase credentials as JSON string (for Cloud Run with Secret Manager)
    FIREBASE_ADMIN_CREDENTIALS_JSON: Optional[str] = Field(None, env="FIREBASE_ADMIN_CREDENTIALS_JSON")

    # Firebase Project Configuration
    FIREBASE_PROJECT_ID: Optional[str] = Field(None, env="FIREBASE_PROJECT_ID")
    FIREBASE_WEB_API_KEY: Optional[str] = Field(None, env="FIREBASE_WEB_API_KEY")
    FIREBASE_AUTH_DOMAIN: Optional[str] = Field(None, env="FIREBASE_AUTH_DOMAIN")
    
    # Authentication Security Settings
    AUTH_PASSWORD_MIN_LENGTH: int = Field(default=8, env="AUTH_PASSWORD_MIN_LENGTH")
    AUTH_REQUIRE_EMAIL_VERIFICATION: bool = Field(default=False, env="AUTH_REQUIRE_EMAIL_VERIFICATION")
    # Invite-only signup: /api/auth/register rejects requests without a valid
    # invite code (Firestore `invite_codes`, minted via scripts/mint_invite.py).
    # Set INVITE_REQUIRED_FOR_SIGNUP=false to reopen public signup.
    INVITE_REQUIRED_FOR_SIGNUP: bool = Field(default=True, env="INVITE_REQUIRED_FOR_SIGNUP")
    AUTH_ENABLE_MFA: bool = Field(default=False, env="AUTH_ENABLE_MFA")
    AUTH_SESSION_TIMEOUT_MINUTES: int = Field(default=60, env="AUTH_SESSION_TIMEOUT_MINUTES")
    
    # Rate Limiting for Auth Endpoints
    AUTH_RATE_LIMIT_REQUESTS: int = Field(default=5, env="AUTH_RATE_LIMIT_REQUESTS")
    AUTH_RATE_LIMIT_WINDOW_MINUTES: int = Field(default=15, env="AUTH_RATE_LIMIT_WINDOW_MINUTES")
    
    # User Profile Storage Configuration
    USER_PROFILES_CONTAINER_NAME: str = Field(default="user-profiles", env="USER_PROFILES_CONTAINER_NAME")
    AUTH_ANALYTICS_ENABLED: bool = Field(default=True, env="AUTH_ANALYTICS_ENABLED")

    RATE_LIMIT_ENABLED: bool = True
    AUTH_PASSWORD_MIN_LENGTH: int = 8
    
    @property
    def firebase_admin_credentials_full_path(self) -> str:
        """Get the absolute path to Firebase admin credentials"""
        base_dir = Path(__file__).parent.parent.parent  # Go up to project root
        return str(base_dir / self.FIREBASE_ADMIN_CREDENTIALS_PATH)
    
    @property
    def firebase_credentials_exist(self) -> bool:
        """Check if Firebase credentials file exists"""
        return Path(self.firebase_admin_credentials_full_path).exists()
        
    def get_firebase_config_for_frontend(self) -> dict:
        """Get Firebase config for frontend (excluding sensitive data)"""
        return {
            "apiKey": self.FIREBASE_WEB_API_KEY,
            "authDomain": self.FIREBASE_AUTH_DOMAIN,
            "projectId": self.FIREBASE_PROJECT_ID,
        }
    

    class Config:
        env_file = ".env"
        case_sensitive = False

settings = Settings()
