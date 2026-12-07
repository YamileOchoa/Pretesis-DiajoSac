"""
Tests unitarios del parseo de la respuesta de la IA (sin red ni base de datos).
Ejecutar:  pytest tests/test_social_ai_service.py --noconftest
"""
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

os.environ.setdefault("DATABASE_URL", "postgresql://u:p@localhost:5432/x")

from services.social_ai_service import normalize_hashtags, parse_ai_response


def test_parse_valid_json():
    data = parse_ai_response('{"title": "Casco", "description": "Protege", "hashtags": ["seguridad", "#EPP"]}')
    assert data["title"] == "Casco"
    assert data["hashtags"] == ["#seguridad", "#EPP"]


def test_parse_json_inside_markdown_fence():
    fence = "`" * 3
    text = fence + 'json\n{"title": "T", "description": "D", "hashtags": []}\n' + fence
    assert parse_ai_response(text)["title"] == "T"


def test_parse_invalid_json_raises():
    with pytest.raises(ValueError):
        parse_ai_response("esto no es json")


def test_parse_incomplete_raises():
    with pytest.raises(ValueError):
        parse_ai_response('{"title": "", "description": "D", "hashtags": []}')


def test_title_is_trimmed_to_80():
    data = parse_ai_response('{"title": "%s", "description": "D", "hashtags": []}' % ("a" * 200))
    assert len(data["title"]) == 80


def test_hashtags_dedup_clean_and_limit():
    tags = normalize_hashtags(["#EPP", "epp", "con espacio", "#a!b"] + [f"t{i}" for i in range(20)])
    assert tags[0] == "#EPP"
    assert "#conespacio" in tags
    assert "#ab" in tags
    assert len(tags) == 10