import uuid
from typing import Dict, List, Any
from data_processor import data_processor
import pandas as pd


class DashboardGenerator:
    """Service for generating AI-powered dashboards."""

    @staticmethod
    def generate_kpis(df: pd.DataFrame, profile: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Generate KPI cards from dataset."""
        kpis = []
        numeric_cols = profile.get("numeric_columns", [])
        categorical_cols = profile.get("categorical_columns", [])
        datetime_cols = profile.get("datetime_columns", [])

        revenue_col = next((c for c in numeric_cols if any(x in c.lower() for x in ["revenue", "sales", "amount", "total", "income"])), numeric_cols[0] if numeric_cols else None)
        order_col = next((c for c in numeric_cols if any(x in c.lower() for x in ["order", "count", "quantity", "units"])), None)
        profit_col = next((c for c in numeric_cols if any(x in c.lower() for x in ["profit", "margin", "net"])), None)

        kpis.append({
            "id": str(uuid.uuid4()),
            "title": "Total Records",
            "value": f"{len(df):,}",
            "description": "Total data points",
            "color": "blue",
        })

        if revenue_col:
            total = df[revenue_col].sum()
            first_half = df.iloc[:len(df)//2][revenue_col].sum()
            second_half = df.iloc[len(df)//2:][revenue_col].sum()
            trend = ((second_half - first_half) / first_half * 100) if first_half > 0 else 0

            kpis.append({
                "id": str(uuid.uuid4()),
                "title": f"Total {revenue_col.replace('_', ' ').title()}",
                "value": DashboardGenerator.format_currency(total),
                "description": f"Sum of {revenue_col}",
                "trend": round(trend, 1),
                "trend_label": "growth rate",
                "color": "green",
            })

            kpis.append({
                "id": str(uuid.uuid4()),
                "title": f"Avg {revenue_col.replace('_', ' ').title()}",
                "value": DashboardGenerator.format_currency(total / len(df)),
                "description": "Average per record",
                "color": "teal",
            })

        if order_col and order_col != revenue_col:
            total = df[order_col].sum()
            kpis.append({
                "id": str(uuid.uuid4()),
                "title": f"Total {order_col.replace('_', ' ').title()}",
                "value": f"{int(total):,}",
                "description": f"Sum of {order_col}",
                "color": "orange",
            })

        if categorical_cols:
            unique_vals = df[categorical_cols[0]].nunique()
            kpis.append({
                "id": str(uuid.uuid4()),
                "title": f"{categorical_cols[0].replace('_', ' ').title()} Count",
                "value": unique_vals,
                "description": f"Unique values",
                "color": "blue",
            })

        return kpis[:6]

    @staticmethod
    def generate_charts(df: pd.DataFrame, profile: Dict[str, Any]) -> tuple[List[Dict[str, Any]], Dict[str, List[Dict[str, Any]]]]:
        """Generate chart configurations from dataset."""
        charts = []
        chart_data = {}

        numeric_cols = profile.get("numeric_columns", [])
        categorical_cols = profile.get("categorical_columns", [])
        datetime_cols = profile.get("datetime_columns", [])

        revenue_col = next((c for c in numeric_cols if any(x in c.lower() for x in ["revenue", "sales", "amount", "total", "income"])), numeric_cols[0] if numeric_cols else None)
        order_col = next((c for c in numeric_cols if any(x in c.lower() for x in ["order", "count", "quantity", "units"])), None)
        cat_col = categorical_cols[0] if categorical_cols else None
        cat2_col = categorical_cols[1] if len(categorical_cols) > 1 else None
        date_col = datetime_cols[0] if datetime_cols else None

        if date_col and revenue_col:
            chart_id = str(uuid.uuid4())
            ts = data_processor.compute_time_series(df, date_col, revenue_col)
            charts.append({
                "id": chart_id,
                "type": "area",
                "title": f"{revenue_col.replace('_', ' ').title()} Trend Over Time",
                "x": date_col,
                "y": revenue_col,
                "insight": f"{revenue_col} shows temporal patterns revealing growth or seasonality",
                "business_use": "Track revenue performance to identify growth periods",
            })
            chart_data[chart_id] = ts

        if cat_col and revenue_col:
            chart_id = str(uuid.uuid4())
            agg = data_processor.get_top_n(df, cat_col, revenue_col, 10, "sum")
            charts.append({
                "id": chart_id,
                "type": "bar",
                "title": f"{revenue_col.replace('_', ' ').title()} by {cat_col.replace('_', ' ').title()}",
                "x": cat_col,
                "y": revenue_col,
                "insight": f"Identifies which {cat_col} categories drive the most {revenue_col}",
                "business_use": f"Focus resources on high-performing {cat_col}",
            })
            chart_data[chart_id] = agg

        if cat_col and len(numeric_cols) > 1:
            second_num = next((c for c in numeric_cols if c != revenue_col), numeric_cols[1] if len(numeric_cols) > 1 else None)
            if second_num:
                chart_id = str(uuid.uuid4())
                agg = data_processor.get_top_n(df, cat_col, second_num, 10, "sum")
                charts.append({
                    "id": chart_id,
                    "type": "bar",
                    "title": f"{second_num.replace('_', ' ').title()} by {cat_col.replace('_', ' ').title()}",
                    "x": cat_col,
                    "y": second_num,
                    "insight": f"Distribution of {second_num} across {cat_col}",
                    "business_use": "Benchmark performance metrics across segments",
                })
                chart_data[chart_id] = agg

        if cat_col:
            chart_id = str(uuid.uuid4())
            agg = data_processor.get_top_n(df, cat_col, revenue_col or numeric_cols[0], 6, "sum")
            charts.append({
                "id": chart_id,
                "type": "pie",
                "title": f"{cat_col.replace('_', ' ').title()} Distribution",
                "x": cat_col,
                "y": revenue_col or numeric_cols[0],
                "insight": f"Visualizes composition and relative contribution of {cat_col}",
                "business_use": "Understand portfolio composition and identify dominant segments",
            })
            chart_data[chart_id] = agg

        if date_col and order_col and order_col != revenue_col:
            chart_id = str(uuid.uuid4())
            ts = data_processor.compute_time_series(df, date_col, order_col)
            charts.append({
                "id": chart_id,
                "type": "line",
                "title": f"{order_col.replace('_', ' ').title()} Trend",
                "x": date_col,
                "y": order_col,
                "insight": f"{order_col} volume trends reveal demand patterns",
                "business_use": "Plan inventory and staffing based on volume",
            })
            chart_data[chart_id] = ts

        if len(numeric_cols) >= 2:
            col1, col2 = numeric_cols[0], numeric_cols[1]
            chart_id = str(uuid.uuid4())
            scatter_data = data_processor.get_sample_data(df.head(200))
            charts.append({
                "id": chart_id,
                "type": "scatter",
                "title": f"{col1.replace('_', ' ').title()} vs {col2.replace('_', ' ').title()}",
                "x": col1,
                "y": col2,
                "insight": "Correlation analysis uncovers relationships between metrics",
                "business_use": "Identify drivers and optimize business levers",
            })
            chart_data[chart_id] = scatter_data

        return charts[:7], chart_data

    @staticmethod
    def generate_dashboard(
        df: pd.DataFrame,
        profile: Dict[str, Any],
        dataset_name: str
    ) -> tuple[Dict[str, Any], Dict[str, List[Dict[str, Any]]]]:
        """Generate complete dashboard configuration."""
        kpis = DashboardGenerator.generate_kpis(df, profile)
        charts, chart_data = DashboardGenerator.generate_charts(df, profile)

        filters = []
        if profile.get("datetime_columns"):
            filters.append(profile["datetime_columns"][0])
        if profile.get("categorical_columns"):
            filters.extend(profile["categorical_columns"][:2])

        dashboard = {
            "id": str(uuid.uuid4()),
            "name": dataset_name,
            "kpis": kpis,
            "charts": charts,
            "filters": filters,
            "layout": {"grid": "3-column"},
        }

        return dashboard, chart_data

    @staticmethod
    def format_currency(value: float) -> str:
        """Format value as currency."""
        if value >= 1_000_000:
            return f"${value / 1_000_000:.1f}M"
        if value >= 1_000:
            return f"${value / 1_000:.1f}K"
        return f"${value:.2f}"


dashboard_generator = DashboardGenerator()
