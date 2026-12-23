"""The request shapes the services write: schemas, text requests and live voice sessions. `openai_text.py` and `openai_live.py` turn
them into OpenAI's own.

Imports nothing from the app, because curriculum-authoring-service carries the same file: change both (tests/test_genai_client.py
compares them).
"""
import base64
from enum import Enum
from typing import Any, Dict, List, Optional, Union

from pydantic import BaseModel, ConfigDict, field_validator
from pydantic.alias_generators import to_camel


class _Name(str, Enum):
    """Names are upper case; a schema written with "string" or "String" reads the same."""

    @classmethod
    def _missing_(cls, value):
        return cls.__members__.get(str(value).upper())


class Type(_Name):
    STRING = "STRING"
    NUMBER = "NUMBER"
    INTEGER = "INTEGER"
    BOOLEAN = "BOOLEAN"
    ARRAY = "ARRAY"
    OBJECT = "OBJECT"


class _Shape(BaseModel):
    """Fields may be written in snake case or camel case. An unknown field is a mistake and raises."""
    model_config = ConfigDict(extra="forbid", alias_generator=to_camel, populate_by_name=True, arbitrary_types_allowed=True)


class Schema(_Shape):
    type: Optional[Type] = None
    description: Optional[str] = None
    format: Optional[str] = None
    title: Optional[str] = None
    default: Optional[Any] = None
    example: Optional[Any] = None
    enum: Optional[List[str]] = None
    nullable: Optional[bool] = None
    properties: Optional[Dict[str, "Schema"]] = None
    required: Optional[List[str]] = None
    property_ordering: Optional[List[str]] = None
    items: Optional["Schema"] = None
    any_of: Optional[List["Schema"]] = None
    min_items: Optional[int] = None
    max_items: Optional[int] = None
    min_length: Optional[int] = None
    max_length: Optional[int] = None
    minimum: Optional[float] = None
    maximum: Optional[float] = None
    pattern: Optional[str] = None


# ── Content ──────────────────────────────────────────────────────────────────

class Blob(_Shape):
    """Raw bytes. Text is taken as base64 and decoded, which is how the browser sends sound."""
    data: Optional[bytes] = None
    mime_type: Optional[str] = None

    @field_validator("data", mode="before")
    @classmethod
    def _decode(cls, v):
        return base64.b64decode(v) if isinstance(v, str) else v


class Part(_Shape):
    text: Optional[str] = None
    inline_data: Optional[Blob] = None

    @classmethod
    def from_bytes(cls, *, data: bytes, mime_type: str) -> "Part":
        return cls(inline_data=Blob(data=data, mime_type=mime_type))


class Content(_Shape):
    role: Optional[str] = None
    parts: Optional[List[Part]] = None


# ── Text requests ────────────────────────────────────────────────────────────

class ThinkingConfig(_Shape):
    thinking_budget: Optional[int] = None


class GenerateContentConfig(_Shape):
    system_instruction: Optional[Any] = None
    response_mime_type: Optional[str] = None
    response_schema: Optional[Any] = None
    temperature: Optional[float] = None
    top_p: Optional[float] = None
    top_k: Optional[float] = None
    max_output_tokens: Optional[int] = None
    thinking_config: Optional[ThinkingConfig] = None


# ── Tools ────────────────────────────────────────────────────────────────────

class Behavior(_Name):
    BLOCKING = "BLOCKING"
    NON_BLOCKING = "NON_BLOCKING"


class FunctionDeclaration(_Shape):
    name: str
    description: Optional[str] = None
    parameters: Optional[Schema] = None
    behavior: Optional[Behavior] = None


class Tool(_Shape):
    function_declarations: Optional[List[FunctionDeclaration]] = None


class FunctionResponseScheduling(_Name):
    SILENT = "SILENT"
    WHEN_IDLE = "WHEN_IDLE"
    INTERRUPT = "INTERRUPT"


class FunctionResponse(_Shape):
    id: Optional[str] = None
    name: Optional[str] = None
    response: Optional[Dict[str, Any]] = None
    # SILENT: the tutor does not speak because of this answer.
    scheduling: Optional[FunctionResponseScheduling] = None
    # Another answer to the same call will follow.
    will_continue: Optional[bool] = None
    # The reply to this answer gets only these `instructions` and this `text` (tutor_instructions.just_the_facts).
    alone: Optional[Dict[str, str]] = None


# ── Live voice sessions ──────────────────────────────────────────────────────

class StartSensitivity(_Name):
    START_SENSITIVITY_HIGH = "START_SENSITIVITY_HIGH"
    START_SENSITIVITY_LOW = "START_SENSITIVITY_LOW"


class EndSensitivity(_Name):
    END_SENSITIVITY_HIGH = "END_SENSITIVITY_HIGH"
    END_SENSITIVITY_LOW = "END_SENSITIVITY_LOW"


class AutomaticActivityDetection(_Shape):
    disabled: Optional[bool] = None
    start_of_speech_sensitivity: Optional[StartSensitivity] = None
    end_of_speech_sensitivity: Optional[EndSensitivity] = None
    prefix_padding_ms: Optional[int] = None
    silence_duration_ms: Optional[int] = None


class RealtimeInputConfig(_Shape):
    automatic_activity_detection: Optional[AutomaticActivityDetection] = None


class SpeechConfig(_Shape):
    language_code: Optional[str] = None


class SessionResumptionConfig(_Shape):
    handle: Optional[str] = None


class LiveConnectConfig(_Shape):
    system_instruction: Optional[Union[str, Content]] = None
    tools: Optional[List[Tool]] = None
    speech_config: Optional[SpeechConfig] = None
    realtime_input_config: Optional[RealtimeInputConfig] = None
    session_resumption: Optional[SessionResumptionConfig] = None


class ActivityStart(_Shape):
    pass


class ActivityEnd(_Shape):
    pass
