from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.exporter.otlp.proto.grpc.trace_exporter import OTLPSpanExporter
from typing import Optional

from config.settings import Settings


tracer_provider: Optional[TracerProvider] = None


def setup_tracing(settings: Optional[Settings] = None) -> Optional[TracerProvider]:
    global tracer_provider
    if settings is None:
        from config.settings import get_settings
        settings = get_settings()

    try:
        provider = TracerProvider()
        otlp_exporter = OTLPSpanExporter(endpoint=settings.otel_endpoint, insecure=True)
        processor = BatchSpanProcessor(otlp_exporter)
        provider.add_span_processor(processor)
        trace.set_tracer_provider(provider)
        tracer_provider = provider
        return provider
    except Exception:
        provider = TracerProvider()
        trace.set_tracer_provider(provider)
        tracer_provider = provider
        return provider


def get_tracer(name: str = "safetrack-ai") -> trace.Tracer:
    return trace.get_tracer(name)
