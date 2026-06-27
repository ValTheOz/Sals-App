"""
SAL'S Detailed Shine — Internal Operations App
Flask app for ticket management, member tracking, and staff operations.
"""
import os
from flask import Flask
from datetime import datetime

# Load .env file
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

app = Flask(__name__)
app.secret_key = os.environ.get("SAS_SECRET_KEY", "sas-detail-shine-ops-2026")

# Allow the standalone dashboard (Vite :5173) to fetch /api/* cross-origin
try:
    from flask_cors import CORS
    CORS(app, resources={r"/api/*": {"origins": "*"}})
except Exception:
    pass
app.config["TEMPLATES_AUTO_RELOAD"] = True
app.jinja_env.auto_reload = True
app.jinja_env.globals["now"] = datetime.now


def fmt_money(value):
    """Format number as $1,234"""
    try:
        n = float(value or 0)
        return f"${n:,.0f}"
    except (ValueError, TypeError):
        return "$0"


def fmt_num(value):
    """Format number with comma separators: 1,234"""
    try:
        n = float(value or 0)
        if n == int(n):
            return f"{int(n):,}"
        return f"{n:,.1f}"
    except (ValueError, TypeError):
        return "0"


app.jinja_env.filters["money"] = fmt_money
app.jinja_env.filters["num"] = fmt_num

# Register route blueprints
from routes.tickets import tickets_bp
from routes.members import members_bp
from routes.staff import staff_bp
from routes.api import api_bp
from routes.dashboard import dashboard_bp
from routes.member_portal import member_bp

app.register_blueprint(tickets_bp)
app.register_blueprint(members_bp, url_prefix="/members")
app.register_blueprint(staff_bp, url_prefix="/staff")
app.register_blueprint(api_bp, url_prefix="/api")
app.register_blueprint(dashboard_bp)
app.register_blueprint(member_bp, url_prefix="/m")

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5050))
    app.run(debug=False, host="0.0.0.0", port=port)
