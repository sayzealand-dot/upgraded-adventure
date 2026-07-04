import { proxyActivities, sleep, ApplicationFailure, defineQuery, setHandler, condition } from '@temporalio/workflow';
import type * as activities from './temporal-activities';

const { analyzeIncident, sendNotification, escalateIncident, generateReport, collectOsintData, runThreatDetection } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 hour',
  retry: {
    maximumAttempts: 3,
    initialInterval: '10 seconds',
    backoffCoefficient: 2,
  },
});

export const getIncidentStatus = defineQuery<string>('getIncidentStatus');

// Incident Processing Workflow
export async function incidentProcessingWorkflow(incidentId: string): Promise<string> {
  let status = 'PROCESSING';
  setHandler(getIncidentStatus, () => status);

  try {
    await analyzeIncident(incidentId);
    status = 'ANALYZED';

    const threatLevel = await runThreatDetection(incidentId);
    status = 'THREAT_ASSESSED';

    if (threatLevel === 'CRITICAL') {
      await escalateIncident(incidentId, 'CRITICAL');
      await sendNotification('emergency', { incidentId, threatLevel });
      status = 'ESCALATED';
    }

    await generateReport(incidentId);
    status = 'COMPLETED';

    return status;
  } catch (error) {
    status = 'FAILED';
    await sendNotification('error', { incidentId, error: String(error) });
    throw ApplicationFailure.create({ message: `Incident processing failed: ${error.message}` });
  }
}

// AI Analysis Pipeline Workflow
export async function aiAnalysisPipelineWorkflow(dataId: string, analysisTypes: string[]): Promise<any> {
  const results: Record<string, any> = {};

  for (const analysisType of analysisTypes) {
    try {
      switch (analysisType) {
        case 'classification':
          results.classification = await proxyActivities<typeof activities>({
            startToCloseTimeout: '30 minutes',
          }).classifyData(dataId);
          break;
        case 'entity_extraction':
          results.entities = await proxyActivities<typeof activities>({
            startToCloseTimeout: '20 minutes',
          }).extractEntities(dataId);
          break;
        case 'sentiment':
          results.sentiment = await proxyActivities<typeof activities>({
            startToCloseTimeout: '10 minutes',
          }).analyzeSentiment(dataId);
          break;
        case 'threat_scoring':
          results.threatScore = await proxyActivities<typeof activities>({
            startToCloseTimeout: '15 minutes',
          }).scoreThreat(dataId);
          break;
      }
    } catch (error) {
      results[analysisType] = { error: error.message };
    }
  }

  return results;
}

// Notification Workflow with human approval
export async function notificationWorkflow(recipientIds: string[], message: string, requireApproval: boolean = false): Promise<void> {
  if (requireApproval) {
    const approved = await condition(
      () => Promise.resolve(false),
      '1 hour'
    );

    if (!approved) {
      await sendNotification('timeout', { recipientIds, message });
      throw ApplicationFailure.create({ message: 'Notification approval timeout' });
    }
  }

  for (const recipientId of recipientIds) {
    await sendNotification('message', { recipientId, message });
    await sleep(1000);
  }
}

// Scheduled Data Collection Workflow
export async function scheduledCollectionWorkflow(sourceIds: string[]): Promise<void> {
  for (const sourceId of sourceIds) {
    try {
      await collectOsintData(sourceId);
      await sleep(5000);
    } catch (error) {
      await sendNotification('error', { sourceId, error: error.message });
    }
  }
}

// Human Approval Workflow
export async function humanApprovalWorkflow(requestId: string, approvers: string[], timeout: string = '24h'): Promise<boolean> {
  await sendNotification('approval_required', { requestId, approvers });

  let approved = false;
  const deadline = Date.now() + parseDuration(timeout);

  while (Date.now() < deadline) {
    const result = await condition(
      () => Promise.resolve(approved),
      '10 minutes'
    );

    if (result) {
      await sendNotification('approved', { requestId, approvedBy: 'system' });
      return true;
    }
  }

  await sendNotification('rejected', { requestId, reason: 'timeout' });
  return false;
}

// Compensation / Saga Workflow
export async function multiStepProcessWorkflow(steps: Array<{ name: string; compensate: boolean }>): Promise<void> {
  const completedSteps: string[] = [];

  for (const step of steps) {
    try {
      await proxyActivities<typeof activities>({
        startToCloseTimeout: '5 minutes',
      })[step.name]();
      completedSteps.push(step.name);
    } catch (error) {
      // Rollback completed steps
      for (const completedStep of completedSteps.reverse()) {
        if (step.compensate) {
          await proxyActivities<typeof activities>({
            startToCloseTimeout: '5 minutes',
          })[`compensate_${completedStep}`]();
        }
      }
      throw ApplicationFailure.create({ message: `Process failed at step ${step.name}: ${error.message}` });
    }
  }
}

function parseDuration(duration: string): number {
  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) return 86400000;
  const value = parseInt(match[1]);
  const unit = match[2];
  const multipliers: Record<string, number> = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return value * (multipliers[unit] || 86400000);
}
