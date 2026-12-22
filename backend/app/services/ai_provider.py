"""Which company answers a request that carries a child's voice, answers or records.

OpenAI's guidance asks for zero data retention before a child under 13's data is sent. Chris chose to use it at home with his own
children before that is approved (2026-12-22). So OpenAI is offered to the accounts named in LUMINA_HOME_ACCOUNTS (emails or uids,
comma separated), and to every account only once OPENAI_ZDR_APPROVED=yes. Any other family stays on Gemini.
"""
from typing import Optional

from ..core.config import settings


def openai_allowed_for(uid: Optional[str], email: Optional[str]) -> bool:
    if str(settings.OPENAI_ZDR_APPROVED).strip().lower() == "yes":
        return True
    home = {a.strip().lower() for a in settings.LUMINA_HOME_ACCOUNTS.split(",") if a.strip()}
    return any(v and v.lower() in home for v in (uid, email))


def live_provider(uid: Optional[str], email: Optional[str], email_verified: bool = False) -> str:
    """'openai' or 'gemini' for one live session. An unverified address proves nothing, so then only the uid counts."""
    if str(settings.LUMINA_LIVE_PROVIDER).strip().lower() != "openai" or not settings.OPENAI_API_KEY:
        return "gemini"
    return "openai" if openai_allowed_for(uid, email if email_verified else None) else "gemini"
