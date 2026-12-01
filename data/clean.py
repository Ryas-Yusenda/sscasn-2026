import json
from pathlib import Path


pendidikan = "S-1 INFORMATIKA"
jenis_formasi = "UMUM"

data_dir = Path(__file__).parent
input_file = data_dir / "formasi.json"
output_file = data_dir / "clean.json"
website_output_file = data_dir.parent / "website" / "clean.json"

with input_file.open(encoding="utf-8") as file:
    formasi_data = json.load(file)

formasi = formasi_data.get("data", [])
hasil = [
    item
    for item in formasi
    if item.get("jenis_formasi") == jenis_formasi
    and pendidikan
    in [nama.strip() for nama in (item.get("nama_pendidikan") or "").split("|")]
]

for destination in (output_file, website_output_file):
    destination.parent.mkdir(parents=True, exist_ok=True)
    with destination.open("w", encoding="utf-8") as file:
        json.dump(hasil, file, ensure_ascii=False, indent=4)

print(f"{len(hasil)} data disimpan ke {output_file} dan {website_output_file}")