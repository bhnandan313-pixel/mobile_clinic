from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class Village(db.Model):
    __tablename__ = 'villages'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100))
    state = db.Column(db.String(50))
    lat = db.Column(db.Float, nullable=False)
    lon = db.Column(db.Float, nullable=False)
    population = db.Column(db.Integer, nullable=False)
    accessibility_score = db.Column(db.Float, nullable=False) # 0-100 scale
    vulnerability_factor = db.Column(db.Float, nullable=False) # Demographic multiplier

class SimulationPlan(db.Model):
    __tablename__ = 'simulation_plans'
    id = db.Column(db.Integer, primary_key=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    van_count = db.Column(db.Integer, nullable=False)
    time_limit_min = db.Column(db.Integer, nullable=False)
    coverage_percentage = db.Column(db.Float, nullable=False)
    routes = db.relationship('Route', backref='plan', lazy=True)

class Route(db.Model):
    __tablename__ = 'routes'
    id = db.Column(db.Integer, primary_key=True)
    plan_id = db.Column(db.Integer, db.ForeignKey('simulation_plans.id'), nullable=False)
    van_id = db.Column(db.Integer, nullable=False)
    stop_sequence = db.Column(db.Integer, nullable=False)
    village_id = db.Column(db.Integer, db.ForeignKey('villages.id'), nullable=False)