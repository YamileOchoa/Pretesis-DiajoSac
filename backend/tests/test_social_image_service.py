"""
Tests del afiche de las publicaciones (solo usa datos del producto).
Ejecutar:  pytest tests/test_social_image_service.py --noconftest
El test de renderizado real necesita Node + Chrome:  RENDER_TEST=1 pytest tests/test_social_image_service.py --noconftest
"""
import asyncio
import base64
import os
import struct
import sys
import types

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services import social_image_service as svc
from services.social_image_service import (
    SocialImageError,
    build_ad_content,
    build_tagline,
    feature_icon,
    fetch_product_image,
    render_post_image,
)

IMAGES_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "pdf", "images")


def make_product(**overrides):
    data = dict(
        name="Guante Multiflex Látex",
        description="Guante de poliéster con recubrimiento de látex. Ideal para trabajos de construcción.",
        characteristics=["Excelente agarre", "Alta resistencia", "Cómodos y flexibles", "Talla L"],
        image_url="https://res.cloudinary.com/demo/image/upload/v1/guante.png",
        brand=types.SimpleNamespace(name="STEELPRO"),
        category=types.SimpleNamespace(name="Protección de manos"),
    )
    data.update(overrides)
    return types.SimpleNamespace(**data)


def test_content_comes_only_from_product_data():
    content = build_ad_content(make_product())
    assert content["titulo"] == "Guante Multiflex Látex"
    assert content["brand"] == "STEELPRO"
    assert [f["text"] for f in content["features"]] == ["Excelente agarre", "Alta resistencia", "Cómodos y flexibles"]
    assert content["tagline"] == "Guante de poliéster con recubrimiento de látex"


def test_tagline_falls_back_to_category_when_description_is_long():
    long_description = "Este guante " + "muy resistente " * 10 + "es ideal."
    assert build_tagline(make_product(description=long_description)) == "Protección de manos"


def test_tagline_empty_without_description_or_category():
    assert build_tagline(make_product(description="", category=None)) == ""


def test_missing_brand_and_characteristics_do_not_break():
    content = build_ad_content(make_product(brand=None, characteristics=None))
    assert content["brand"] == ""
    assert content["features"] == []


def test_blank_characteristics_are_skipped_and_long_ones_shortened():
    long_text = "Fabricado con hilo de poliéster de 13 galgas con recubrimiento de látex rugoso en la palma"
    content = build_ad_content(make_product(characteristics=["", "  ", long_text]))
    assert len(content["features"]) == 1
    assert len(content["features"][0]["text"]) <= 42
    assert content["features"][0]["text"].endswith("…")


def test_feature_icon_by_keywords_and_fallback():
    assert feature_icon("Excelente agarre", 0) == "grip"
    assert feature_icon("Impermeable", 0) == "water"
    assert feature_icon("Cómodos y flexibles", 0) == "comfort"
    assert feature_icon("Talla L", 1) == "strong"


def test_icons_used_exist_in_node_script():
    script = open(os.path.join(os.path.dirname(IMAGES_DIR), "generate_post_image.js"), encoding="utf-8").read()
    icons = {name for name, _ in svc.ICON_RULES} | set(svc.FALLBACK_ICONS)
    missing = [name for name in icons if f"  {name}:" not in script]
    assert missing == []


def test_data_uri_detects_formats_and_rejects_unknown():
    png = b"\x89PNG\r\n\x1a\n" + b"0" * 10
    assert svc._to_data_uri(png).startswith("data:image/png;base64,")
    assert svc._to_data_uri(b"\xff\xd8\xff" + b"0").startswith("data:image/jpeg;base64,")
    assert svc._to_data_uri(b"<svg></svg>") is None
    assert svc._to_data_uri(None) is None


def test_fetch_rejects_hosts_that_are_not_allowed():
    assert asyncio.run(fetch_product_image("https://evil.example.com/a.png")) is None
    assert asyncio.run(fetch_product_image("http://res.cloudinary.com/a.png")) is None
    assert asyncio.run(fetch_product_image(None)) is None


def test_render_requires_product_name():
    with pytest.raises(SocialImageError):
        asyncio.run(render_post_image({"titulo": ""}))


@pytest.mark.skipif(os.getenv("RENDER_TEST") != "1", reason="Requiere Node y Chrome (RENDER_TEST=1)")
def test_real_render_returns_1080x1080_png():
    with open(os.path.join(IMAGES_DIR, "guantes.png"), "rb") as f:
        photo = f.read()
    data = asyncio.run(render_post_image(build_ad_content(make_product()), photo))
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    width, height = struct.unpack(">II", data[16:24])
    assert (width, height) == (1080, 1080)