# Mobile Clinic Planner

Flask web app that plans and optimizes mobile clinic visits for rural villages. It loads a village dataset (`rural_healthcare_accessibility_dataset_12000_rows.xlsx`) into SQLite and uses an optimizer (`core/optimizer.py`) to build clinic routes and simulation plans.

## âœ¨ Features

- Village dataset loader (`core/db_loader.py`) with in-memory cache
- Route optimizer for mobile clinic visits (`core/optimizer.py`)
- Simulation plans, routes, and villages stored in SQLite (`instance/clinic_planner.db`)
- Web UI served from Flask templates/static

## ðŸ› ï¸ Tech Stack

- Python + Flask + Flask-SQLAlchemy
- SQLite (local) Â· pandas (dataset handling)
- Deploys to Render (`render.yaml`, `Procfile`, `Dockerfile` included)

## ðŸš€ Setup Guide

### Prerequisites

- Python 3.10+

### Run locally

```powershell
git clone https://github.com/bhnandan313-pixel/mobile_clinic.git
cd mobile_clinic
python -m venv venv
venv\Scripts\activate        # Windows; on macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python seed_db.py            # create tables & seed initial data (first run)
python app.py
```

Then open http://127.0.0.1:5000 in your browser.

### Deploy (Render)

The repo includes `render.yaml` and a `Procfile` â€” create a Render web service from this repo and it will install `requirements.txt` and start `app.py`.

## ðŸ“ Project Structure

```
app.py                        # Flask entry point (loads villages on boot)
models.py                     # SimulationPlan, Route, Village models
core/
â”œâ”€â”€ db_loader.py              # Loads the village dataset
â””â”€â”€ optimizer.py              # Mobile clinic route optimizer
seed_db.py                    # Database seeding
rural_healthcare_accessibility_dataset_12000_rows.xlsx
templates/ static/            # Web UI
```

---

*Made by [Nandan B H](https://github.com/bhnandan313-pixel)*
