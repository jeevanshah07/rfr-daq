import json
import os
import threading

from app.config import settings

_lock = threading.Lock()


def load() -> dict[str, str]:
    # Read on every call so hand edits to the file apply without a restart.
    try:
        payload = json.loads(settings.sensor_descriptions_path.read_text("utf-8"))
    except FileNotFoundError:
        return {}
    return {str(k): str(v) for k, v in payload.items()}


def set_description(name: str, description: str) -> dict[str, str]:
    with _lock:
        descriptions = load()
        if description:
            descriptions[name] = description
        else:
            descriptions.pop(name, None)
        path = settings.sensor_descriptions_path
        # Sorted keys, one per line: small, clean git diffs.
        payload = json.dumps(
            dict(sorted(descriptions.items())), indent=2, ensure_ascii=False
        )
        tmp_path = path.with_suffix(f"{path.suffix}.{os.getpid()}.tmp")
        tmp_path.write_text(payload + "\n", encoding="utf-8")
        os.replace(tmp_path, path)
        return descriptions
