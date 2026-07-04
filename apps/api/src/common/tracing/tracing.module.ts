import { Global, Module, OnApplicationShutdown } from '@nestjs/common';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-otlp-grpc';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-node';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import type { SpanExporter } from '@opentelemetry/sdk-trace';
import { TracingLogger } from './tracing.logger';

@Global()
@Module({
  providers: [
    {
      provide: NodeSDK,
      useFactory: () => {
        const otelSDK = new NodeSDK({
          spanProcessors: [
            new BatchSpanProcessor(
              new OTLPTraceExporter({
                url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'grpc://otel-collector:4317',
              }) as unknown as SpanExporter,
            ),
          ],
          instrumentations: [
            getNodeAutoInstrumentations({
              '@opentelemetry/instrumentation-http': {
                enabled: true,
                requestHook: (span, request) => {
                  if (request.method) {
                    span.setAttribute('http.method', request.method);
                  }
                  if ('url' in request) {
                    span.setAttribute('http.url', (request as { url: string }).url);
                  }
                },
              },
              '@opentelemetry/instrumentation-express': {
                enabled: true,
              },
              '@opentelemetry/instrumentation-nestjs-core': {
                enabled: true,
              },
              '@opentelemetry/instrumentation-grpc': {
                enabled: true,
              },
              '@opentelemetry/instrumentation-ioredis': {
                enabled: true,
              },
              '@opentelemetry/instrumentation-pg': {
                enabled: true,
              },
              '@opentelemetry/instrumentation-amqplib': {
                enabled: true,
              },
              '@opentelemetry/instrumentation-dns': {
                enabled: false,
              },
              '@opentelemetry/instrumentation-net': {
                enabled: false,
              },
              '@opentelemetry/instrumentation-fs': {
                enabled: false,
                requireParentSpan: true,
              },
            }),
          ],
          resource: resourceFromAttributes({
            [SemanticResourceAttributes.SERVICE_NAME]: 'safetrack-api',
            [SemanticResourceAttributes.SERVICE_VERSION]: process.env.npm_package_version || '1.0.0',
            'deployment.environment': process.env.NODE_ENV || 'development',
          }),
        });

        try {
          otelSDK.start();
        } catch (error) {
          console.error('Failed to start OpenTelemetry SDK', error);
        }

        return otelSDK;
      },
    },
    TracingLogger,
  ],
  exports: [TracingLogger],
})
export class TracingModule implements OnApplicationShutdown {
  constructor(private readonly otelSDK: NodeSDK) {}

  async onApplicationShutdown(_signal?: string): Promise<void> {
    try {
      await this.otelSDK.shutdown();
      console.error('OpenTelemetry SDK shut down gracefully');
    } catch (error) {
      console.error('Error shutting down OpenTelemetry SDK', error);
    }
  }
}
