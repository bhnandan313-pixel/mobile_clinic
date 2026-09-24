import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from scipy.spatial.distance import cdist

def calculate_priority_score(df):
    """
    Log-scales population to prioritize isolated vulnerability over sheer urban density.
    Formula: log1p(pop) * (1 - accessibility/100) * vulnerability_factor
    """
    log_pop = np.log1p(df['population'].astype(float))
    isolation = 1 - (df['accessibility_score'].astype(float) / 100)
    return log_pop * isolation * df['vulnerability_factor'].astype(float)

def optimize_mobile_clinics(df, van_count, stops_per_van, time_limit_min, speed_kmh):
    """
    K-Means geographic partition -> Greedy Max-Coverage per region -> Nearest Neighbor TSP.
    Runs entirely in RAM on the passed DataFrame copy. No SQL is executed.
    All coordinate arrays are explicitly cast to float64 before cdist to prevent
    the 'Unsupported dtype object' ValueError from mixed-type DataFrames.
    """
    # 1. Initialize and score
    df['priority'] = calculate_priority_score(df)
    coords = df[['lat', 'lon']].values.astype(np.float64)

    terrain_penalty = 1.4
    reach_km = (time_limit_min / 60) * speed_kmh / terrain_penalty

    # 2. Partition Geography (KMeans)
    # Clamp van_count to never exceed the number of available villages
    effective_van_count = min(van_count, len(df))
    kmeans = KMeans(n_clusters=effective_van_count, random_state=42, n_init=10)
    df['van_region'] = kmeans.fit_predict(coords)

    covered_indices = set()
    all_van_routes = []

    # 3. Greedy Max-Coverage per Region
    for van_id in range(effective_van_count):
        region_mask = df['van_region'] == van_id
        region_df = df[region_mask]

        if region_df.empty:
            continue

        # Explicit float64 cast prevents cdist ValueError on mixed-type columns
        region_coords = region_df[['lat', 'lon']].values.astype(np.float64)
        dist_matrix = cdist(region_coords, region_coords, metric='cityblock') * 111.32

        van_stops = []

        for _ in range(stops_per_van):
            best_stop_idx = -1
            max_new_priority = -1
            best_covered_set = set()

            for i in range(len(region_df)):
                in_reach = np.where(dist_matrix[i] <= reach_km)[0]
                global_in_reach = region_df.iloc[in_reach].index.tolist()
                new_uncovered = [idx for idx in global_in_reach if idx not in covered_indices]

                if not new_uncovered:
                    continue

                new_priority = df.loc[new_uncovered, 'priority'].sum()

                if new_priority > max_new_priority:
                    max_new_priority = new_priority
                    best_stop_idx = region_df.index[i]
                    best_covered_set = set(new_uncovered)

            if best_stop_idx != -1:
                van_stops.append(best_stop_idx)
                covered_indices.update(best_covered_set)

        # 4. Route the Stops (Nearest Neighbor TSP Approximation)
        if van_stops:
            ordered_stops = [van_stops.pop(0)]
            while van_stops:
                current = ordered_stops[-1]
                # Explicit float64 cast on every cdist call to prevent dtype object crash
                current_coord = df.loc[current, ['lat', 'lon']].values.astype(np.float64).reshape(1, 2)
                remaining_coords = df.loc[van_stops, ['lat', 'lon']].values.astype(np.float64)

                dists = cdist(current_coord, remaining_coords, metric='cityblock')
                nearest_idx = np.argmin(dists)

                ordered_stops.append(van_stops.pop(nearest_idx))

            # Package full object for the frontend map renderer
            # Payload per stop: {"id": int, "lat": float, "lon": float, "name": str}
            all_van_routes.append({
                "van_id": int(van_id) + 1,
                "stops": [
                    {
                        "id": int(stop_id),
                        "lat": float(df.loc[stop_id, 'lat']),
                        "lon": float(df.loc[stop_id, 'lon']),
                        "name": str(df.loc[stop_id, 'name'])
                    } for stop_id in ordered_stops
                ]
            })

    # 5. Compile Impact Metrics
    initial_pop = int(df['population'].sum())
    covered_pop = int(df.loc[list(covered_indices), 'population'].sum()) if covered_indices else 0
    coverage_percentage = round((covered_pop / initial_pop) * 100, 2) if initial_pop else 0

    return {
        "routes": all_van_routes,
        "impact": {
            "total_population": initial_pop,
            "newly_covered_population": covered_pop,
            "coverage_percentage": coverage_percentage
        },
        "covered_village_ids": [int(idx) for idx in covered_indices]
    }