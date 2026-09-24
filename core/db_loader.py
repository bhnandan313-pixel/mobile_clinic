import pandas as pd
from models import db, Village

def load_villages_to_df(app):
    """
    Executes a single bulk SELECT and loads it into a vectorized DataFrame.
    Must be run inside the Flask application context.
    """
    with app.app_context():
        # Compile the raw SQL statement from the ORM
        query = db.session.query(Village).statement
        
        # Pass directly to Pandas for optimized C-level parsing
        df = pd.read_sql(query, db.engine)
        
        if not df.empty:
            # Index by ID to ensure O(1) lookups during the Greedy Max-Coverage loop
            df.set_index('id', inplace=True)
            
        return df