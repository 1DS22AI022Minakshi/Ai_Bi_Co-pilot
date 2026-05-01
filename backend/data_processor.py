import pandas as pd
import numpy as np
from typing import List, Dict, Any, Optional
from datetime import datetime
import io
import logging

logger = logging.getLogger(__name__)


class DataProcessor:
    """Service for processing and analyzing datasets."""

    @staticmethod
    def detect_column_type(values: List[Any]) -> str:
        """Detect the type of a column."""
        non_null = [v for v in values if v is not None and v != "" and pd.notna(v)]
        if not non_null:
            return "text"

        numeric_count = sum(1 for v in non_null if isinstance(v, (int, float)) or (isinstance(v, str) and v.replace(".", "").replace("-", "").isdigit()))
        if numeric_count / len(non_null) > 0.8:
            return "numeric"

        date_patterns = [
            r"^\d{4}-\d{2}-\d{2}",
            r"^\d{2}/\d{2}/\d{4}",
            r"^\d{4}/\d{2}/\d{2}",
            r"^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)",
        ]
        import re
        date_count = sum(1 for v in non_null if any(re.match(p, str(v)) for p in date_patterns))
        if date_count / len(non_null) > 0.6:
            return "datetime"

        unique_ratio = len(set(str(v) for v in non_null)) / len(non_null)
        if unique_ratio < 0.3:
            return "categorical"

        return "text"

    @staticmethod
    def profile_dataframe(df: pd.DataFrame) -> Dict[str, Any]:
        """Generate a comprehensive profile of a dataframe."""
        if df.empty:
            return {
                "row_count": 0,
                "column_count": 0,
                "columns": [],
                "numeric_columns": [],
                "categorical_columns": [],
                "datetime_columns": [],
            }

        columns_profile = []
        numeric_columns = []
        categorical_columns = []
        datetime_columns = []

        for col in df.columns:
            col_type = DataProcessor.detect_column_type(df[col].tolist())
            null_count = df[col].isna().sum()
            unique_count = df[col].nunique()

            profile = {
                "name": col,
                "type": col_type,
                "null_count": int(null_count),
                "unique_count": int(unique_count),
            }

            if col_type == "numeric":
                numeric_vals = pd.to_numeric(df[col], errors="coerce").dropna()
                if len(numeric_vals) > 0:
                    profile["min_val"] = float(numeric_vals.min())
                    profile["max_val"] = float(numeric_vals.max())
                    profile["mean_val"] = float(numeric_vals.mean())
                numeric_columns.append(col)
            elif col_type == "categorical":
                top_vals = df[col].value_counts().head(5)
                profile["top_values"] = [{"value": str(k), "count": int(v)} for k, v in top_vals.items()]
                categorical_columns.append(col)
            elif col_type == "datetime":
                datetime_columns.append(col)

            columns_profile.append(profile)

        return {
            "row_count": len(df),
            "column_count": len(df.columns),
            "columns": columns_profile,
            "numeric_columns": numeric_columns,
            "categorical_columns": categorical_columns,
            "datetime_columns": datetime_columns,
        }

    @staticmethod
    def parse_csv(file_content: bytes, encoding: str = "utf-8") -> pd.DataFrame:
        """Parse CSV file content."""
        try:
            return pd.read_csv(io.BytesIO(file_content), encoding=encoding)
        except UnicodeDecodeError:
            return pd.read_csv(io.BytesIO(file_content), encoding="latin-1")

    @staticmethod
    def aggregate_by(
        df: pd.DataFrame,
        group_col: str,
        value_col: str,
        agg: str = "sum"
    ) -> List[Dict[str, Any]]:
        """Aggregate dataframe by group column."""
        if group_col not in df.columns or value_col not in df.columns:
            return []

        df_numeric = df.copy()
        df_numeric[value_col] = pd.to_numeric(df_numeric[value_col], errors="coerce")

        if agg == "sum":
            result = df_numeric.groupby(group_col)[value_col].sum()
        elif agg == "avg":
            result = df_numeric.groupby(group_col)[value_col].mean()
        else:
            result = df_numeric.groupby(group_col).size()

        return [
            {group_col: str(k), value_col: float(v) if pd.notna(v) else 0}
            for k, v in result.items()
        ]

    @staticmethod
    def compute_time_series(
        df: pd.DataFrame,
        date_col: str,
        value_col: str
    ) -> List[Dict[str, Any]]:
        """Compute time series aggregation."""
        if date_col not in df.columns or value_col not in df.columns:
            return []

        df_copy = df.copy()
        df_copy[date_col] = pd.to_datetime(df_copy[date_col], errors="coerce")
        df_copy[value_col] = pd.to_numeric(df_copy[value_col], errors="coerce")

        df_copy = df_copy.dropna(subset=[date_col, value_col])
        df_copy["year_month"] = df_copy[date_col].dt.to_period("M")

        result = df_copy.groupby("year_month")[value_col].sum()

        return [
            {date_col: str(k), value_col: float(v)}
            for k, v in result.items()
        ]

    @staticmethod
    def get_top_n(
        df: pd.DataFrame,
        group_col: str,
        value_col: str,
        n: int = 10,
        agg: str = "sum"
    ) -> List[Dict[str, Any]]:
        """Get top N groups by value."""
        agg_data = DataProcessor.aggregate_by(df, group_col, value_col, agg)
        return sorted(agg_data, key=lambda x: x.get(value_col, 0), reverse=True)[:n]

    @staticmethod
    def get_sample_data(df: pd.DataFrame, rows: int = 100) -> List[Dict[str, Any]]:
        """Get sample rows from dataframe."""
        sample = df.head(rows)
        return sample.to_dict(orient="records")


data_processor = DataProcessor()
