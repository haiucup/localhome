"""Membuat tabel kecamatan untuk mencari kode kelurahan BMKG terdekat.

Pakai: python3 -I scripts/make-areas.py <folder kec> <wilayah.sql>

Bahan (lisensi MIT, lihat public/licenses/wilayah.txt):
- https://github.com/cahyadsn/wilayah_boundaries, folder db/kec
- https://github.com/cahyadsn/wilayah, file db/wilayah.sql

Tiap baris hasil: kode kelurahan tanpa titik, lintang, bujur.
"""
import re
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'src/features/weather/areas.txt'
kec_dir, wilayah = Path(sys.argv[1]), Path(sys.argv[2])

# Satu kelurahan mewakili kecamatannya: yang kodenya paling kecil.
village = {}
for code in re.findall(r"\('(\d\d\.\d\d\.\d\d\.\d{4})'", wilayah.read_text()):
    district = code[:8]
    village[district] = min(code, village.get(district, code))

rows, skipped = {}, []
for file in sorted(kec_dir.glob('*.sql')):
    for district, lat, lon in re.findall(r"\('(\d\d\.\d\d\.\d\d)','(?:[^'\\]|\\.|'')*',(-?[\d.]+),(-?[\d.]+),", file.read_text()):
        lat, lon = float(lat), float(lon)
        if district in village and -12 < lat < 7 and 94 < lon < 142:
            rows[district] = f"{village[district].replace('.', '')},{lat:.2f},{lon:.2f}"
        else:
            skipped.append((district, lat, lon))

OUT.write_text('\n'.join(rows[key] for key in sorted(rows)) + '\n')
print(len(rows), 'kecamatan,', len(village) - len(rows), 'tanpa koordinat,', 'dilewati:', skipped[:10])
