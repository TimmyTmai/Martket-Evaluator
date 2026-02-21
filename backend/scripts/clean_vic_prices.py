from pathlib import Path
import pandas as pd

# Paths
project_root = Path(__file__).resolve().parents[2]
file_path = project_root / "data" / "raw" / "vic_median_house_by_suburb_timeseries.xls"
output_path = project_root / "data" / "processed" / "vic_prices_clean.csv"

print("Reading raw Excel...")
df_raw = pd.read_excel(file_path, sheet_name=0, header=None, engine="xlrd")

# -----------------------------
# 1) Slice out the real data
# -----------------------------
# Row 4 onward = actual suburb rows
# Keep only price columns for MVP:
# 0 = Locality
# 1 = Apr-Jun 2024 median price
# 3 = Jul-Sep 2024 median price
# 5 = Oct-Dec 2024 median price
# 7 = Jan-Mar 2025 median price
# 9 = Apr-Jun 2025 median price
df = df_raw.iloc[4:, [0, 1, 3, 5, 7, 9]].copy()

# -----------------------------
# 2) Rename columns
# -----------------------------
df.columns = [
    "suburb",
    "2024_Q2",  # Apr-Jun 2024
    "2024_Q3",  # Jul-Sep 2024
    "2024_Q4",  # Oct-Dec 2024
    "2025_Q1",  # Jan-Mar 2025
    "2025_Q2",  # Apr-Jun 2025
]

# -----------------------------
# 3) Clean suburb names
# -----------------------------
df["suburb"] = df["suburb"].astype(str).str.strip()

# Remove empty rows / non-suburb rows if any
df = df[df["suburb"].notna()]
df = df[df["suburb"] != ""]
df = df[df["suburb"].str.lower() != "nan"]

# -----------------------------
# 4) Clean price columns (convert to numeric)
# -----------------------------
price_cols = ["2024_Q2", "2024_Q3", "2024_Q4", "2025_Q1", "2025_Q2"]

for col in price_cols:
    # Remove commas/spaces if present, then convert
    df[col] = (
        df[col]
        .astype(str)
        .str.replace(",", "", regex=False)
        .str.strip()
        .replace({"": None, "nan": None})
    )
    df[col] = pd.to_numeric(df[col], errors="coerce")

# -----------------------------
# 5) Reshape wide -> long
# -----------------------------
df_long = df.melt(
    id_vars="suburb",
    value_vars=price_cols,
    var_name="quarter",
    value_name="median_price"
)

# Remove rows where median price is missing
df_long = df_long.dropna(subset=["median_price"]).copy()

# Optional: make median_price integer for cleaner output
df_long["median_price"] = df_long["median_price"].astype(int)

# -----------------------------
# 6) Add a sortable date column (quarter start date)
# -----------------------------
quarter_to_date = {
    "2024_Q2": "2024-04-01",
    "2024_Q3": "2024-07-01",
    "2024_Q4": "2024-10-01",
    "2025_Q1": "2025-01-01",
    "2025_Q2": "2025-04-01",
}
df_long["quarter_start"] = pd.to_datetime(df_long["quarter"].map(quarter_to_date))

# Sort nicely
df_long = df_long.sort_values(["suburb", "quarter_start"]).reset_index(drop=True)

# -----------------------------
# 7) Save cleaned file
# -----------------------------
output_path.parent.mkdir(parents=True, exist_ok=True)
df_long.to_csv(output_path, index=False)

print("\n✅ Cleaned file saved to:")
print(output_path)

print("\n--- Cleaned data preview ---")
print(df_long.head(15))

print("\n--- Shape ---")
print(df_long.shape)

print("\n--- Columns ---")
print(df_long.columns.tolist())

print("\n--- Sample suburbs ---")
print(df_long["suburb"].drop_duplicates().head(10).tolist())