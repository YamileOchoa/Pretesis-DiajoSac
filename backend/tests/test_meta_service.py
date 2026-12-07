"""
Tests unitarios del servicio de Meta (sin red ni base de datos).
Ejecutar:  pytest tests/test_meta_service.py --noconftest
"""
import asyncio
import os
import sys

import httpx
import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services import meta_service
from services.meta_service import MetaPublishError


@pytest.fixture(autouse=True)
def meta_env(monkeypatch):
    monkeypatch.setenv("META_PAGE_ID", "111")
    monkeypatch.setenv("META_PAGE_ACCESS_TOKEN", "token")
    monkeypatch.setenv("META_IG_USER_ID", "222")
    monkeypatch.setenv("META_PUBLISH_DRY_RUN", "false")
    monkeypatch.setattr(meta_service, "POLL_INTERVAL_SECONDS", 0)
    yield
    meta_service._TRANSPORT = None


def use_transport(handler):
    calls = []

    def wrapped(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        return handler(request)

    meta_service._TRANSPORT = httpx.MockTransport(wrapped)
    return calls


def test_to_jpeg_url_cloudinary():
    url = "https://res.cloudinary.com/demo/image/upload/v1/casco.png"
    assert meta_service.to_jpeg_url(url) == "https://res.cloudinary.com/demo/image/upload/f_jpg,q_auto/v1/casco.png"


def test_to_jpeg_url_other_host_unchanged():
    url = "https://example.com/casco.png"
    assert meta_service.to_jpeg_url(url) == url


def test_build_caption_and_limit():
    caption = meta_service.build_caption("Título", "Descripción", ["#a", "#b"])
    assert caption == "Título\n\nDescripción\n\n#a #b"
    long = meta_service.build_caption("T", "x" * 3000, None, limit=2200)
    assert len(long) == 2200


def test_facebook_text_post_uses_feed():
    calls = use_transport(lambda r: httpx.Response(200, json={"id": "111_999"}))
    post_id = asyncio.run(meta_service.publish_to_facebook("hola"))
    assert post_id == "111_999"
    assert calls[0].url.path.endswith("/111/feed")


def test_facebook_photo_post_uses_photos():
    calls = use_transport(lambda r: httpx.Response(200, json={"id": "p1", "post_id": "111_888"}))
    post_id = asyncio.run(meta_service.publish_to_facebook("hola", "https://x.com/a.jpg"))
    assert post_id == "111_888"
    assert calls[0].url.path.endswith("/111/photos")


def test_instagram_full_flow():
    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path.endswith("/222/media"):
            return httpx.Response(200, json={"id": "c1"})
        if path.endswith("/c1"):
            return httpx.Response(200, json={"status_code": "FINISHED"})
        if path.endswith("/222/media_publish"):
            return httpx.Response(200, json={"id": "ig_777"})
        return httpx.Response(404, json={})

    calls = use_transport(handler)
    post_id = asyncio.run(meta_service.publish_to_instagram("caption", "https://x.com/a.jpg"))
    assert post_id == "ig_777"
    assert [c.url.path.split("/")[-1] for c in calls] == ["media", "c1", "media_publish"]


def test_instagram_waits_until_finished():
    states = iter(["IN_PROGRESS", "IN_PROGRESS", "FINISHED"])

    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path.endswith("/222/media"):
            return httpx.Response(200, json={"id": "c1"})
        if path.endswith("/c1"):
            return httpx.Response(200, json={"status_code": next(states)})
        return httpx.Response(200, json={"id": "ig_1"})

    use_transport(handler)
    assert asyncio.run(meta_service.publish_to_instagram("c", "https://x.com/a.jpg")) == "ig_1"


def test_instagram_container_error():
    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path.endswith("/222/media"):
            return httpx.Response(200, json={"id": "c1"})
        return httpx.Response(200, json={"status_code": "ERROR"})

    use_transport(handler)
    with pytest.raises(MetaPublishError):
        asyncio.run(meta_service.publish_to_instagram("c", "https://x.com/a.jpg"))


def test_instagram_requires_image():
    with pytest.raises(MetaPublishError) as exc:
        asyncio.run(meta_service.publish_to_instagram("c", None))
    assert "imagen" in exc.value.message


def test_expired_token_error_is_translated():
    use_transport(lambda r: httpx.Response(400, json={"error": {"code": 190, "message": "Invalid OAuth"}}))
    with pytest.raises(MetaPublishError) as exc:
        asyncio.run(meta_service.publish_to_facebook("hola"))
    assert exc.value.code == 190
    assert "token" in exc.value.message.lower()


def test_network_error_is_wrapped():
    def handler(request):
        raise httpx.ConnectError("boom")

    use_transport(handler)
    with pytest.raises(MetaPublishError):
        asyncio.run(meta_service.publish_to_facebook("hola"))


def test_dry_run_does_not_call_meta(monkeypatch):
    monkeypatch.setenv("META_PUBLISH_DRY_RUN", "true")
    calls = use_transport(lambda r: httpx.Response(500))
    assert asyncio.run(meta_service.publish_to_facebook("x")).startswith("dry_fb_")
    assert asyncio.run(meta_service.publish_to_instagram("x", "https://x.com/a.jpg")).startswith("dry_ig_")
    assert calls == []


def test_status_reports_configuration(monkeypatch):
    monkeypatch.delenv("META_IG_USER_ID")
    status = meta_service.get_status()
    assert status["facebook_configured"] is True
    assert status["instagram_configured"] is False