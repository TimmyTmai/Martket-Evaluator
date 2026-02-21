from pathlib import Path
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Market Evaluator API")

# Allow frontend requests during local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Path to cleaned CSV: project_root/data/processed/vic_prices_clean.csv
DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "processed" / "vic_prices_clean.csv"


def load_prices_data() -> pd.DataFrame:
    if not DATA_PATH.exists():
        raise FileNotFoundError(f"Cleaned data file not found: {DATA_PATH}")

    df = pd.read_csv(DATA_PATH)

    # Basic safety cleanup
    df["suburb"] = df["suburb"].astype(str).str.strip()
    df["quarter"] = df["quarter"].astype(str)
    df["median_price"] = pd.to_numeric(df["median_price"], errors="coerce")
    df["quarter_start"] = pd.to_datetime(df["quarter_start"], errors="coerce")

    return df


@app.get("/")
def root():
    return {"message": "Market Evaluator API is running"}


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/suburbs")
def get_suburbs():
    try:
        df = load_prices_data()
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))

    suburbs = sorted(df["suburb"].dropna().unique().tolist())

    return {
        "count": len(suburbs),
        "suburbs": suburbs
    }


@app.get("/prices/{suburb}")
def get_prices_by_suburb(suburb: str):
    try:
        df = load_prices_data()
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))

    suburb_clean = suburb.strip().upper()
    suburb_df = df[df["suburb"].str.upper() == suburb_clean].copy()

    if suburb_df.empty:
        raise HTTPException(status_code=404, detail=f"Suburb '{suburb}' not found")

    suburb_df = suburb_df.sort_values("quarter_start")

    records = []
    for _, row in suburb_df.iterrows():
        records.append({
            "suburb": row["suburb"],
            "quarter": row["quarter"],
            "quarter_start": row["quarter_start"].strftime("%Y-%m-%d") if pd.notna(row["quarter_start"]) else None,
            "median_price": int(row["median_price"]) if pd.notna(row["median_price"]) else None,
        })

    return {
        "suburb": suburb_df["suburb"].iloc[0],
        "records": records
    }