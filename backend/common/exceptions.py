from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None

    detail = response.data
    code = str(getattr(exc, "default_code", "error"))
    if isinstance(detail, list):
        message = detail[0] if detail else "Validation failed."
        response.data = {"code": code, "detail": str(message)}
    elif isinstance(detail, dict) and "detail" in detail and len(detail) == 1:
        message = detail["detail"]
        response.data = {"code": code, "detail": message}
    elif isinstance(detail, dict):
        response.data = {"code": "validation_error", "detail": "Validation failed.", "errors": detail}
    return response
