"""Build compact locality search from GeoNames IN.zip (CC BY 4.0)."""
import csv, gzip, io, json, re, sys, zipfile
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
# India Post office directory, CC0 mirror at ghousekw/india-pincodes,
# revision 21dc9cc0b726db9df6771cf0414a850eac576891 (pincode.csv).
def locality(name):
    return re.sub(r"\s+[hbs]\.?o\.?$", "", name.lower()).strip()

def state_key(name):
    return name.lower().removeprefix("the ").replace("&", "and")

portals = json.loads((Path(__file__).resolve().parents[1]/"dist/state-portals.json").read_text())
names = {state_key(s): s for s in portals}
office_rows = {}
with open(sys.argv[2], encoding="utf-8-sig") as offices:
    for office in csv.DictReader(offices):
        state = names.get(state_key(office["statename"]))
        pin, name = office["pincode"], office["officename"].strip()
        if not state or not re.fullmatch(r"[1-9]\d{5}", pin) or not name:
            continue
        try:
            lat, lon = float(office["latitude"]), float(office["longitude"])
        except ValueError:
            continue
        if not (6 < lat < 38 and 68 < lon < 98):
            continue
        if state not in states:
            states.append(state)
        office_rows[pin,locality(name)] = [pin,name,states.index(state),office["district"].title(),
            round(lat,5),round(lon,5),office["delivery"]]
rows = list(office_rows.values()) + [r for r in rows if (r[0],locality(r[1])) not in office_rows]
data=json.dumps([states,rows],ensure_ascii=False,separators=(',',':')).encode()
path=Path(__file__).resolve().parents[1]/'dist'/'postal.bin'
path.write_bytes(gzip.compress(data,mtime=0))
print(len(rows),len(states),len({r[0] for r in rows}))
