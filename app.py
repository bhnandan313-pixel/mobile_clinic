import os
from flask import Flask, request, jsonify, render_template
from models import db, SimulationPlan, Route, Village
from core.db_loader import load_villages_to_df
from core.optimizer import optimize_mobile_clinics

app = Flask(__name__)
# Relative path to SQLite file stored in the instance folder
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///clinic_planner.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

# Global in-memory cache for the optimizer
global_villages_df = None

# Safe boot sequence: Loads data into RAM exactly once before opening the network port
with app.app_context():
    db.create_all()
    global_villages_df = load_villages_to_df(app)
    
    if not global_villages_df.empty:
        print(f"System Boot: Loaded {len(global_villages_df)} villages into memory.")
    else:
        print("System Boot Warning: No villages found in the database.")

GOOGLE_MAPS_API_KEY = os.environ.get('GOOGLE_MAPS_API_KEY', 'AIzaSyAlQc7ytwM4EkUeDcwTwssaPORdWyokqlQ')

@app.route('/')
def index():
    return render_template('index.html', google_maps_api_key=GOOGLE_MAPS_API_KEY)

@app.route('/api/optimize', methods=['POST'])
def optimize():
    if global_villages_df is None or global_villages_df.empty:
        return jsonify({"error": "System not initialized or database empty"}), 500
        
    data = request.json
    van_count = int(data.get('van_count', 3))
    stops_per_van = int(data.get('stops_per_van', 5))
    time_limit_min = int(data.get('time_limit', 60))
    speed_kmh = 25
    
    # Pass a copy() so the optimization loop never mutates the global dataset
    result = optimize_mobile_clinics(
        global_villages_df.copy(), 
        van_count=van_count, 
        stops_per_van=stops_per_van, 
        time_limit_min=time_limit_min,
        speed_kmh=speed_kmh
    )
    
    return jsonify(result)

@app.route('/api/save_plan', methods=['POST'])
def save_plan():
    data = request.json
    
    try:
        new_plan = SimulationPlan(
            van_count=data['van_count'],
            time_limit_min=data['time_limit_min'],
            coverage_percentage=data['impact']['coverage_percentage']
        )
        db.session.add(new_plan)
        db.session.flush() # Locks in the ID without committing
        
        for van in data['routes']:
            for seq, village_id in enumerate(van['stops']):
                route_stop = Route(
                    plan_id=new_plan.id,
                    van_id=van['van_id'],
                    stop_sequence=seq + 1,
                    village_id=village_id
                )
                db.session.add(route_stop)
                
        db.session.commit()
        return jsonify({"status": "success", "plan_id": new_plan.id}), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == '__main__':
    # Debug mode is strictly for local dev; disable in production WSGI environments
    app.run(debug=True, host='0.0.0.0', port=5000)