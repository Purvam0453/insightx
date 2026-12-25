
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import pandas as pd
import numpy as np
import io
import re
import math


# ==================================================
# INSIGHTX CONFIGURATION
# ==================================================

app = FastAPI(
    title="InsightX Analytics API",
    description="AI-Powered Data Analytics Platform",
    version="3.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==================================================
# DATASET STORAGE
# ==================================================

original_df = None
current_df = None
current_filename = None

processing_status = "idle"
processing_report = None


# ==================================================
# HELPER FUNCTIONS
# ==================================================

def require_dataset():
    if current_df is None:
        raise HTTPException(
            status_code=400,
            detail="Please enter and approve a dataset first."
        )

    return current_df


def safe_number(value):
    if value is None:
        return None

    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass

    if isinstance(value, (np.integer,)):
        return int(value)

    if isinstance(value, (np.bool_,)):
        return bool(value)

    if isinstance(value, (np.floating,)):
        value = float(value)

    if isinstance(value, (int, float)):
        if not math.isfinite(float(value)):
            return None
        return value

    if isinstance(value, (pd.Timestamp, np.datetime64)):
        return str(value)

    return str(value) if not isinstance(value, (str, bool)) else value


def get_numeric_columns(df):
    return df.select_dtypes(
        include=["number"]
    ).columns.tolist()


def get_categorical_columns(df):
    return df.select_dtypes(
        include=["object", "category", "bool", "string"]
    ).columns.tolist()


def get_preview(df, limit=10):
    # Build plain dicts so that NaN/NaT become null in JSON.
    return [
        {str(column): safe_number(value) for column, value in row.items()}
        for row in df.head(limit).to_dict(orient="records")
    ]


def get_missing_values(df):
    return {
        str(column): int(count)
        for column, count in df.isnull().sum().items()
    }


def get_numeric_summary(df):
    summary = {}

    for column in get_numeric_columns(df):
        series = pd.to_numeric(
            df[column],
            errors="coerce"
        ).dropna()

        if series.empty:
            continue

        summary[str(column)] = {
            "sum": safe_number(series.sum()),
            "average": safe_number(series.mean()),
            "mean": safe_number(series.mean()),
            "median": safe_number(series.median()),
            "minimum": safe_number(series.min()),
            "maximum": safe_number(series.max()),
            "min": safe_number(series.min()),
            "max": safe_number(series.max()),
            "count": int(series.count()),
            "standard_deviation": safe_number(series.std())
        }

    return summary


# ==================================================
# DATASET ANALYSIS
# ==================================================

def analyze_dataset(df):
    missing = get_missing_values(df)
    duplicate_count = int(df.duplicated().sum())

    missing_columns = []

    for column, count in missing.items():
        if count > 0:
            percentage = (
                count / len(df) * 100
                if len(df) else 0
            )

            missing_columns.append({
                "column": column,
                "missing": count,
                "percentage": round(percentage, 2)
            })

    negative_warnings = []

    for column in get_numeric_columns(df):
        series = pd.to_numeric(
            df[column],
            errors="coerce"
        )

        negative_count = int((series < 0).sum())

        if negative_count > 0:
            negative_warnings.append({
                "column": str(column),
                "negative_values": negative_count,
                "message": (
                    "Negative values detected. "
                    "Review these values manually."
                )
            })

    total_missing = int(df.isnull().sum().sum())

    suggestions = []

    if total_missing:
        suggestions.append({
            "type": "missing_values",
            "title": "Handle Missing Values",
            "description": (
                f"{total_missing} missing values detected. "
                "Numeric values can be filled using median "
                "and categorical values using mode."
            ),
            "count": total_missing
        })

    if duplicate_count:
        suggestions.append({
            "type": "duplicates",
            "title": "Remove Duplicate Rows",
            "description": (
                f"{duplicate_count} duplicate rows detected."
            ),
            "count": duplicate_count
        })

    if negative_warnings:
        suggestions.append({
            "type": "negative_values",
            "title": "Review Negative Values",
            "description": (
                "Negative values were found. "
                "They will not be modified automatically."
            ),
            "count": sum(
                item["negative_values"]
                for item in negative_warnings
            )
        })

    quality_score = 100

    if len(df) > 0 and len(df.columns) > 0:
        total_cells = len(df) * len(df.columns)

        missing_percentage = (
            total_missing / total_cells
        ) * 100

        duplicate_percentage = (
            duplicate_count / len(df)
        ) * 100

        quality_score = max(
            0,
            round(
                100
                - missing_percentage
                - duplicate_percentage
            )
        )

    return {
        "filename": current_filename,
        "total_rows": int(len(df)),
        "total_columns": int(len(df.columns)),
        "numeric_columns": int(len(get_numeric_columns(df))),
        "categorical_columns": int(len(get_categorical_columns(df))),
        "total_missing_values": total_missing,
        "duplicate_rows": duplicate_count,
        "missing_columns": missing_columns,
        "negative_value_warnings": negative_warnings,
        "quality_score": int(quality_score),
        "suggestions": suggestions,
        "preview": get_preview(df),
        "columns": [str(column) for column in df.columns]
    }


# ==================================================
# DATA CLEANING
# ==================================================

def clean_dataset(
    df,
    remove_duplicates=True,
    fill_missing_numeric=True,
    fill_missing_categorical=True
):
    cleaned = df.copy()

    changes = {
        "duplicates_removed": 0,
        "numeric_missing_filled": {},
        "categorical_missing_filled": {}
    }

    if remove_duplicates:
        before = len(cleaned)
        cleaned = cleaned.drop_duplicates()

        changes["duplicates_removed"] = (
            before - len(cleaned)
        )

    if fill_missing_numeric:
        for column in get_numeric_columns(cleaned):
            missing_count = int(
                cleaned[column].isnull().sum()
            )

            if missing_count > 0:
                median_value = cleaned[column].median()

                if pd.notna(median_value):
                    cleaned[column] = cleaned[column].fillna(
                        median_value
                    )

                    changes["numeric_missing_filled"][
                        str(column)
                    ] = missing_count

    if fill_missing_categorical:
        for column in get_categorical_columns(cleaned):
            missing_count = int(
                cleaned[column].isnull().sum()
            )

            if missing_count > 0:
                modes = cleaned[column].mode(
                    dropna=True
                )

                if not modes.empty:
                    cleaned[column] = cleaned[column].fillna(
                        modes.iloc[0]
                    )

                    changes["categorical_missing_filled"][
                        str(column)
                    ] = missing_count

    return cleaned, changes


# ==================================================
# CHART GENERATION
# ==================================================

def generate_charts(df):
    numeric_charts = {}
    categorical_charts = {}

    for column in get_numeric_columns(df):
        series = pd.to_numeric(
            df[column],
            errors="coerce"
        ).dropna()

        if series.empty:
            continue

        numeric_charts[str(column)] = {
            "labels": [
                "Minimum",
                "Average",
                "Maximum"
            ],
            "values": [
                safe_number(series.min()),
                safe_number(series.mean()),
                safe_number(series.max())
            ]
        }

    for column in get_categorical_columns(df):
        series = df[column].dropna()

        if series.empty:
            continue

        counts = (
            series.astype(str)
            .value_counts()
            .head(10)
        )

        categorical_charts[str(column)] = {
            "labels": [
                str(value)
                for value in counts.index.tolist()
            ],
            "values": [
                int(value)
                for value in counts.values
            ]
        }

    return {
        "numeric_charts": numeric_charts,
        "categorical_charts": categorical_charts
    }


# ==================================================
# DASHBOARD
# ==================================================

def generate_dashboard(df):
    normalized_columns = {
        re.sub(
            r"[^a-z0-9]",
            "",
            str(column).lower()
        ): column
        for column in df.columns
    }

    def find_column(candidates):
        for candidate in candidates:
            if candidate in normalized_columns:
                return normalized_columns[candidate]

        return None

    sales_column = find_column([
        "totalsales",
        "totalamount",
        "totalrevenue",
        "sales",
        "revenue",
        "amount"
    ])

    profit_column = find_column([
        "totalprofit",
        "profit"
    ])

    order_column = find_column([
        "orderid"
    ])

    customer_column = find_column([
        "customerid",
        "customer"
    ])

    total_sales = None
    total_profit = None
    total_customers = None

    if sales_column is not None:
        if pd.api.types.is_numeric_dtype(df[sales_column]):
            total_sales = safe_number(
                pd.to_numeric(
                    df[sales_column],
                    errors="coerce"
                ).sum()
            )

    if profit_column is not None:
        if pd.api.types.is_numeric_dtype(df[profit_column]):
            total_profit = safe_number(
                pd.to_numeric(
                    df[profit_column],
                    errors="coerce"
                ).sum()
            )

    if customer_column is not None:
        total_customers = int(
            df[customer_column].nunique(dropna=True)
        )

    total_orders = int(len(df))

    if order_column is not None:
        total_orders = int(
            df[order_column].nunique(dropna=True)
        )

    return {
        "filename": current_filename,
        "total_rows": int(len(df)),
        "total_columns": int(len(df.columns)),
        "numeric_columns": len(get_numeric_columns(df)),
        "categorical_columns": len(get_categorical_columns(df)),
        "total_missing_values": int(
            df.isnull().sum().sum()
        ),
        "duplicate_rows": int(df.duplicated().sum()),
        "total_sales": total_sales,
        "total_revenue": total_sales,
        "total_orders": total_orders,
        "total_customers": total_customers,
        "total_profit": total_profit
    }


# ==================================================
# ROOT AND HEALTH
# ==================================================

@app.get("/")
def home():
    return {
        "message": "Welcome to InsightX Analytics API",
        "status": "Running",
        "version": "3.0.0"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "backend": "connected",
        "dataset_loaded": current_df is not None,
        "processing_status": processing_status,
        "filename": current_filename
    }


# ==================================================
# UPLOAD DATASET
# ==================================================

@app.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    global original_df
    global current_df
    global current_filename
    global processing_status
    global processing_report

    filename = file.filename or ""

    if "." not in filename:
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid CSV or Excel file."
        )

    extension = filename.lower().rsplit(".", 1)[-1]

    if extension not in ["csv", "xlsx", "xls"]:
        raise HTTPException(
            status_code=400,
            detail="Only CSV, XLSX and XLS files are supported."
        )

    contents = await file.read()

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    try:
        if extension == "csv":
            try:
                new_df = pd.read_csv(
                    io.BytesIO(contents),
                    encoding="utf-8"
                )
            except UnicodeDecodeError:
                new_df = pd.read_csv(
                    io.BytesIO(contents),
                    encoding="latin-1"
                )

        elif extension == "xlsx":
            new_df = pd.read_excel(
                io.BytesIO(contents),
                engine="openpyxl"
            )

        else:
            new_df = pd.read_excel(
                io.BytesIO(contents),
                engine="xlrd"
            )

        if new_df.empty or len(new_df.columns) == 0:
            raise HTTPException(
                status_code=400,
                detail="The uploaded dataset has no usable data."
            )

        if new_df.columns.duplicated().any():
            new_df.columns = [
                f"{column}_{index}"
                if column in new_df.columns[:index].tolist()
                else column
                for index, column in enumerate(new_df.columns)
            ]

        # Replace old dataset completely.
        original_df = new_df.copy()
        current_df = None
        current_filename = filename

        processing_status = "pending_review"

        processing_report = analyze_dataset(
            original_df
        )

        return {
            "success": True,
            "message": "Dataset uploaded successfully.",
            "filename": current_filename,
            "status": processing_status,
            "rows": int(len(original_df)),
            "columns_count": int(len(original_df.columns)),
            "report": processing_report
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Unable to process dataset: {str(error)}"
        )


# ==================================================
# PROCESSING STATUS
# ==================================================

@app.get("/process/status")
def process_status():
    return {
        "status": processing_status,
        "filename": current_filename,
        "dataset_uploaded": original_df is not None,
        "dashboard_ready": current_df is not None
    }


# ==================================================
# PROCESSING REPORT
# ==================================================

@app.get("/process/report")
def process_report():
    if original_df is None or processing_report is None:
        raise HTTPException(
            status_code=400,
            detail="Please upload a dataset first."
        )

    return processing_report


# ==================================================
# APPROVE CLEANING
# ==================================================

class CleaningApproval(BaseModel):
    remove_duplicates: bool = True
    fill_missing_numeric: bool = True
    fill_missing_categorical: bool = True


@app.post("/process/approve")
def approve_cleaning(request: CleaningApproval):
    global current_df
    global processing_status

    if original_df is None:
        raise HTTPException(
            status_code=400,
            detail="Please upload a dataset first."
        )

    if processing_status != "pending_review":
        raise HTTPException(
            status_code=400,
            detail="There is no pending dataset to approve."
        )

    cleaned, changes = clean_dataset(
        original_df,
        remove_duplicates=request.remove_duplicates,
        fill_missing_numeric=request.fill_missing_numeric,
        fill_missing_categorical=request.fill_missing_categorical
    )

    current_df = cleaned
    processing_status = "completed"

    return {
        "success": True,
        "message": "Data cleaning approved successfully.",
        "status": processing_status,
        "filename": current_filename,
        "changes": changes,
        "before": {
            "rows": int(len(original_df)),
            "missing_values": int(
                original_df.isnull().sum().sum()
            ),
            "duplicates": int(
                original_df.duplicated().sum()
            )
        },
        "after": {
            "rows": int(len(current_df)),
            "missing_values": int(
                current_df.isnull().sum().sum()
            ),
            "duplicates": int(
                current_df.duplicated().sum()
            )
        },
        "dashboard_ready": True
    }


# ==================================================
# REJECT CLEANING
# ==================================================

@app.post("/process/reject")
def reject_cleaning():
    global current_df
    global processing_status

    if original_df is None:
        raise HTTPException(
            status_code=400,
            detail="Please upload a dataset first."
        )

    if processing_status != "pending_review":
        raise HTTPException(
            status_code=400,
            detail="There is no pending dataset to reject."
        )

    current_df = original_df.copy()
    processing_status = "completed"

    return {
        "success": True,
        "message": "Original dataset selected successfully.",
        "status": processing_status,
        "dashboard_ready": True
    }


# ==================================================
# CURRENT DATASET
# ==================================================

@app.get("/dataset")
def dataset_info():
    df = require_dataset()

    return {
        "filename": current_filename,
        "rows": int(len(df)),
        "columns_count": int(len(df.columns)),
        "columns": [str(column) for column in df.columns],
        "preview": get_preview(df),
        "missing_values": get_missing_values(df),
        "duplicate_rows": int(df.duplicated().sum())
    }


# ==================================================
# DASHBOARD
# ==================================================

@app.get("/dashboard")
def dashboard():
    return generate_dashboard(
        require_dataset()
    )


# ==================================================
# ANALYTICS
# ==================================================

@app.get("/analytics")
def analytics():
    df = require_dataset()

    return {
        "filename": current_filename,
        "total_rows": int(len(df)),
        "total_columns": int(len(df.columns)),
        "total_missing_values": int(
            df.isnull().sum().sum()
        ),
        "duplicate_rows": int(df.duplicated().sum()),
        "numeric_summary": get_numeric_summary(df),
        "missing_values": get_missing_values(df),
        "numeric_columns": [
            str(column)
            for column in get_numeric_columns(df)
        ],
        "categorical_columns": [
            str(column)
            for column in get_categorical_columns(df)
        ]
    }


# ==================================================
# CHARTS
# ==================================================

@app.get("/charts")
def charts():
    df = require_dataset()

    return {
        "filename": current_filename,
        **generate_charts(df)
    }


# ==================================================
# CLEAR DATASET
# ==================================================

@app.delete("/clear-dataset")
def clear_dataset():
    global original_df
    global current_df
    global current_filename
    global processing_status
    global processing_report

    previous_filename = current_filename

    original_df = None
    current_df = None
    current_filename = None
    processing_status = "idle"
    processing_report = None

    return {
        "success": True,
        "message": "Dataset cleared successfully.",
        "cleared": True,
        "previous_filename": previous_filename
    }


# ==================================================
# AI ASSISTANT
# ==================================================

class ChatRequest(BaseModel):
    question: str


@app.post("/chat")
def chat(request: ChatRequest):
    df = require_dataset()

    original_question = request.question.strip()
    question = original_question.lower()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Please enter a question."
        )

    numeric_columns = get_numeric_columns(df)
    columns = df.columns.tolist()

    def normalize(text):
        return re.sub(r"[_\W]+", " ", str(text).lower()).strip()

    words = f" {normalize(question)} "

    def has(*keywords):
        return any(f" {keyword} " in words for keyword in keywords)

    def find_matched_column():
        # Longest name first, so "Total Sales" wins over "Sales".
        for column in sorted(numeric_columns, key=lambda c: -len(str(c))):
            name = normalize(column)
            if name and f" {name} " in words:
                return column

        return None

    matched_column = find_matched_column()

    if has("missing", "null", "nulls"):
        total = int(df.isnull().sum().sum())

        if total == 0:
            answer = (
                "Great! Your dataset has no missing values."
            )
        else:
            details = [
                f"{name}: {count}"
                for name, count in get_missing_values(df).items()
                if count > 0
            ]

            answer = (
                f"Your dataset has {total} missing values. "
                + "; ".join(details)
            )

    elif has("duplicate", "duplicates"):
        answer = (
            f"Your dataset contains "
            f"{int(df.duplicated().sum())} duplicate rows."
        )

    elif has("unique"):
        details = [
            f"{column}: {df[column].nunique(dropna=True)}"
            for column in columns
        ]

        answer = "Unique values: " + "; ".join(details)

    elif has("preview", "sample"):
        answer = str(get_preview(df, 5))

    elif has("describe", "summary", "overview"):
        answer = (
            f"Your dataset {current_filename} contains "
            f"{len(df):,} rows and {len(columns)} columns. "
            f"It has {len(numeric_columns)} numeric columns "
            f"and {len(get_categorical_columns(df))} "
            "categorical columns."
        )

    elif has("average", "mean", "avg"):
        if matched_column is not None:
            value = pd.to_numeric(
                df[matched_column],
                errors="coerce"
            ).mean()

            answer = (
                f"The average of {matched_column} is "
                f"{safe_number(value)}."
            )

        elif numeric_columns:
            details = [
                f"{column}: {df[column].mean():,.2f}"
                for column in numeric_columns
                if pd.notna(df[column].mean())
            ]

            answer = "Average values: " + "; ".join(details)

        else:
            answer = "No numeric columns are available."

    elif has("maximum", "max", "highest", "largest"):
        if matched_column is not None:
            answer = (
                f"The maximum value of {matched_column} is "
                f"{safe_number(df[matched_column].max())}."
            )
        else:
            details = [
                f"{column}: {safe_number(df[column].max())}"
                for column in numeric_columns
            ]

            answer = (
                "Maximum values: " + "; ".join(details)
                if details else "No numeric columns are available."
            )

    elif has("minimum", "min", "lowest", "smallest"):
        if matched_column is not None:
            answer = (
                f"The minimum value of {matched_column} is "
                f"{safe_number(df[matched_column].min())}."
            )
        else:
            details = [
                f"{column}: {safe_number(df[column].min())}"
                for column in numeric_columns
            ]

            answer = (
                "Minimum values: " + "; ".join(details)
                if details else "No numeric columns are available."
            )

    elif has("row", "rows", "record", "records"):
        answer = (
            f"Your dataset contains {len(df):,} rows."
        )

    elif has("column", "columns", "field", "fields") and not has("sum", "totals"):
        answer = (
            f"Your dataset contains {len(columns)} columns: "
            + ", ".join(map(str, columns))
        )

    elif has("sum", "total", "totals"):
        if matched_column is not None:
            value = pd.to_numeric(
                df[matched_column],
                errors="coerce"
            ).sum()

            answer = (
                f"The total of {matched_column} is "
                f"{safe_number(value)}."
            )

        elif numeric_columns:
            details = [
                f"{column}: {df[column].sum():,.2f}"
                for column in numeric_columns
            ]

            answer = "Column totals: " + "; ".join(details)

        else:
            answer = "No numeric columns are available."

    elif has("dataset"):
        answer = (
            f"Your dataset {current_filename} contains "
            f"{len(df):,} rows and {len(columns)} columns. "
            f"It has {len(numeric_columns)} numeric columns "
            f"and {len(get_categorical_columns(df))} "
            "categorical columns."
        )

    else:
        answer = (
            "I can analyze your uploaded dataset. "
            "You can ask me about rows, columns, missing values, "
            "duplicates, averages, totals, maximum, minimum, "
            "unique values and dataset summary."
        )

    return {
        "success": True,
        "question": original_question,
        "answer": answer
    }


# ==================================================
# RUN SERVER
# ==================================================

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="127.0.0.1",
        port=8000,
        reload=True
    )
