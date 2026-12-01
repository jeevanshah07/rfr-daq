from fastapi import APIRouter, Depends
from pydantic import BaseModel, field_validator

from app.config import settings
from app.core.auth import require_upload_password
from app.core.errors import bad_request
from app.services import sensor_descriptions

router = APIRouter(prefix="/api/sensor-descriptions", tags=["sensor-descriptions"])


class DescriptionUpdate(BaseModel):
    description: str

    @field_validator("description")
    @classmethod
    def clean(cls, value: str) -> str:
        value = value.strip()
        if len(value) > settings.max_sensor_description_chars:
            raise ValueError(
                f"Description must be at most "
                f"{settings.max_sensor_description_chars} characters"
            )
        return value


@router.get("")
def list_descriptions() -> dict[str, str]:
    return sensor_descriptions.load()


@router.put("/{name:path}")
def update_description(
    name: str,
    payload: DescriptionUpdate,
    _: None = Depends(require_upload_password),
) -> dict[str, str]:
    if not name.strip() or len(name) > 200:
        raise bad_request("Invalid sensor name")
    sensor_descriptions.set_description(name, payload.description)
    return {"name": name, "description": payload.description}
