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

from core.ml_service import MLService

# Initialize and cache ML Model in RAM at server boot
ml_service = None
try:
    ml_service = MLService.get_instance()
except Exception as e:
    print(f"ML Service Warning: Could not preload model on boot: {e}")

GOOGLE_MAPS_API_KEY = os.environ.get('GOOGLE_MAPS_API_KEY', 'AIzaSyD1djJYAr0W19FrcT5fTrorG2K4oghGUNw')
API_BASE_URL = os.environ.get('API_BASE_URL', '')

@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    return response

from flask import send_from_directory

REACT_DIST_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'frontend', 'dist')

@app.route('/')
def index():
    if os.path.exists(os.path.join(REACT_DIST_DIR, 'index.html')):
        return send_from_directory(REACT_DIST_DIR, 'index.html')
    return render_template('index.html', google_maps_api_key=GOOGLE_MAPS_API_KEY, api_base_url=API_BASE_URL)

@app.route('/assets/<path:filename>')
def serve_react_assets(filename):
    assets_dir = os.path.join(REACT_DIST_DIR, 'assets')
    if os.path.exists(os.path.join(assets_dir, filename)):
        return send_from_directory(assets_dir, filename)
    return jsonify({"error": "Asset not found"}), 404

@app.route('/api/predict-accessibility', methods=['POST'])
def predict_accessibility():
    global ml_service
    if ml_service is None or not ml_service.is_loaded():
        try:
            ml_service = MLService.get_instance()
        except Exception as e:
            return jsonify({"error": f"ML model service unavailable: {str(e)}"}), 503

    if not request.is_json:
        return jsonify({"error": "Request body must be JSON"}), 400

    data = request.get_json()
    if not isinstance(data, dict):
        return jsonify({"error": "Request payload must be a JSON object"}), 400

    required_fields = ['distance_to_hospital', 'travel_time', 'doctors', 'beds']
    parsed_values = {}

    for field in required_fields:
        if field not in data or data[field] is None:
            return jsonify({"error": f"Missing required input feature: '{field}'"}), 400
        
        val = data[field]
        if isinstance(val, bool) or not isinstance(val, (int, float)):
            try:
                val = float(val)
            except (ValueError, TypeError):
                return jsonify({"error": f"Field '{field}' must be a numeric value, received: {type(data[field]).__name__}"}), 400
        
        if val < 0:
            return jsonify({"error": f"Field '{field}' cannot be negative, received: {val}"}), 400
        
        parsed_values[field] = float(val)

    try:
        result = ml_service.predict(
            distance_to_hospital=parsed_values['distance_to_hospital'],
            travel_time=parsed_values['travel_time'],
            doctors=parsed_values['doctors'],
            beds=parsed_values['beds']
        )
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": f"Model inference error: {str(e)}"}), 500

@app.route('/api/optimize', methods=['POST'])
def optimize():
    if global_villages_df is None or global_villages_df.empty:
        return jsonify({"error": "System not initialized or database empty"}), 500
        
    data = request.json or {}
    van_count = int(data.get('van_count', 3))
    stops_per_van = int(data.get('stops_per_van', 5))
    time_limit_min = int(data.get('time_limit', 60))
    target_population = data.get('target_population')
    if target_population not in (None, '', 0, '0'):
        try:
            target_population = int(target_population)
        except (ValueError, TypeError):
            target_population = None
    else:
        target_population = None

    speed_kmh = 25
    
    # Pass a copy() so the optimization loop never mutates the global dataset
    result = optimize_mobile_clinics(
        global_villages_df.copy(), 
        van_count=van_count, 
        stops_per_van=stops_per_van, 
        time_limit_min=time_limit_min,
        speed_kmh=speed_kmh,
        target_population=target_population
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