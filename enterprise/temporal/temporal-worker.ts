import { Worker } from '@temporalio/worker';
import * as activities from './temporal-activities';

async function run() {
  const worker = await Worker.create({
    workflowsPath: require.resolve('./temporal-workflows'),
    activities,
    taskQueue: 'safetrack-task-queue',
    namespace: 'safetrack-default',
    maxConcurrentActivityTaskExecutions: 10,
    maxConcurrentWorkflowTaskExecutions: 5,
  });

  await worker.run();
}

run().catch((err) => {
  console.error('Temporal worker failed:', err);
  process.exit(1);
});
