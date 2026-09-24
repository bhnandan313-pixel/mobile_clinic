import os
import joblib
import pandas as pd
from typing import Dict, Any, Tuple

class MLService:
    """
    ML Service for Healthcare Accessibility Prediction.
    Loads the trained RandomForestRegressor once at startup.
    """
    _instance = None
    _model = None
    _model_path = os.environ.get(
        'HEALTHCARE_MODEL_PATH', 
        os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'backend', 'model', 'healthcare_accessibility_model.pkl')
    )

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self):
        self.load_model()

    def load_model(self):
        if not os.path.exists(self._model_path):
            raise FileNotFoundError(f"Trained model file not found at: {self._model_path}")
        print(f"ML Service: Loading trained model from {self._model_path}...")
        self._model = joblib.load(self._model_path)
        print("ML Service: Model successfully loaded into memory.")

    def is_loaded(self) -> bool:
        return self._model is not None

    @staticmethod
    def classify_score(score: float) -> str:
        """
        Classification logic:
        score < 40: "Critical"
        score < 60: "High Risk"
        score < 75: "Moderate"
        else: "Good"
        """
        if score < 40:
            return "Critical"
        elif score < 60:
            return "High Risk"
        elif score < 75:
            return "Moderate"
        else:
            return "Good"

    def predict(self, distance_to_hospital: float, travel_time: float, doctors: float, beds: float) -> Dict[str, Any]:
        if self._model is None:
            raise RuntimeError("Model is not loaded.")

        input_data = pd.DataFrame([{
            "Distance_to_Hospital_km": float(distance_to_hospital),
            "Average_Travel_Time_min": float(travel_time),
            "Doctors_Count": float(doctors),
            "Beds_Available": float(beds)
        }])

        raw_score = float(self._model.predict(input_data)[0])
        bounded_score = max(0.0, min(100.0, raw_score))
        category = self.classify_score(bounded_score)

        return {
            "accessibility_score": round(bounded_score, 2),
            "category": category
        }
