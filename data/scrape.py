
import requests
import json

API_URL = "https://api-rekrutmen.bkn.go.id/portal/api/spf/01a1f6d0-b9de-7098-8ffc-ea929f5ad285"
OUTPUT_FILE = "formasi.json"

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

    # Save formatted JSON to file
    with open(OUTPUT_FILE, "w", encoding="utf-8") as file:
        json.dump(data, file, ensure_ascii=False, indent=4)

    print(f"Success! Data saved to {OUTPUT_FILE}")

except requests.RequestException as e:
    print(f"Request failed: {e}")

except json.JSONDecodeError:
    print("API response is not valid JSON.")
