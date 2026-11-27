const { setTimeout: sleep } = require('node:timers/promises');
const { isEmptyJsonResult } = require('../lib/isEmptyJsonResult');

function buildJobResult(data) {
  return isEmptyJsonResult(data) ? { status: 'not_found' } : { status: 'success', data };
}

async function reportJobResult(gatewayClient, jobId, result) {
  try {
    await gatewayClient.postJobResult(jobId, result);
  } catch (error) {
    console.error(`Could not report result for job ${jobId}:`, error.message);
  }
}

async function handleJob({ job, gatewayClient, runExport }) {
  console.log(`Job ${job.jobId} received`);
  try {
    const data = await runExport(job.recordId);
    await reportJobResult(gatewayClient, job.jobId, buildJobResult(data));
    console.log(`Job ${job.jobId} completed`);
  } catch (error) {
    console.error(`Job ${job.jobId} failed:`, error);
    await reportJobResult(gatewayClient, job.jobId, { status: 'error', message: error.message });
  }
}

async function runAgentLoop({ gatewayClient, runExport, retryDelayMs }) {
  console.log('Agent started, waiting for jobs');

  for (;;) {
    try {
      const job = await gatewayClient.fetchNextJob();
      if (job) {
        // Deliberately not awaited: the loop keeps polling so queued jobs reach the runner together.
        handleJob({ job, gatewayClient, runExport });
      }
    } catch (error) {
      console.error('Polling the gateway failed:', error.message);
      await sleep(retryDelayMs);
    }
  }
}

module.exports = { runAgentLoop };