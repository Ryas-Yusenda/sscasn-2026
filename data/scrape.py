
import requests
import json
from pathlib import Path

API_URL = "https://api-rekrutmen.bkn.go.id/portal/api/spf/01a1f6d0-b9de-7098-8ffc-ea929f5ad285"
OUTPUT_FILE = Path(__file__).parent / "formasi.json"

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36",
    "Referer": "https://sscasn.bkn.go.id/",
    "Origin": "https://sscasn.bkn.go.id"
}

try:
    response = requests.get(
        API_URL,
        headers=headers,
        timeout=60
    )

    response.raise_for_status()

    # Validate JSON response
    data = response.json()
except json.JSONDecodeError as error:
    raise SystemExit("API response is not valid JSON.") from error
except requests.RequestException as error:
    raise SystemExit(f"Request failed: {error}") from error

# Save formatted JSON to file
with OUTPUT_FILE.open("w", encoding="utf-8") as file:
    json.dump(data, file, ensure_ascii=False, indent=4)

print(f"Success! Data saved to {OUTPUT_FILE}")
