"""Build compact locality search from GeoNames IN.zip (CC BY 4.0)."""
import csv, gzip, io, json, sys, zipfile
from pathlib import Path
states, rows = [], []
with zipfile.ZipFile(sys.argv[1]) as archive:
    for row in csv.reader(io.TextIOWrapper(archive.open("IN.txt"), encoding="utf8"), delimiter="\t"):
        pin, town, state, district = row[1], row[2], row[3], row[5]
        if state == "Jammu & Kashmir" and district.lower() in ("leh", "kargil", "leh (ladakh)"):
            state = "Ladakh"
        state = {"Pondicherry": "Puducherry"}.get(state, state)
        if state not in states:
            states.append(state)
        try:
            lat, lon = float(row[9]), float(row[10])
        except ValueError:
            continue
        if not (6 < lat < 38 and 68 < lon < 98):
            continue
        rows.append([pin,town,states.index(state),district,round(lat,4),round(lon,4)])
data=json.dumps([states,rows],ensure_ascii=False,separators=(',',':')).encode()
path=Path(__file__).resolve().parents[1]/'dist'/'postal.bin'
path.write_bytes(gzip.compress(data,mtime=0))
print(len(rows),len(states),len({r[0] for r in rows}))
