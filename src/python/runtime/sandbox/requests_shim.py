import json
import sys
import types
import urllib.parse


class RequestException(Exception):
    pass


class HTTPError(RequestException):
    pass


class ConnectionError(RequestException):
    pass


class Timeout(RequestException):
    pass


class Response:
    def __init__(self, status_code=200, url="", body=None, headers=None, reason="OK", method="GET"):
        self.status_code = status_code
        self.url = url
        self.headers = {
            "Content-Type": "application/json; charset=utf-8",
            "Server": "PyLove-Sandbox-API/1.0",
            "X-Request-Method": method,
            **(headers or {}),
        }
        self.reason = reason
        self.encoding = "utf-8"
        if isinstance(body, (dict, list)):
            self._json_body = body
            self.text = json.dumps(body)
        else:
            self._json_body = None
            self.text = "" if body is None else str(body)
        self.content = self.text.encode("utf-8")

    @property
    def ok(self):
        return 200 <= self.status_code < 400

    def json(self):
        if self._json_body is not None:
            return json.loads(json.dumps(self._json_body))
        return json.loads(self.text)

    def raise_for_status(self):
        if self.status_code >= 400:
            raise HTTPError(f"{self.status_code} {self.reason} for url: {self.url}")

    def __repr__(self):
        return f"<Response [{self.status_code}]>"


def _fresh_store():
    return {
        "next_user_id": 11,
        "users": {
            1: {
                "id": 1,
                "name": "Leanne Graham",
                "username": "Bret",
                "email": "leanne@haydermuhib.me",
                "website": "haydermuhib.me",
            },
            2: {
                "id": 2,
                "name": "Ervin Howell",
                "username": "Antonette",
                "email": "ervin@haydermuhib.me",
                "website": "haydermuhib.me",
            },
        },
        "items": [
            {"id": 1, "name": "Python Notebook", "price": 12.5},
            {"id": 2, "name": "Mechanical Keyboard", "price": 89.0},
            {"id": 3, "name": "Desk Lamp", "price": 34.0},
        ],
        "weather": {
            "london": ("15", "59", "12", "65", "Partly cloudy"),
            "paris": ("17", "63", "10", "58", "Clear sky"),
            "tokyo": ("21", "70", "14", "60", "Light breeze"),
            "berlin": ("14", "57", "16", "62", "Overcast"),
            "new york": ("19", "66", "18", "54", "Sunny"),
            "karachi": ("29", "84", "15", "61", "Warm and clear"),
        },
    }


_STATE = _fresh_store()


def _reset_sandbox_api():
    _STATE.clear()
    _STATE.update(_fresh_store())


def _extract_payload(json_payload, data):
    if json_payload is not None:
        return dict(json_payload)
    if isinstance(data, dict):
        return dict(data)
    return {}


def _build_url(url, params=None):
    parsed = urllib.parse.urlsplit(url)
    normalized = url.rstrip("/") + "/" if not parsed.path else url
    if params is None or params == "":
        return normalized
    query = urllib.parse.urlencode(params) if isinstance(params, dict) else str(params)
    if not query:
        return normalized
    sep = "&" if "?" in url else "?"
    return f"{url}{sep}{query}"


def _handle_status(method, full_url):
    return Response(
        200,
        full_url,
        {
            "status": "ok",
            "platform": "PyLove",
            "api_version": "1.0",
            "endpoints": [
                "/api/status",
                "/api/users",
                "/api/items",
                "/api/tracks",
                "/api/forecast",
                "/api/weather/<city>",
            ],
        },
        method=method,
    )


def _handle_items(method, full_url, payload):
    if method == "POST":
        payload["id"] = len(_STATE["items"]) + 1
        _STATE["items"].append(payload)
        return Response(201, full_url, payload, reason="Created", method=method)
    return Response(200, full_url, list(_STATE["items"]), method=method)


def _handle_users_collection(method, full_url, payload):
    if method == "POST":
        uid = _STATE["next_user_id"]
        _STATE["next_user_id"] += 1
        payload["id"] = uid
        _STATE["users"][uid] = payload
        return Response(201, full_url, payload, reason="Created", method=method)
    return Response(200, full_url, list(_STATE["users"].values()), method=method)


def _handle_user_detail(method, full_url, raw_id, payload):
    if not raw_id.isdigit() or int(raw_id) not in _STATE["users"]:
        return Response(
            404,
            full_url,
            {"error": "User not found", "user_id": raw_id},
            reason="Not Found",
            method=method,
        )
    uid = int(raw_id)
    if method == "DELETE":
        removed = _STATE["users"].pop(uid)
        return Response(200, full_url, {"deleted": removed["id"]}, method=method)
    if method in ("PUT", "PATCH"):
        _STATE["users"][uid].update(payload)
    return Response(200, full_url, dict(_STATE["users"][uid]), method=method)


def _handle_forecast(method, full_url, query_string):
    qs = urllib.parse.parse_qs(query_string)
    try:
        lat = float(qs.get("latitude", ["52.52"])[0])
        lon = float(qs.get("longitude", ["13.41"])[0])
    except ValueError:
        return Response(
            400,
            full_url,
            {"error": "Invalid latitude or longitude"},
            reason="Bad Request",
            method=method,
        )
    temp = round(14.5 + ((52.52 - lat) * 0.25), 1)
    return Response(
        200,
        full_url,
        {
            "latitude": lat,
            "longitude": lon,
            "current_weather": {
                "temperature": temp,
                "windspeed": 12.3,
                "winddirection": 210,
                "weathercode": 2,
                "is_day": 1,
                "time": "2026-12-16T12:00",
            },
        },
        method=method,
    )


def _handle_weather(method, full_url, raw_city):
    city = urllib.parse.unquote(raw_city).strip() or "London"
    temp_c, temp_f, wind, hum, desc = _STATE["weather"].get(
        city.lower(),
        ("18", "64", "11", "55", "Mostly clear"),
    )
    return Response(
        200,
        full_url,
        {
            "current_condition": [
                {
                    "temp_C": temp_c,
                    "temp_F": temp_f,
                    "windspeedKmph": wind,
                    "humidity": hum,
                    "weatherDesc": [{"value": desc}],
                }
            ],
            "nearest_area": [{"areaName": [{"value": city}]}],
        },
        method=method,
    )


def request(method, url, params=None, data=None, json=None, headers=None, timeout=None):
    del headers, timeout
    full_url = _build_url(url, params)
    parsed = urllib.parse.urlsplit(full_url)
    host = parsed.netloc.lower()
    path = parsed.path.rstrip("/") or "/"
    verb = method.upper()
    payload = _extract_payload(json, data)

    if "haydermuhib.me" in host or host in ("localhost", "127.0.0.1"):
        if path in ("/", "/api", "/api/status"):
            return _handle_status(verb, full_url)
        if path == "/api/tracks":
            return Response(
                200,
                full_url,
                {"endpoint": full_url, "tracks": ["Fundamentals", "OOP", "HTTP APIs"]},
                method=verb,
            )
        if path == "/api/items":
            return _handle_items(verb, full_url, payload)
        if path == "/api/users":
            return _handle_users_collection(verb, full_url, payload)
        if path.startswith("/api/users/"):
            return _handle_user_detail(verb, full_url, path.split("/api/users/", 1)[1], payload)
        if path == "/api/forecast":
            return _handle_forecast(verb, full_url, parsed.query)
        if path.startswith("/api/weather/"):
            return _handle_weather(verb, full_url, path.split("/api/weather/", 1)[1])
        return Response(
            404,
            full_url,
            {"error": "Endpoint not found", "path": path},
            reason="Not Found",
            method=verb,
        )

    if verb == "POST":
        payload.setdefault("id", 1)
        return Response(201, full_url, payload, reason="Created", method=verb)
    return Response(200, full_url, {"status": "ok", "url": full_url}, method=verb)


def get(url, params=None, **kwargs):
    return request("GET", url, params=params, **kwargs)


def post(url, data=None, json=None, **kwargs):
    return request("POST", url, data=data, json=json, **kwargs)


def put(url, data=None, json=None, **kwargs):
    return request("PUT", url, data=data, json=json, **kwargs)


def patch(url, data=None, json=None, **kwargs):
    return request("PATCH", url, data=data, json=json, **kwargs)


def delete(url, **kwargs):
    return request("DELETE", url, **kwargs)


def head(url, **kwargs):
    return request("HEAD", url, **kwargs)


class Session:
    def __init__(self):
        self.headers = {}

    def request(self, method, url, **kwargs):
        merged_headers = {**self.headers, **(kwargs.pop("headers", None) or {})}
        return request(method, url, headers=merged_headers, **kwargs)

    def get(self, url, **kwargs):
        return self.request("GET", url, **kwargs)

    def post(self, url, **kwargs):
        return self.request("POST", url, **kwargs)

    def put(self, url, **kwargs):
        return self.request("PUT", url, **kwargs)

    def patch(self, url, **kwargs):
        return self.request("PATCH", url, **kwargs)

    def delete(self, url, **kwargs):
        return self.request("DELETE", url, **kwargs)

    def head(self, url, **kwargs):
        return self.request("HEAD", url, **kwargs)

    def close(self):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()


def install():
    if "requests" in sys.modules:
        return
    mod = types.ModuleType("requests")
    mod._reset_sandbox_api = _reset_sandbox_api
    mod.Response = Response
    mod.Session = Session
    mod.RequestException = RequestException
    mod.HTTPError = HTTPError
    mod.ConnectionError = ConnectionError
    mod.Timeout = Timeout
    mod.request = request
    mod.get = get
    mod.post = post
    mod.put = put
    mod.patch = patch
    mod.delete = delete
    mod.head = head
    sys.modules["requests"] = mod
