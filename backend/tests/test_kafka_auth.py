import ssl

import pytest

from app.core.config import settings
from app.kafka import producer
from app.workers import notification_worker


@pytest.mark.parametrize("protocol", ["SSL", "SASL_SSL"])
def test_notification_worker_adds_ssl_context_for_tls_protocols(monkeypatch, protocol):
    monkeypatch.setattr(settings, "kafka_security_protocol", protocol)
    monkeypatch.setattr(settings, "kafka_sasl_mechanism", "")

    config = notification_worker.kafka_auth_config()

    assert isinstance(config["ssl_context"], ssl.SSLContext)


def test_notification_worker_omits_ssl_context_for_plaintext(monkeypatch):
    monkeypatch.setattr(settings, "kafka_security_protocol", "PLAINTEXT")
    monkeypatch.setattr(settings, "kafka_sasl_mechanism", "")

    config = notification_worker.kafka_auth_config()

    assert "ssl_context" not in config


@pytest.mark.parametrize("protocol", ["SSL", "SASL_SSL"])
def test_producer_adds_ssl_context_for_tls_protocols(monkeypatch, protocol):
    captured = {}

    class FakeProducer:
        def __init__(self, **config):
            captured.update(config)

    monkeypatch.setattr(settings, "kafka_security_protocol", protocol)
    monkeypatch.setattr(settings, "kafka_sasl_mechanism", "")
    monkeypatch.setattr(producer, "AIOKafkaProducer", FakeProducer)

    producer.build_producer()

    assert isinstance(captured["ssl_context"], ssl.SSLContext)


def test_producer_omits_ssl_context_for_plaintext(monkeypatch):
    captured = {}

    class FakeProducer:
        def __init__(self, **config):
            captured.update(config)

    monkeypatch.setattr(settings, "kafka_security_protocol", "PLAINTEXT")
    monkeypatch.setattr(settings, "kafka_sasl_mechanism", "")
    monkeypatch.setattr(producer, "AIOKafkaProducer", FakeProducer)

    producer.build_producer()

    assert "ssl_context" not in captured
