import asyncio
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import subprocess
import time
from pathlib import Path

import httpx
import websockets
from fastapi import FastAPI, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from google.auth.transport import requests as google_requests
from google.cloud import firestore, storage
from google.oauth2 import id_token

BASE_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = BASE_DIR / "web"
TOPICS_PATH = BASE_DIR / "data" / "topics.json"
VERSION_PATH = BASE_DIR / "version.json"
TMP_AUDIO_DIR = Path("/tmp/audio")
TMP_AUDIO_DIR.mkdir(parents=True, exist_ok=True)

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
APP_SECRET = os.environ.get("APP_SECRET", "").strip() or secrets.token_hex(32)
PASSCODE = os.environ.get("PASSCODE", "").strip()
GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
DRIVE_FOLDER_NAME = os.environ.get("DRIVE_FOLDER_NAME", "英语录音").strip() or "英语录音"
GCS_AUDIO_BUCKET = os.environ.get("GCS_AUDIO_BUCKET", "").strip()

ALLOWED_EMAILS = {
    e.strip().lower()
    for e in os.environ.get("ALLOWED_EMAILS", "").split(",")
    if e.strip()
}
FAMILY_EMAILS = {
    e.strip().lower()
    for e in os.environ.get("FAMILY_EMAILS", "flourishwsy@gmail.com").split(",")
    if e.strip()
}
DRIVE_UPLOAD_EMAILS = {
    e.strip().lower()
    for e in os.environ.get("DRIVE_UPLOAD_EMAILS", "").split(",")
    if e.strip()
}

COOKIE_NAME = "ket_session"
SESSION_TTL_SEC = 90 * 24 * 3600

SAFE_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{1,80}$")
SAFE_MODEL_RE = re.compile(r"^[a-zA-Z0-9._-]{1,80}$")
SAFE_AUDIO_RE = re.compile(r"^[a-zA-Z0-9_.-]{1,100}\.(wav|mp3|webm|ogg|m4a)$", re.IGNORECASE)

GEMINI_LIVE_URL = (
    "wss://generativelanguage.googleapis.com/ws/"
    "google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent"
)

DEFAULT_CONFIG = {
    "apiKey": "",
    "cloudManagedKey": True,
    "liveModel": "models/gemini-4-live",
    "scoringModel": "gemini-3.8-flash",
    "voiceName": "auto",
    "silenceMs": 1600,
    "childName": "哼哼",
    "childEnglishName": "Lucus",
    "enableAudioScoring": True,
}

DEFAULT_REWARDS = {
    "totalPointsEarned": 0,
    "totalPointsSpent": 0,
    "pointsBalance": 0,
    "unspunPearls": 0,
    "totalPearlsEarned": 0,
    "streakDays": 0,
    "lastTrainedDate": "",
    "byCharacter": {"melody": 0, "hulk": 0, "nailong": 0, "enderman": 0, "examiner": 0},
    "vouchers": [
        {"id": "v_small", "tier": "小奖", "title": "自选一个小零食 或 周末多玩 5 分钟我的世界", "cost": 300},
        {"id": "v_medium", "tier": "中奖", "title": "周末多玩 15 分钟我的世界", "cost": 650},
        {"id": "v_large", "tier": "大奖", "title": "买乐高玩具或我的世界周边（金额不超过 200 元）/ 周末玩 1 小时我的世界", "cost": 2000},
    ],
    "pointLogs": [],
    "redemptions": [],
}

app = FastAPI()

_firestore_db = None
_gcs_bucket = None


def get_db():
    global _firestore_db
    if _firestore_db is None:
        _firestore_db = firestore.Client()
    return _firestore_db


def get_gcs_bucket():
    global _gcs_bucket
    if not GCS_AUDIO_BUCKET:
        return None
    if _gcs_bucket is None:
        _gcs_bucket = storage.Client().bucket(GCS_AUDIO_BUCKET)
    return _gcs_bucket


def namespace_for_email(email: str) -> str:
    low = (email or "").strip().lower()
    if not low or low == "family@local" or low in FAMILY_EMAILS:
        return "family_default"
    safe = re.sub(r"[^a-z0-9]", "_", low)[:64]
    return f"user_{safe}"


def _b64u_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64u_decode(s: str) -> bytes:
    pad = "=" * (-len(s) % 4)
    return base64.urlsafe_b64decode(s + pad)


def sign_session(payload: dict) -> str:
    raw = json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    b64 = _b64u_encode(raw)
    sig = hmac.new(APP_SECRET.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def verify_session(token: str | None) -> dict | None:
    if not token or "." not in token:
        return None
    try:
        b64, sig = token.rsplit(".", 1)
        expected = hmac.new(APP_SECRET.encode("utf-8"), b64.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        data = json.loads(_b64u_decode(b64).decode("utf-8"))
        if int(data.get("exp", 0)) < int(time.time()):
            return None
        return data
    except Exception:
        return None


def require_user(request: Request) -> dict:
    user = verify_session(request.cookies.get(COOKIE_NAME))
    if not user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return user


def set_session_cookie(response: Response, user_payload: dict) -> None:
    token = sign_session(user_payload)
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        max_age=SESSION_TTL_SEC,
        httponly=True,
        secure=True,
        samesite="lax",
        path="/",
    )


def ws_doc(ns: str, doc_name: str):
    return get_db().collection("workspaces").document(ns).collection("kv").document(doc_name)


def ws_sessions_col(ns: str):
    return get_db().collection("workspaces").document(ns).collection("sessions")


def ws_reports_col(ns: str):
    return get_db().collection("workspaces").document(ns).collection("reports")


def _fs_get(doc):
    return doc.get()


def _fs_set(doc, data, merge: bool = False):
    return doc.set(data, merge=merge)


def _fs_list_sessions(ns: str) -> list[dict]:
    docs = ws_sessions_col(ns).stream()
    items = []
    for doc in docs:
        d = doc.to_dict() or {}
        if d:
            items.append(d)
    items.sort(key=lambda x: str(x.get("startedAt") or x.get("createdAt") or x.get("id") or ""), reverse=True)
    return items


def _gcs_upload_bytes(bucket, blob_name: str, raw: bytes, content_type: str) -> None:
    bucket.blob(blob_name).upload_from_string(raw, content_type=content_type)


def _gcs_download_if_exists(bucket, blob_name: str, dest: Path) -> bool:
    blob = bucket.blob(blob_name)
    if blob.exists():
        blob.download_to_filename(str(dest))
        return True
    return False


@app.get("/api/health")
async def api_health():
    return JSONResponse({"ok": True, "cloud": True, "hasKey": bool(GEMINI_API_KEY)})


@app.get("/api/version")
async def api_version():
    if VERSION_PATH.is_file():
        return JSONResponse(json.loads(VERSION_PATH.read_text(encoding="utf-8-sig")))
    return JSONResponse({"version": "1.5.1"})


@app.get("/api/auth/status")
async def api_auth_status(request: Request):
    user = verify_session(request.cookies.get(COOKIE_NAME))
    return JSONResponse({
        "cloudMode": True,
        "authenticated": bool(user),
        "user": {
            "email": user.get("email"),
            "name": user.get("name"),
            "canUploadDrive": bool(user.get("canUploadDrive")),
        } if user else None,
        "googleClientId": GOOGLE_CLIENT_ID,
        "passcodeEnabled": bool(PASSCODE),
        "driveFolderName": DRIVE_FOLDER_NAME,
    })


@app.post("/api/auth/passcode")
async def api_auth_passcode(request: Request):
    if not PASSCODE:
        raise HTTPException(status_code=403, detail="Passcode login disabled")
    body = await request.json()
    code = str((body or {}).get("passcode") or "").strip()
    if not code or not secrets.compare_digest(code, PASSCODE):
        raise HTTPException(status_code=401, detail="口令不正确")
    payload = {
        "email": "family@local",
        "name": "家庭成员",
        "ns": "family_default",
        "canUploadDrive": False,
        "exp": int(time.time()) + SESSION_TTL_SEC,
    }
    resp = JSONResponse({"ok": True, "user": {"email": payload["email"], "name": payload["name"], "canUploadDrive": False}})
    set_session_cookie(resp, payload)
    return resp


@app.post("/api/auth/google")
async def api_auth_google(request: Request):
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=400, detail="Google Sign-In is not configured")
    body = await request.json()
    cred = str((body or {}).get("credential") or "").strip()
    if not cred:
        raise HTTPException(status_code=400, detail="Missing credential")
    try:
        info = id_token.verify_oauth2_token(cred, google_requests.Request(), GOOGLE_CLIENT_ID)
    except Exception as exc:
        raise HTTPException(status_code=401, detail=f"Invalid Google token: {exc}")
    email = str(info.get("email") or "").strip().lower()
    if not email or not info.get("email_verified"):
        raise HTTPException(status_code=401, detail="Unverified email")
    if ALLOWED_EMAILS and email not in ALLOWED_EMAILS:
        raise HTTPException(status_code=403, detail="该邮箱不在允许名单内，请联系家长添加。")
    can_drive = email in DRIVE_UPLOAD_EMAILS
    payload = {
        "email": email,
        "name": str(info.get("name") or email.split("@")[0]),
        "ns": namespace_for_email(email),
        "canUploadDrive": can_drive,
        "exp": int(time.time()) + SESSION_TTL_SEC,
    }
    resp = JSONResponse({"ok": True, "user": {"email": payload["email"], "name": payload["name"], "canUploadDrive": can_drive}})
    set_session_cookie(resp, payload)
    return resp


@app.post("/api/auth/logout")
async def api_auth_logout():
    resp = JSONResponse({"ok": True})
    resp.delete_cookie(COOKIE_NAME, path="/")
    return resp


@app.get("/api/topics")
async def api_topics(request: Request):
    require_user(request)
    if not TOPICS_PATH.is_file():
        raise HTTPException(status_code=404, detail="topics.json not found")
    return JSONResponse(json.loads(TOPICS_PATH.read_text(encoding="utf-8-sig")))


@app.get("/api/config")
async def api_get_config(request: Request):
    user = require_user(request)
    snap = await asyncio.to_thread(_fs_get, ws_doc(user["ns"], "config"))
    data = dict(DEFAULT_CONFIG)
    if snap.exists:
        data.update(snap.to_dict() or {})
    data["apiKey"] = ""
    data["cloudManagedKey"] = True
    return JSONResponse(data)


@app.post("/api/config")
async def api_post_config(request: Request):
    user = require_user(request)
    body = await request.json()
    if not isinstance(body, dict):
        raise HTTPException(status_code=400, detail="Invalid config")
    clean = dict(body)
    clean.pop("apiKey", None)
    clean.pop("syncToken", None)
    clean["cloudManagedKey"] = True
    await asyncio.to_thread(_fs_set, ws_doc(user["ns"], "config"), clean, True)
    return JSONResponse({"ok": True})


@app.get("/api/ledger")
async def api_get_ledger(request: Request):
    user = require_user(request)
    snap = await asyncio.to_thread(_fs_get, ws_doc(user["ns"], "ledger"))
    if not snap.exists:
        return JSONResponse([])
    items = (snap.to_dict() or {}).get("items", [])
    return JSONResponse(items if isinstance(items, list) else [])


@app.post("/api/ledger")
async def api_post_ledger(request: Request):
    user = require_user(request)
    body = await request.json()
    if not isinstance(body, list):
        raise HTTPException(status_code=400, detail="Expected array")
    await asyncio.to_thread(_fs_set, ws_doc(user["ns"], "ledger"), {"items": body, "updatedAt": int(time.time())})
    return JSONResponse({"ok": True})


@app.get("/api/rewards")
async def api_get_rewards(request: Request):
    user = require_user(request)
    snap = await asyncio.to_thread(_fs_get, ws_doc(user["ns"], "rewards"))
    if not snap.exists:
        return JSONResponse(DEFAULT_REWARDS)
    data = dict(DEFAULT_REWARDS)
    data.update(snap.to_dict() or {})
    return JSONResponse(data)


@app.post("/api/rewards")
async def api_post_rewards(request: Request):
    user = require_user(request)
    body = await request.json()
    if not isinstance(body, dict):
        raise HTTPException(status_code=400, detail="Expected object")
    await asyncio.to_thread(_fs_set, ws_doc(user["ns"], "rewards"), body)
    return JSONResponse({"ok": True})


@app.get("/api/sessions")
async def api_get_sessions(request: Request):
    user = require_user(request)
    items = await asyncio.to_thread(_fs_list_sessions, user["ns"])
    return JSONResponse(items)


@app.get("/api/session")
async def api_get_session(request: Request, id: str = ""):
    user = require_user(request)
    if not SAFE_ID_RE.match(id):
        raise HTTPException(status_code=400, detail="invalid id")
    snap = await asyncio.to_thread(_fs_get, ws_sessions_col(user["ns"]).document(id))
    if not snap.exists:
        raise HTTPException(status_code=404, detail="session not found")
    return JSONResponse(snap.to_dict() or {})


@app.post("/api/autosave")
async def api_autosave(request: Request, id: str = ""):
    user = require_user(request)
    if not SAFE_ID_RE.match(id):
        raise HTTPException(status_code=400, detail="invalid id")
    body = await request.json()
    if not isinstance(body, dict):
        raise HTTPException(status_code=400, detail="Expected object")
    await asyncio.to_thread(_fs_set, ws_sessions_col(user["ns"]).document(id), body)
    return JSONResponse({"ok": True})


@app.post("/api/save-report")
async def api_save_report(request: Request, id: str = ""):
    user = require_user(request)
    if not SAFE_ID_RE.match(id):
        raise HTTPException(status_code=400, detail="invalid id")
    raw = (await request.body()).decode("utf-8", errors="replace")
    await asyncio.to_thread(
        _fs_set,
        ws_reports_col(user["ns"]).document(id),
        {"markdown": raw, "updatedAt": int(time.time())},
    )
    return JSONResponse({"ok": True, "file": f"cloud/reports/{id}.md"})


async def _find_or_create_drive_folder(client: httpx.AsyncClient, token: str, folder_name: str) -> str:
    headers = {"Authorization": f"Bearer {token}"}
    escaped = folder_name.replace("'", "\\'")
    q = f"name='{escaped}' and mimeType='application/vnd.google-apps.folder' and trashed=false"
    r = await client.get(
        "https://www.googleapis.com/drive/v3/files",
        headers=headers,
        params={"q": q, "fields": "files(id,name)", "pageSize": 5},
    )
    r.raise_for_status()
    files = r.json().get("files", [])
    if files:
        return files[0]["id"]
    create_r = await client.post(
        "https://www.googleapis.com/drive/v3/files",
        headers={**headers, "Content-Type": "application/json"},
        json={"name": folder_name, "mimeType": "application/vnd.google-apps.folder"},
    )
    create_r.raise_for_status()
    return create_r.json()["id"]


async def _upload_mp3_to_drive(token: str, folder_name: str, filename: str, mp3_bytes: bytes) -> dict:
    async with httpx.AsyncClient(timeout=60.0) as client:
        folder_id = await _find_or_create_drive_folder(client, token, folder_name)
        metadata = json.dumps({"name": filename, "parents": [folder_id]}, ensure_ascii=False).encode("utf-8")
        boundary = "ket_drive_boundary_" + secrets.token_hex(8)
        body = (
            f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n".encode("utf-8")
            + metadata
            + f"\r\n--{boundary}\r\nContent-Type: audio/mpeg\r\n\r\n".encode("utf-8")
            + mp3_bytes
            + f"\r\n--{boundary}--\r\n".encode("utf-8")
        )
        r = await client.post(
            "https://www.googleapis.com/upload/drive/v3/files",
            params={"uploadType": "multipart", "fields": "id,webViewLink"},
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": f"multipart/related; boundary={boundary}",
            },
            content=body,
        )
        r.raise_for_status()
        return r.json()


@app.post("/api/save-audio")
async def api_save_audio(request: Request, filename: str = ""):
    user = require_user(request)
    if not SAFE_AUDIO_RE.match(filename):
        raise HTTPException(status_code=400, detail="invalid filename")
    safe_name = Path(filename).name
    stem = Path(safe_name).stem
    raw_bytes = await request.body()
    if len(raw_bytes) < 100:
        raise HTTPException(status_code=400, detail="empty audio")

    in_path = TMP_AUDIO_DIR / safe_name
    mp3_name = f"{stem}.mp3"
    mp3_path = TMP_AUDIO_DIR / mp3_name
    in_path.write_bytes(raw_bytes)

    final_name = safe_name
    final_path = in_path
    try:
        proc = await asyncio.to_thread(
            subprocess.run,
            ["ffmpeg", "-y", "-i", str(in_path), "-ac", "1", "-ar", "16000", "-b:a", "64k", str(mp3_path)],
            capture_output=True,
            timeout=60,
        )
        if proc.returncode == 0 and mp3_path.is_file() and mp3_path.stat().st_size > 100:
            final_name = mp3_name
            final_path = mp3_path
            if in_path != mp3_path:
                in_path.unlink(missing_ok=True)
    except Exception:
        pass

    final_bytes = final_path.read_bytes()
    result = {"ok": True, "audioFile": final_name, "bytes": len(final_bytes)}

    mime_map = {
        ".mp3": "audio/mpeg",
        ".wav": "audio/wav",
        ".m4a": "audio/mp4",
        ".webm": "audio/webm",
        ".ogg": "audio/ogg",
    }
    ctype = mime_map.get(Path(final_name).suffix.lower(), "application/octet-stream")

    bucket = get_gcs_bucket()
    if bucket is not None:
        try:
            blob_name = f"{user['ns']}/{final_name}"
            await asyncio.to_thread(_gcs_upload_bytes, bucket, blob_name, final_bytes, ctype)
            result["gcsSaved"] = True
        except Exception as exc:
            result["gcsError"] = str(exc)

    drive_token = request.headers.get("X-Drive-Access-Token", "").strip()
    if drive_token and user.get("canUploadDrive"):
        try:
            drive_res = await _upload_mp3_to_drive(drive_token, DRIVE_FOLDER_NAME, final_name, final_bytes)
            result["driveFileId"] = drive_res.get("id", "")
            result["driveWebViewLink"] = drive_res.get("webViewLink", "")
        except Exception as exc:
            result["driveError"] = str(exc)

    return JSONResponse(result)


async def _resolve_audio_path(user_ns: str, filename: str) -> Path | None:
    if "/" in filename or "\\" in filename or ".." in filename or not SAFE_AUDIO_RE.match(filename):
        return None
    safe_name = Path(filename).name
    candidates = [safe_name]
    if safe_name.lower().endswith((".wav", ".m4a", ".webm", ".ogg")):
        candidates.append(f"{Path(safe_name).stem}.mp3")

    bucket = get_gcs_bucket()
    for cand in candidates:
        cand_path = TMP_AUDIO_DIR / cand
        if cand_path.is_file():
            return cand_path
        if bucket is not None:
            found = await asyncio.to_thread(_gcs_download_if_exists, bucket, f"{user_ns}/{cand}", cand_path)
            if found and cand_path.is_file():
                return cand_path
    return None


@app.get("/api/audio-exists")
async def api_audio_exists(request: Request, filename: str = ""):
    user = require_user(request)
    if not SAFE_AUDIO_RE.match(filename):
        raise HTTPException(status_code=400, detail="invalid filename")
    target = await _resolve_audio_path(user["ns"], filename)
    return JSONResponse({"ok": True, "exists": bool(target), "audioFile": target.name if target else ""})


@app.get("/audio/{filename}")
async def api_get_audio(request: Request, filename: str, download: int = 0):
    user = require_user(request)
    if "/" in filename or "\\" in filename or ".." in filename or not SAFE_AUDIO_RE.match(filename):
        raise HTTPException(status_code=400, detail="invalid audio name")
    target = await _resolve_audio_path(user["ns"], filename)
    if target is None or not target.is_file():
        raise HTTPException(status_code=404, detail="audio not found")
    mime_map = {
        ".mp3": "audio/mpeg",
        ".wav": "audio/wav",
        ".m4a": "audio/mp4",
        ".webm": "audio/webm",
        ".ogg": "audio/ogg",
    }
    media = mime_map.get(target.suffix.lower(), "application/octet-stream")
    if download == 1:
        return FileResponse(target, media_type=media, filename=target.name)
    return FileResponse(target, media_type=media)


@app.get("/api/gemini/models")
async def api_gemini_models(request: Request):
    require_user(request)
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="Missing server API key")
    async with httpx.AsyncClient(timeout=30.0) as client:
        r = await client.get(
            "https://generativelanguage.googleapis.com/v1beta/models",
            params={"key": GEMINI_API_KEY},
        )
        return Response(content=r.content, status_code=r.status_code, media_type="application/json")


@app.post("/api/gemini/generate")
async def api_gemini_generate(request: Request):
    user = require_user(request)
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="Missing server API key")
    data = await request.json()
    model_name = str((data or {}).get("modelName") or "").strip().removeprefix("models/")
    body = (data or {}).get("body")
    if not SAFE_MODEL_RE.match(model_name) or not isinstance(body, dict):
        raise HTTPException(status_code=400, detail="Invalid generate payload")

    audio_file = str((data or {}).get("audioFile") or "").strip()
    if audio_file:
        if not SAFE_AUDIO_RE.match(audio_file):
            raise HTTPException(status_code=400, detail="Invalid audioFile")
        target = await _resolve_audio_path(user["ns"], audio_file)
        if target is None or not target.is_file():
            raise HTTPException(status_code=404, detail="audioFile not found")
        raw_audio = await asyncio.to_thread(target.read_bytes)
        if len(raw_audio) < 100:
            raise HTTPException(status_code=400, detail="audioFile empty")
        if len(raw_audio) > 15 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="audio too large for inline scoring")
        mime_map = {
            ".mp3": "audio/mpeg",
            ".wav": "audio/wav",
            ".webm": "audio/webm",
            ".ogg": "audio/ogg",
            ".m4a": "audio/mp4",
        }
        ctype = mime_map.get(target.suffix.lower(), "audio/mpeg")
        contents = body.get("contents")
        if isinstance(contents, list) and contents and isinstance(contents[0], dict) and isinstance(contents[0].get("parts"), list):
            contents[0]["parts"].append({
                "inlineData": {
                    "mimeType": ctype,
                    "data": base64.b64encode(raw_audio).decode("ascii"),
                }
            })

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
    async with httpx.AsyncClient(timeout=120.0) as client:
        r = await client.post(url, params={"key": GEMINI_API_KEY}, json=body)
        return Response(content=r.content, status_code=r.status_code, media_type="application/json")


@app.websocket("/ws/live")
async def ws_live(websocket: WebSocket):
    user = verify_session(websocket.cookies.get(COOKIE_NAME))
    if not user:
        await websocket.close(code=1008, reason="Unauthorized")
        return
    if not GEMINI_API_KEY:
        await websocket.close(code=1011, reason="Missing server API key")
        return

    await websocket.accept()
    upstream_url = f"{GEMINI_LIVE_URL}?key={GEMINI_API_KEY}"
    try:
        async with websockets.connect(
            upstream_url,
            ping_interval=20,
            ping_timeout=20,
            max_size=16 * 1024 * 1024,
        ) as upstream:

            async def client_to_upstream():
                try:
                    while True:
                        msg = await websocket.receive()
                        if msg.get("type") == "websocket.disconnect":
                            break
                        if msg.get("text") is not None:
                            await upstream.send(msg["text"])
                        elif msg.get("bytes") is not None:
                            await upstream.send(msg["bytes"])
                except WebSocketDisconnect:
                    pass

            async def upstream_to_client():
                try:
                    async for message in upstream:
                        if isinstance(message, bytes):
                            await websocket.send_bytes(message)
                        else:
                            await websocket.send_text(message)
                except websockets.exceptions.ConnectionClosed:
                    pass

            t1 = asyncio.create_task(client_to_upstream())
            t2 = asyncio.create_task(upstream_to_client())
            _, pending = await asyncio.wait({t1, t2}, return_when=asyncio.FIRST_COMPLETED)
            for task in pending:
                task.cancel()
            await asyncio.gather(*pending, return_exceptions=True)
    except Exception:
        pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass


@app.get("/")
async def serve_index():
    return FileResponse(WEB_DIR / "index.html", headers={"Cache-Control": "no-store"})


app.mount("/", StaticFiles(directory=str(WEB_DIR)), name="static")
