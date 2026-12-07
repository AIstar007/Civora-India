<div align="center">

# 🏛️ CIVORA

**One place to reach India's public services — scholarships, food-safety recalls, grievances, and Delhi's city guide.**

![Coverage](https://img.shields.io/badge/Coverage-India_+_Delhi-FF9933?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-Workflow_Tests-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-Build_Scripts-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Transformers.js](https://img.shields.io/badge/Transformers.js-MiniLM_On--Device-FFD21E?style=for-the-badge&logo=huggingface&logoColor=black)
![OpenStreetMap](https://img.shields.io/badge/OpenStreetMap-Places_+_Water-7EBC6F?style=for-the-badge&logo=openstreetmap&logoColor=white)
![Open-Meteo](https://img.shields.io/badge/Open--Meteo-Weather-0EA5E9?style=for-the-badge)

CIVORA connects students and residents to public services in India. National services cover **NSP scholarships**, **FSSAI recalls** and **CPGRAMS**. Local coverage starts with **Delhi**. Every service page and source note identifies the publisher and scope — official sites handle sign-in, eligibility, applications and status.

</div>

---

## 🌐 Platform Overview

| Area | What it does |
|---|---|
| **National services** | NSP scholarships · FSSAI recalls (via FoSCoS) · CPGRAMS grievances |
| **Live feeds** | NSP announcements, NSP scheme listing, Delhi weather, Delhi drinking-water points |
| **Regional guide** | Delhi places, transit, online services and notices — deep-linkable (`guide.html#places`, `#online`, `#notices`) |
| **India regional search** | Postal-area search over GeoNames and Department of Posts data, plus live OpenStreetMap place search |
| **Mitra assistant** | Source-linked answers over services, area search, weather, scholarship deadlines and notices |
| **Daily editions** | Fixed-source updater that refreshes saved publisher editions for ten topics |

> CIVORA is a directory and aggregator. It makes **no local safety determination** and no negative-match claim for recalls — FoSCoS is the authoritative Indian recall lookup.

---

## 🏗️ Architecture

```mermaid
graph TD
    USER["👤 Student / Resident"]
    WEB["🖥️ Browser Files\nHTML · guide.html · Mitra"]
    WORKER["⚙️ Sites Worker\nStatic files + fixed-source endpoints\n15-min success cache"]

    NSP["🎓 NSP\nAnnouncements · schemes"]
    METEO["🌦️ Open-Meteo\nCentral Delhi weather"]
    OVP["🗺️ Overpass / OSM\nWater points · places"]
    BOARD["📰 Delhi publishers + PIB\n/api/board/{topic}"]

    BUNDLE["📦 Bundled Editions\nPlaces · stations · postal index\nrequire a release to refresh"]
    SNAP["🗂️ Saved Editions\nDated fallback snapshots"]

    OFFICIAL["🏛️ Official Sites\nCPGRAMS · FoSCoS · DMRC · IMD"]

    USER --> WEB
    WEB --> WORKER
    WORKER --> NSP
    WORKER --> METEO
    WORKER --> OVP
    WORKER --> BOARD
    WEB --> BUNDLE
    WORKER -->|upstream failure| SNAP
    WEB -->|auth · eligibility · status| OFFICIAL
```

---

## 🔄 Live Feed Resilience

```mermaid
graph LR
    REQ["📥 Page requests data"]
    SNAPSHOT["🗂️ Render dated\nsource snapshot\nimmediately"]
    CACHE{"💾 Cached\n< 15 min?"}
    FETCH["🌍 Fetch fixed upstream"]
    PARSE{"🔎 Parser OK?\nFails closed on\nempty / changed"}
    LIVE["✅ Replace with live data"]
    FAIL["⚠️ HTTP 503\nFirst-party fallback\n+ publisher link"]

    REQ --> SNAPSHOT
    SNAPSHOT --> CACHE
    CACHE -->|Hit| LIVE
    CACHE -->|Miss| FETCH
    FETCH --> PARSE
    PARSE -->|Valid| LIVE
    PARSE -->|Invalid / outage| FAIL
```

---

## 📡 Worker Endpoints

All endpoints are **read-only** and bound to **fixed sources** — no external content or target URL is ever accepted.

| Endpoint | Source | Behavior |
|---|---|---|
| `/api/notices` | NSP homepage announcements | Fails closed on an empty or changed section; publisher text shown as plain text |
| `/api/schemes` | Public NSP scheme listing | Stage-specific dates and specifications as published |
| `/api/weather` | Open-Meteo | Modeled temperature + apparent temperature for central Delhi; model time in IST; links to IMD |
| `/api/water` | OpenStreetMap via Overpass | Public drinking-water nodes in the Delhi bounding box · capped at 150 · private/prohibited access excluded |
| `/api/board/{topic}` | Allowlisted Delhi publishers + national PIB feed | 15-minute cache · dated saved edition if the publisher is down · dates shown only when supplied |
| `/api/edition/{topic}` | Daily updater (POST) / read (GET) | Refreshes saved editions — see [Daily Edition Updater](#-daily-edition-updater) |

Successful responses can be cached for **15 minutes**. Upstream failures return **HTTP 503** and the UI offers a first-party fallback.

---

## 🚇 Delhi Data Notes

| Dataset | Source | Caveat |
|---|---|---|
| **Station search** | 119 complete, single-row records from the DMRC published access guide | Historical infrastructure guide — **not an outage feed** |
| **Lift access points** | DMRC accessibility document | Operation needs independent confirmation — DMRC helpline **155370** or the operator's Digital Feedback Book |
| **Place collection (Dec 2026)** | Delhi Open Transit Data · bounded OSM extract · named agency/tourism destinations | Includes boarding points and stops beyond the Delhi boundary; nearest metro is an **approximate** geographic match |
| **Drinking water** | OpenStreetMap contributors | Coordinates establish **mapped locations only** |
| **Weather** | Open-Meteo model | Review Open-Meteo licensing before commercial use |

User coordinates are used **in memory only** for optional distance sorting.

---

## 🇮🇳 India Regional Search

| Layer | Source | Note |
|---|---|---|
| **Postal index** | GeoNames India postal records (CC BY 4.0) | Rebuild with `python3 scripts/build-postal.py IN.zip pincode.csv` |
| **Geocoded offices** | Department of Posts directory (CC0 mirror `ghousekw/india-pincodes`, revision pinned in `build-postal.py`) | Postal centroids and nearest postal areas are approximate |
| **Live place search** | OpenStreetMap around rounded coordinates | Excludes explicitly private facilities · up to 150 results per category |
| **Delhi atlas** | Bundled | Remains available separately |
| **Regional portals** | Direct links | Publisher sites determine service availability |

---

## 🤖 Mitra

```mermaid
graph TD
    Q["🗣️ Question\ntext or speech"]
    TR["🌐 Translation\nGoogle Translate when supported\nOriginal preserved on failure"]
    RANK{"🧠 Semantic ranking"}
    MINI["⚡ On-device MiniLM\nTransformers.js"]
    TEXT["🔤 Text ranking fallback\nmodel downloading / unavailable"]
    SRC["📚 Source-linked results\nServices · areas · weather\ndeadlines · notices"]

    Q --> TR --> RANK
    RANK -->|Model ready| MINI
    RANK -->|Otherwise| TEXT
    MINI --> SRC
    TEXT --> SRC
```

- Speech recognition is **browser-dependent**.
- Wake listening requires **explicit activation** and a visible tab.
- Page and query translation use Google Translate when supported and preserve the original on failure.

---

## 🚀 Quick Start

Install Node.js 22 or newer and Python 3. Run these commands from the repository root.

```bash
# Run workflow checks
node test.cjs

# Build the deployment bundle
python3 scripts/build-worker.py

# Start Civora locally (this also rebuilds the bundle)
node scripts/dev.mjs
```

Open http://localhost:5173/guide.html. [Download the Codex Evidence Pack (PDF)](https://raw.githubusercontent.com/AIstar007/Civora-India/main/docs/Codex-Evidence-Pack.pdf).

The Sites Worker serves the browser files and the read-only fixed-source endpoints. Opening the HTML locally provides the directory, but **live feeds require the Worker**.

---

## 🔁 Daily Edition Updater

Keeps saved publisher editions fresh while the site is owner-private, using Sites service access.

| Step | Detail |
|---|---|
| **Credential** | Obtain the current service credential from `get_site`; send it **only** to the exact live Site origin as `OAI-Sites-Authorization: Bearer <credential>` — never log it |
| **Topics** | `environment` · `transport` · `health` · `revenue` · `labour` · `water` · `families` · `welfare` · `disaster` · `india` |
| **Per topic** | `POST /api/edition/{topic}` → `GET` the same URL → compare `checkedAt` and item count |
| **Concurrency** | Maximum **two** at a time |
| **On upstream failure** | Leave the last successful edition in place and report the affected publisher |

Live requests continue separately. The updater accepts no external content or target URL.

---

## 🛡️ Trust & Safety Principles

| Principle | Meaning |
|---|---|
| **Attribute everything** | Service pages and source notes name the publisher and scope |
| **Fail closed** | Parsers reject empty or changed upstream sections instead of guessing |
| **No fabricated safety claims** | No local negative-match or recall-safety determination |
| **Plain-text publisher content** | Publisher text is displayed as plain text, not executed |
| **Official sites do the sensitive work** | Authentication, eligibility, application submission and status stay on official destinations |
| **Approximate means approximate** | Postal centroids, nearest-metro and mapped coordinates are labelled as such |

---

## 📚 Sources & Attribution

| Source | Used for |
|---|---|
| [National Scholarship Portal](https://scholarships.gov.in) | Announcements and scheme listing |
| [FoSCoS / FSSAI](https://foscos.fssai.gov.in) | Authoritative recall lookup |
| [CPGRAMS](https://pgportal.gov.in) | Grievance sign-in and status |
| [Open-Meteo](https://open-meteo.com) · [IMD](https://mausam.imd.gov.in) | Weather model and official link |
| [OpenStreetMap](https://www.openstreetmap.org) via Overpass | Water points and live place search |
| DMRC accessibility / access guide | Station and lift records |
| Delhi Open Transit Data | Transit coordinates |
| GeoNames (CC BY 4.0) · Department of Posts (CC0 mirror) | Postal index |
| PIB · allowlisted Delhi publishers | Notice boards |

---

<div align="center">

**Built by [Alen Thomas](https://github.com/AIstar007)**

[![GitHub](https://img.shields.io/badge/GitHub-AIstar007-181717?style=for-the-badge&logo=github)](https://github.com/AIstar007)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin)](https://linkedin.com/in/alen-thomas-3558bb187/)
[![Portfolio](https://img.shields.io/badge/Portfolio-Visit-FF5722?style=for-the-badge&logo=vercel&logoColor=white)](https://portfolio-website-alpha-nine-69.vercel.app/)

</div>
