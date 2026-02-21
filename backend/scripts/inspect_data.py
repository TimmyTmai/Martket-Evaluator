from pathlib import Path
import pandas as pd

# Path to your uploaded Excel file (project root -> data/raw/)
# If you placed it somewhere else, update the filename/path below.
file_path = Path(__file__).resolve().parents[2] / "data" / "raw" / "vic_median_house_by_suburb_timeseries.xls"

print("=== Inspect Excel file ===")
print("File path:", file_path)
print("Exists?:", file_path.exists())

if not file_path.exists():
    raise FileNotFoundError(
        f"File not found at {file_path}\n"
        "Make sure the file is inside data/raw/ with the exact same name."
    )

# 1) Show available sheet names
xls = pd.ExcelFile(file_path, engine="xlrd")
print("\n--- Sheet names ---")
print(xls.sheet_names)

# 2) Load first sheet (inspection only)
df = pd.read_excel(file_path, sheet_name=0, engine="xlrd")

# 3) Print quick checks
print("\n--- First 10 rows ---")
print(df.head(10))

print("\n--- Columns ---")
print(df.columns.tolist())

print("\n--- Shape (rows, cols) ---")
print(df.shape)

print("\n--- Data types ---")
print(df.dtypes)

print("\n--- Missing values per column ---")
print(df.isna().sum())