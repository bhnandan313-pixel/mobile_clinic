"""
Ingests rural_healthcare_accessibility_dataset_12000_rows.xlsx into SQLite.
Computes vulnerability_factor from demographic columns with a doctor-shortage boost.
Run once: python seed_db.py
Requires: pip install openpyxl
"""
import pandas as pd
from app import app
from models import db, Village
import os

def seed_database():
    file_path = "rural_healthcare_accessibility_dataset_12000_rows.xlsx"

    if not os.path.exists(file_path):
        print(f"Error: Could not find {file_path}")
        return

    print(f"Loading {file_path} into memory... this may take a moment.")

    # Load dataset
    df = pd.read_excel(file_path)

    # Calculate Vulnerability Factor: (Elderly + Child) / Total Population
    df['vulnerability_factor'] = (df['Elderly_Population'] + df['Child_Population']) / df['Population']

    # Apply Doctor Shortage Boost (e.g., 20% multiplier penalty if True)
    df.loc[df['Doctor_Shortage_Flag'] == 'Yes', 'vulnerability_factor'] *= 1.2

    # Standardize names and fill missing data to avoid database errors
    df.fillna(0, inplace=True)

    with app.app_context():
        # Reset tables for a clean slate
        db.drop_all()
        db.create_all()

        print("Transforming rows for database ingestion...")

        villages_to_insert = []
        for index, row in df.iterrows():
            village = Village(
                name=str(row['Village_Name']),
                state=str(row['State']),
                lat=float(row['Latitude']),
                lon=float(row['Longitude']),
                population=int(row['Population']),
                accessibility_score=float(row['Accessibility_Score']),
                vulnerability_factor=float(row['vulnerability_factor'])
            )
            villages_to_insert.append(village)

            # Commit in batches of 2000 to prevent RAM spikes
            if len(villages_to_insert) >= 2000:
                db.session.bulk_save_objects(villages_to_insert)
                db.session.commit()
                print(f"Committed {index + 1} rows...")
                villages_to_insert = []

        # Commit remaining rows
        if villages_to_insert:
            db.session.bulk_save_objects(villages_to_insert)
            db.session.commit()

        final_count = db.session.query(Village).count()
        print(f"Success! {final_count} villages inserted into clinic_planner.db.")

if __name__ == '__main__':
    # You must install openpyxl to read Excel files
    # Run: pip install openpyxl
    seed_database()
