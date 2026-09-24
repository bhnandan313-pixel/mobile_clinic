"""
One-time script to seed the database with sample Karnataka villages.
Run once, then delete or ignore.
"""
from app import app, db
from models import Village

SAMPLE_VILLAGES = [
    {"name": "Halasuru",       "state": "Karnataka", "lat": 14.12, "lon": 75.40, "population": 3200, "accessibility_score": 25, "vulnerability_factor": 1.8},
    {"name": "Kanakatte",      "state": "Karnataka", "lat": 14.35, "lon": 75.62, "population": 1800, "accessibility_score": 18, "vulnerability_factor": 2.1},
    {"name": "Mallapura",      "state": "Karnataka", "lat": 14.58, "lon": 75.85, "population": 4500, "accessibility_score": 40, "vulnerability_factor": 1.5},
    {"name": "Hebbur",         "state": "Karnataka", "lat": 14.80, "lon": 76.10, "population": 2100, "accessibility_score": 12, "vulnerability_factor": 2.4},
    {"name": "Gudgeri",        "state": "Karnataka", "lat": 15.05, "lon": 75.30, "population": 5600, "accessibility_score": 55, "vulnerability_factor": 1.2},
    {"name": "Nandikeshwar",   "state": "Karnataka", "lat": 15.30, "lon": 75.55, "population": 980,  "accessibility_score": 8,  "vulnerability_factor": 2.8},
    {"name": "Mugad",          "state": "Karnataka", "lat": 15.50, "lon": 74.95, "population": 7200, "accessibility_score": 62, "vulnerability_factor": 1.1},
    {"name": "Siddapura",      "state": "Karnataka", "lat": 14.35, "lon": 74.88, "population": 1500, "accessibility_score": 15, "vulnerability_factor": 2.3},
    {"name": "Hirekerur",      "state": "Karnataka", "lat": 14.45, "lon": 75.40, "population": 8900, "accessibility_score": 70, "vulnerability_factor": 1.0},
    {"name": "Kalasa",         "state": "Karnataka", "lat": 13.23, "lon": 75.37, "population": 2800, "accessibility_score": 20, "vulnerability_factor": 2.0},
    {"name": "Agumbe",         "state": "Karnataka", "lat": 13.50, "lon": 75.10, "population": 1100, "accessibility_score": 10, "vulnerability_factor": 2.6},
    {"name": "Yellapur",       "state": "Karnataka", "lat": 14.97, "lon": 74.71, "population": 3400, "accessibility_score": 30, "vulnerability_factor": 1.7},
    {"name": "Joida",          "state": "Karnataka", "lat": 15.28, "lon": 74.48, "population": 1600, "accessibility_score": 9,  "vulnerability_factor": 2.9},
    {"name": "Khanapur",       "state": "Karnataka", "lat": 15.64, "lon": 74.51, "population": 6300, "accessibility_score": 48, "vulnerability_factor": 1.3},
    {"name": "Mundgod",        "state": "Karnataka", "lat": 14.97, "lon": 75.04, "population": 4100, "accessibility_score": 35, "vulnerability_factor": 1.6},
    {"name": "Sirsi",          "state": "Karnataka", "lat": 14.62, "lon": 74.84, "population": 9500, "accessibility_score": 72, "vulnerability_factor": 0.9},
    {"name": "Banavasi",       "state": "Karnataka", "lat": 14.53, "lon": 75.02, "population": 1200, "accessibility_score": 14, "vulnerability_factor": 2.5},
    {"name": "Anshi",          "state": "Karnataka", "lat": 15.00, "lon": 74.35, "population": 750,  "accessibility_score": 5,  "vulnerability_factor": 3.0},
    {"name": "Hubli Rural",    "state": "Karnataka", "lat": 15.35, "lon": 75.10, "population": 5200, "accessibility_score": 58, "vulnerability_factor": 1.2},
    {"name": "Gadag Outskirts","state": "Karnataka", "lat": 15.43, "lon": 75.63, "population": 3700, "accessibility_score": 42, "vulnerability_factor": 1.4},
]

with app.app_context():
    if Village.query.count() == 0:
        for v in SAMPLE_VILLAGES:
            db.session.add(Village(**v))
        db.session.commit()
        print(f"Seeded {len(SAMPLE_VILLAGES)} villages.")
    else:
        print(f"Database already has {Village.query.count()} villages. Skipping seed.")
