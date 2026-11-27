function createGatewayClient({ baseUrl, agentApiKey, requestTimeoutMs }) {
  const authenticationHeaders = { 'x-api-key': agentApiKey };

  async function fetchNextJob() {
    const response = await fetch(`${baseUrl}/agent/jobs/next`, {
      headers: authenticationHeaders,
      signal: AbortSignal.timeout(requestTimeoutMs),
    });

    if (response.status === 204) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`Gateway poll failed with status ${response.status}`);
    }
    return response.json();
  }

  async function postJobResult(jobId, result) {
    const response = await fetch(`${baseUrl}/agent/jobs/${jobId}/result`, {
      method: 'POST',
      headers: { ...authenticationHeaders, 'content-type': 'application/json' },
      body: JSON.stringify(result),
      signal: AbortSignal.timeout(requestTimeoutMs),
    });

    if (!response.ok) {
      throw new Error(`Gateway rejected result for job ${jobId}: ${response.status}`);
    }
  }

  return { fetchNextJob, postJobResult };
}

module.exports = { createGatewayClient };