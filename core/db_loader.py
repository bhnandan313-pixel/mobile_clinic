import os
import pandas as pd
from models import db, Village

def auto_seed_if_empty():
    """Auto-seeds database if Village table is empty and dataset exists."""
    count = db.session.query(Village).count()
    if count > 0:
        return

    file_path = "rural_healthcare_accessibility_dataset_12000_rows.xlsx"
    if not os.path.exists(file_path):
        return

    print("Cloud Auto-Boot: Seeding 12,000 villages into SQLite database...")
    df = pd.read_excel(file_path)
    df['vulnerability_factor'] = (df['Elderly_Population'] + df['Child_Population']) / df['Population']
    df.loc[df['Doctor_Shortage_Flag'] == 'Yes', 'vulnerability_factor'] *= 1.2
    df.fillna(0, inplace=True)

    villages_to_insert = []
    for _, row in df.iterrows():
        v = Village(
            name=str(row['Village_Name']),
            state=str(row['State']),
            lat=float(row['Latitude']),
            lon=float(row['Longitude']),
            population=int(row['Population']),
            accessibility_score=float(row['Accessibility_Score']),
            vulnerability_factor=float(row['vulnerability_factor'])
        )
        villages_to_insert.append(v)
        if len(villages_to_insert) >= 2000:
            db.session.bulk_save_objects(villages_to_insert)
            db.session.commit()
            villages_to_insert = []

    if villages_to_insert:
        db.session.bulk_save_objects(villages_to_insert)
        db.session.commit()
    
    print(f"Cloud Auto-Boot Success: Inserted {db.session.query(Village).count()} villages.")

def load_villages_to_df(app):
    """
    Executes a single bulk SELECT and loads it into a vectorized DataFrame.
    Must be run inside the Flask application context.
    """
    with app.app_context():
        auto_seed_if_empty()
        query = db.session.query(Village).statement
        df = pd.read_sql(query, db.engine)
        
        if not df.empty:
            df.set_index('id', inplace=True)
            
        return df