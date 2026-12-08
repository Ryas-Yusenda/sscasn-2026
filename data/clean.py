import json
import re
from datetime import datetime, timezone
from pathlib import Path


JENIS_FORMASI = "UMUM"
GROUP_PENDIDIKAN = "S-1/Sarjana"
PENDIDIKAN = "S-1 INFORMATIKA"
UMUR = 26

HIDDEN_FIELD_LABELS = {
    "persyaratan": [
        r"body mass index",
    ],
    "lokasi_formasi": [
        r"\| Universitas",
        r"\| Politeknik",
        r"papua",
        r"Badan Intelijen Negara \|",
        r"Badan Gizi Nasional \| KPPG Kelas I (?!Sumatera Utara\b)[^|]+ \|",
        r"Kementerian Kehutanan \| (?!.*\bSumatera Utara\b).*Tata Usaha",
        r"Provinsi (?!Sumatera Utara\b).*",
    ],
    "nama_pendidikan": [
        r"S-1 ILMU KESEJAHTERAAN SOSIAL",
      ],
    "nama_jabatan": [
        r"Penata Perizinan Ahli Pertama", #Fungsional
        r"Penelaah Teknis Kebijakan", #Pelaksana
        r"Penata Kelola Sistem dan Teknologi Informasi", #Pelaksana
    ],
}

data_dir = Path(__file__).parent
input_file = data_dir / "formasi.json"
output_file = data_dir / "clean.json"
website_output_file = data_dir.parent / "website" / "clean.json"
last_updated_file = data_dir.parent / "website" / "last-updated.json"

with input_file.open(encoding="utf-8") as file:
    formasi_data = json.load(file)

formasi = formasi_data.get("data", [])
hasil = []
all_agencies = sorted(
    {
        str(item.get("instansi")).strip()
        for item in formasi
        if str(item.get("instansi") or "").strip()
    },
    key=str.casefold,
)

for item in formasi:
    if (
        item.get("jenis_formasi") != JENIS_FORMASI
        or GROUP_PENDIDIKAN
        not in [nama.strip() for nama in (item.get("group_pendidikan") or "").split("|")]
        or PENDIDIKAN
        not in [nama.strip() for nama in (item.get("nama_pendidikan") or "").split("|")]
        or item.get("usia_max") < UMUR
    ):
        continue

    hidden_reasons = []
    for field, patterns in HIDDEN_FIELD_LABELS.items():
        field_value = str(item.get(field) or "")
        for pattern in patterns:
            match = re.search(pattern, field_value, re.IGNORECASE)
            if match:
                hidden_reasons.append(f"{field}: {match.group()}")

    hasil_item = {**item, "is_hidden": bool(hidden_reasons)}
    if hidden_reasons:
        hasil_item["is_hidden_reason"] = hidden_reasons
    hasil.append(hasil_item)

clean_result = {
    "formasi": hasil,
    "all_agencies": all_agencies,
}

for destination in (output_file, website_output_file):
    destination.parent.mkdir(parents=True, exist_ok=True)
    with destination.open("w", encoding="utf-8") as file:
        json.dump(clean_result, file, ensure_ascii=False, indent=4)

last_updated = {
    "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
}
with last_updated_file.open("w", encoding="utf-8") as file:
    json.dump(last_updated, file, ensure_ascii=False, indent=4)

print(
    f"{len(hasil)} data disimpan ke {output_file} dan {website_output_file}; "
    f"waktu pembaruan dicatat di {last_updated_file}"
)