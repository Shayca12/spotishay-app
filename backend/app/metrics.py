import time
from flask import request, Response
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST

REQUEST_COUNT = Counter(
    "http_requests_total",
    "Total HTTP requests",
    ["method", "path", "status"]
)

REQUEST_LATENCY = Histogram(
    "http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["method", "path"]
)

def setup_metrics(app):
    @app.before_request
    def _before_request():
        request._prom_start_time = time.time()

    @app.after_request
    def _after_request(response):
        try:
            duration = time.time() - getattr(request, "_prom_start_time", time.time())
            path = request.path

            # אופציונלי: לא למדוד את /metrics כדי שלא יעשה רעש
            if path != "/metrics":
                REQUEST_COUNT.labels(request.method, path, str(response.status_code)).inc()
                REQUEST_LATENCY.labels(request.method, path).observe(duration)
        except Exception:
            pass
        return response

    @app.get("/metrics")
    def metrics():
        data = generate_latest()
        return Response(data, mimetype=CONTENT_TYPE_LATEST)
