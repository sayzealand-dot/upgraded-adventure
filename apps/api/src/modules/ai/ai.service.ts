import { Injectable, Logger, NotFoundException, ConflictException, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/database/prisma.service';
import { RealtimeGateway } from '../../common/realtime/realtime.gateway';

function severityToScore(severity: string | undefined): number {
  const map: Record<string, number> = { critical: 9, high: 7, medium: 5, low: 3, info: 1 };
  return severity ? map[severity.toLowerCase()] ?? 5 : 5;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly aiEndpoint: string;
  private readonly aiApiKey: string;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private realtimeGateway: RealtimeGateway,
  ) {
    this.aiEndpoint =
      this.configService.get<string>('AI_SERVICE_ENDPOINT') || 'http://localhost:8000/api/v1/incidents/analyze';
    this.aiApiKey = this.configService.get<string>('AI_API_KEY') || 'safetrack-ai-api-key';
  }

  async analyzeIncident(incidentId: string) {
    this.logger.log('Analysis started', { incidentId });

    const incident = await this.prisma.incident.findFirst({
      where: { id: incidentId, deletedAt: null },
    });
    if (!incident) throw new NotFoundException('Incident not found');

    const existing = await this.prisma.aiAnalysis.findUnique({
      where: { incidentId },
    });
    if (existing) throw new ConflictException('Incident already has an analysis');

    const result = await this.callAiService(incident);

    const analysis = await this.prisma.aiAnalysis.create({
      data: {
        incidentId: incident.id,
        summary: result.summary,
        entities: result.entities ?? [],
        threatScore: result.threatScore ?? 0,
        confidenceScore: result.confidenceScore ?? 0,
        classification: result.classification,
        sentiment: result.sentiment,
        geolocation: result.geolocation,
        timeline: result.timeline,
        duplicates: result.duplicates ?? [],
        relatedIncidents: result.relatedIncidents ?? [],
        rawAnalysis: result.rawAnalysis,
        modelVersion: result.modelVersion,
      },
    });

    this.logger.log('Analysis completed', {
      incidentId,
      analysisId: analysis.id,
      processingTimeMs: result.processingTimeMs,
      modelVersion: result.modelVersion,
      threatScore: result.threatScore,
    });

    this.realtimeGateway.emitToAll('ai.analysis.completed', {
      incidentId,
      analysisId: analysis.id,
      riskScore: result.threatScore,
      threatLevel: result.classification,
      completedAt: analysis.processedAt.toISOString(),
      processingTimeMs: result.processingTimeMs,
    });

    return analysis;
  }

  async batchAnalyze(incidentIds: string[]) {
    const results = [];
    for (const id of incidentIds) {
      try {
        const result = await this.analyzeIncident(id);
        results.push({ incidentId: id, status: 'success', analysis: result });
      } catch (error) {
        this.logger.error('Batch analysis failed', {
          incidentId: id,
          error: error.message,
          stack: error.stack,
        });
        results.push({ incidentId: id, status: 'failed', error: error.message });
      }
    }
    return results;
  }

  async getAnalysis(incidentId: string) {
    const analysis = await this.prisma.aiAnalysis.findUnique({
      where: { incidentId },
    });
    if (!analysis) throw new NotFoundException('Analysis not found for incident');
    return analysis;
  }

  async getRecommendations(incidentId: string) {
    const analysis = await this.getAnalysis(incidentId);
    const recommendations = [];

    if (analysis.threatScore >= 7) {
      recommendations.push({
        type: 'escalation',
        priority: 'high',
        description: 'Escalate incident to senior intelligence officer for immediate review',
      });
    }

    if (analysis.classification) {
      recommendations.push({
        type: 'classification',
        priority: 'medium',
        description: `Classified as ${analysis.classification} — assign to relevant analysis team`,
      });
    }

    if (analysis.duplicates?.length > 0) {
      recommendations.push({
        type: 'deduplication',
        priority: 'medium',
        description: `Merge with ${analysis.duplicates.length} duplicate incident(s)`,
      });
    }

    if (analysis.relatedIncidents?.length > 0) {
      recommendations.push({
        type: 'correlation',
        priority: 'low',
        description: `Correlated with ${analysis.relatedIncidents.length} related incident(s) — consider joint analysis`,
      });
    }

    return recommendations;
  }

  private async callAiService(incident: any, retries = 3): Promise<any> {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);

        const response = await fetch(this.aiEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': this.aiApiKey,
          },
          body: JSON.stringify({
            title: incident.title,
            description: incident.description,
            category: incident.category,
            location_lat: incident.latitude ?? null,
            location_lng: incident.longitude ?? null,
            region: incident.region ?? null,
            occurred_at: incident.incidentDate ?? null,
            source_type: incident.sourceType ?? null,
            tags: incident.tags ?? [],
            incident_id: incident.id,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeout);

        if (!response.ok) {
          throw new Error(`AI service returned ${response.status}`);
        }

        const raw = await response.json();
        return this.transformResponse(raw, incident);
      } catch (error) {
        this.logger.error(`AI service call attempt ${attempt}/${retries} failed`, {
          incidentId: incident.id,
          error: error.message,
          stack: error.stack,
        });
        if (attempt === retries) {
          throw new InternalServerErrorException('AI service is currently unavailable');
        }
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      }
    }
  }

  private transformResponse(raw: any, incident: any) {
    const explanation = raw.detection?.explanation;
    const category = raw.classification?.category;
    return {
      summary: explanation
        ?? (category ? `Incident classified as ${category}` : `Analysis of incident: ${incident.title}`),
      entities: [],
      threatScore: severityToScore(raw.severity_prediction?.severity),
      confidenceScore: raw.detection?.confidence
        ?? raw.classification?.confidence
        ?? 3.0,
      classification: category ?? null,
      sentiment: 'neutral',
      geolocation: null,
      timeline: raw.timeline ?? null,
      duplicates: raw.deduplication?.is_duplicate
        ? [raw.deduplication.duplicate_of].filter(Boolean)
        : [],
      relatedIncidents: (raw.correlation ?? []).map((c: any) => c.incident_id),
      rawAnalysis: raw,
      modelVersion: raw.model_used ?? 'safetrack-ai-v2',
      processingTimeMs: raw.processing_time_ms ?? 0,
    };
  }
}
