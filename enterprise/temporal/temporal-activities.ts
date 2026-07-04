import { Context } from '@temporalio/activity';

export async function analyzeIncident(incidentId: string): Promise<any> {
  const { default: axios } = await import('axios');
  const response = await axios.post(`${process.env.API_ENDPOINT}/api/v1/incidents/${incidentId}/analyze`, {}, {
    headers: { Authorization: `Bearer ${process.env.API_KEY}` },
    timeout: 300000,
  });
  return response.data;
}

export async function runThreatDetection(incidentId: string): Promise<string> {
  const { default: axios } = await import('axios');
  const response = await axios.post(`${process.env.AI_SERVICE_ENDPOINT}/api/v1/threat/score`, { incidentId }, {
    headers: { 'X-API-Key': process.env.AI_API_KEY },
    timeout: 120000,
  });
  return response.data.threatLevel;
}

export async function escalateIncident(incidentId: string, reason: string): Promise<void> {
  const { default: axios } = await import('axios');
  await axios.post(`${process.env.API_ENDPOINT}/api/v1/incidents/${incidentId}/escalate`, { reason }, {
    headers: { Authorization: `Bearer ${process.env.API_KEY}` },
  });
}

export async function sendNotification(type: string, payload: any): Promise<void> {
  const { default: axios } = await import('axios');
  await axios.post(`${process.env.API_ENDPOINT}/api/v1/notifications/send`, { type, payload }, {
    headers: { Authorization: `Bearer ${process.env.API_KEY}` },
  });
}

export async function generateReport(incidentId: string): Promise<string> {
  const { default: axios } = await import('axios');
  const response = await axios.post(`${process.env.API_ENDPOINT}/api/v1/reports/generate`, { incidentId }, {
    headers: { Authorization: `Bearer ${process.env.API_KEY}` },
  });
  return response.data.reportId;
}

export async function collectOsintData(sourceId: string): Promise<void> {
  const { default: axios } = await import('axios');
  await axios.post(`${process.env.API_ENDPOINT}/api/v1/sources/${sourceId}/collect`, {}, {
    headers: { Authorization: `Bearer ${process.env.API_KEY}` },
  });
}

export async function classifyData(dataId: string): Promise<string> {
  const { default: axios } = await import('axios');
  const response = await axios.post(`${process.env.AI_SERVICE_ENDPOINT}/api/v1/classify`, { dataId }, {
    headers: { 'X-API-Key': process.env.AI_API_KEY },
  });
  return response.data.classification;
}

export async function extractEntities(dataId: string): Promise<any[]> {
  const { default: axios } = await import('axios');
  const response = await axios.post(`${process.env.AI_SERVICE_ENDPOINT}/api/v1/entities/extract`, { dataId }, {
    headers: { 'X-API-Key': process.env.AI_API_KEY },
  });
  return response.data.entities;
}

export async function analyzeSentiment(dataId: string): Promise<string> {
  const { default: axios } = await import('axios');
  const response = await axios.post(`${process.env.AI_SERVICE_ENDPOINT}/api/v1/sentiment`, { dataId }, {
    headers: { 'X-API-Key': process.env.AI_API_KEY },
  });
  return response.data.sentiment;
}

export async function scoreThreat(dataId: string): Promise<number> {
  const { default: axios } = await import('axios');
  const response = await axios.post(`${process.env.AI_SERVICE_ENDPOINT}/api/v1/threat/score`, { dataId }, {
    headers: { 'X-API-Key': process.env.AI_API_KEY },
  });
  return response.data.score;
}

export async function compensate_analyzeIncident(incidentId: string): Promise<void> {
  // Rollback analysis by marking it as failed
  const { default: axios } = await import('axios');
  await axios.post(`${process.env.API_ENDPOINT}/api/v1/incidents/${incidentId}/rollback`, {}, {
    headers: { Authorization: `Bearer ${process.env.API_KEY}` },
  });
}
