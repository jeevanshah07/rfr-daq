import json

from fastapi.testclient import TestClient

from app.config import settings
from app.main import app
from app.services.dataset_registry import registry

client = TestClient(app)
AUTH = {"Authorization": "Bearer changeme"}


def test_update_requires_password():
    response = client.put(
        "/api/sensor-descriptions/Speed", json={"description": "Wheel speed"}
    )
    assert response.status_code == 401
    assert not settings.sensor_descriptions_path.exists()


def test_set_list_and_clear_description():
    settings.sensor_descriptions_path.write_text(
        json.dumps({"Zeta": "last"}), encoding="utf-8"
    )
    response = client.put(
        "/api/sensor-descriptions/Analog%20Input%20%231",
        headers=AUTH,
        json={"description": "  Pedal sensor  "},
    )
    assert response.status_code == 200
    assert response.json() == {"name": "Analog Input #1", "description": "Pedal sensor"}

    assert client.get("/api/sensor-descriptions").json() == {
        "Analog Input #1": "Pedal sensor",
        "Zeta": "last",
    }
    # Sorted keys, one per line, so the tracked file diffs cleanly.
    text = settings.sensor_descriptions_path.read_text(encoding="utf-8")
    assert text.index("Analog Input #1") < text.index("Zeta")

    client.put("/api/sensor-descriptions/Zeta", headers=AUTH, json={"description": ""})
    assert client.get("/api/sensor-descriptions").json() == {
        "Analog Input #1": "Pedal sensor"
    }


def test_rejects_overlong_description():
    response = client.put(
        "/api/sensor-descriptions/Speed",
        headers=AUTH,
        json={"description": "x" * (settings.max_sensor_description_chars + 1)},
    )
    assert response.status_code == 422


def test_schema_includes_descriptions():
    csv_path = settings.data_dir / "sample.csv"
    csv_path.write_text("Time,Speed\n0,10\n", encoding="utf-8")
    record = registry.register(csv_path.name, csv_path.stat().st_size)
    settings.sensor_descriptions_path.write_text(
        json.dumps({"Speed": "Wheel speed"}), encoding="utf-8"
    )

    columns = client.get(f"/api/datasets/{record.slug}/schema").json()["columns"]

    assert {c["name"]: c["description"] for c in columns} == {
        "Time": None,
        "Speed": "Wheel speed",
    }


def test_tracked_file_is_valid():
    path = settings.__class__().sensor_descriptions_path
    payload = json.loads(path.read_text(encoding="utf-8"))
    assert payload and all(isinstance(v, str) and v for v in payload.values())
    assert list(payload) == sorted(payload)
