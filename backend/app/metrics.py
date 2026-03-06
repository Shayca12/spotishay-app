import time
from flask import request, Response, g
from prometheus_client import (
    Counter,
    Histogram,
    Gauge,
    Info,
    generate_latest,
    CONTENT_TYPE_LATEST,
)

APP_INFO = Info(
    "spotishay_app",
    "SpotiShay application information",
)

HTTP_REQUESTS_TOTAL = Counter(
    "spotishay_http_requests_total",
    "Total number of HTTP requests",
    ["method", "path", "status"],
)

HTTP_REQUEST_DURATION_SECONDS = Histogram(
    "spotishay_http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["method", "path", "status"],
    buckets=(
        0.005,
        0.01,
        0.025,
        0.05,
        0.075,
        0.1,
        0.25,
        0.5,
        0.75,
        1.0,
        2.5,
        5.0,
        10.0,
    ),
)

HTTP_REQUESTS_IN_PROGRESS = Gauge(
    "spotishay_http_requests_in_progress",
    "Number of HTTP requests currently being processed",
    ["method", "path"],
)

HTTP_EXCEPTIONS_TOTAL = Counter(
    "spotishay_http_exceptions_total",
    "Total number of unhandled exceptions raised by the application",
    ["method", "path", "exception_type"],
)


def _normalize_path() -> str:
    if request.url_rule and request.url_rule.rule:
        return request.url_rule.rule
    return request.path


def _dec_in_progress_once():
    if getattr(g, "prom_in_progress_decremented", False):
        return

    path = getattr(g, "prom_path", None)
    method = getattr(g, "prom_method", None)

    if not path or not method or path == "/metrics":
        return

    HTTP_REQUESTS_IN_PROGRESS.labels(
        method=method,
        path=path,
    ).dec()

    g.prom_in_progress_decremented = True


def setup_metrics(app):
    APP_INFO.info(
        {
            "app_name": "spotishay-backend",
            "version": app.config.get("APP_VERSION", "1.0.0"),
            "environment": app.config.get("ENVIRONMENT", "dev"),
        }
    )

    @app.before_request
    def before_request():
        path = _normalize_path()

        g.prom_start_time = time.perf_counter()
        g.prom_path = path
        g.prom_method = request.method
        g.prom_in_progress_decremented = False

        if path != "/metrics":
            HTTP_REQUESTS_IN_PROGRESS.labels(
                method=request.method,
                path=path,
            ).inc()

    @app.after_request
    def after_request(response):
        path = getattr(g, "prom_path", _normalize_path())
        method = getattr(g, "prom_method", request.method)
        start_time = getattr(g, "prom_start_time", None)

        if path == "/metrics":
            return response

        status = str(response.status_code)

        HTTP_REQUESTS_TOTAL.labels(
            method=method,
            path=path,
            status=status,
        ).inc()

        if start_time is not None:
            duration = time.perf_counter() - start_time
            HTTP_REQUEST_DURATION_SECONDS.labels(
                method=method,
                path=path,
                status=status,
            ).observe(duration)

        _dec_in_progress_once()
        return response

    @app.teardown_request
    def teardown_request(exc):
        path = getattr(g, "prom_path", None)
        method = getattr(g, "prom_method", request.method if request else "UNKNOWN")

        if not path or path == "/metrics":
            return

        if exc is not None:
            HTTP_EXCEPTIONS_TOTAL.labels(
                method=method,
                path=path,
                exception_type=type(exc).__name__,
            ).inc()

        _dec_in_progress_once()

    @app.get("/metrics")
    def metrics():
        return Response(generate_latest(), mimetype=CONTENT_TYPE_LATEST)