"""Whether a request that carries a child's voice, answers or records may go to OpenAI, the only AI company the backend uses.

OpenAI's guidance asks for zero data retention before a child under 13's data is sent. Chris chose to use it at home with his own
children before that is approved (2026-12-22). So it is open to the accounts named in LUMINA_HOME_ACCOUNTS (emails or uids, comma
separated), and to every account only once OPENAI_ZDR_APPROVED=yes. For any other family the tutor and the answer checks are off.
"""
from typing import Any, Dict, Optional

from ..core.config import settings


# The WebSocket close code of a refused tutor. The app reads it (`helpAvailability.ts`) to tell the child and go on without one.
LIVE_NOT_ALLOWED_CODE = 4030
# The close code when the sign-in is missing or not valid. The app tries once with a fresh one, then goes on without a tutor.
LIVE_SIGN_IN_CODE = 4001


class LearnerDataNotAllowed(Exception):
    """This account's data may not be sent. Nothing was sent."""

    def __init__(self):
        super().__init__("The AI tutor is not available for this account yet")


def openai_allowed_for(uid: Optional[str], email: Optional[str]) -> bool:
    if str(settings.OPENAI_ZDR_APPROVED).strip().lower() == "yes":
        return True
    home = {a.strip().lower() for a in settings.LUMINA_HOME_ACCOUNTS.split(",") if a.strip()}
    return any(v and v.lower() in home for v in (uid, email))


def live_allowed(token: Dict[str, Any]) -> bool:
    """`token` is the verified Firebase token. An unverified address proves nothing, so then only the uid counts."""
    return openai_allowed_for(token.get("uid"), token.get("email") if token.get("email_verified") is True else None)
