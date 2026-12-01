require("dotenv").config();

const config = require("../config");
const { createKeyedSerialRunner } = require("../lib/createKeyedSerialRunner");
const { exportForRecord } = require("../services/tallyExportService");
const { createGatewayClient } = require("./gatewayClient");
const { runAgentLoop } = require("./agentLoop");

// Entry point for normal (non-setup) runs: this is what the Windows service invokes.
function startAgent() {
  const runExportForRecord = createKeyedSerialRunner((recordId) =>
    exportForRecord(config.tally, recordId),
  );

  return runAgentLoop({
    gatewayClient: createGatewayClient(config.gateway),
    runExport: runExportForRecord,
    retryDelayMs: config.gateway.retryDelayMs,
  });
}

module.exports = { startAgent };
