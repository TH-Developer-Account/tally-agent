require('dotenv').config();
const config = require('./config');
const { createKeyedSerialRunner } = require('./lib/createKeyedSerialRunner');
const { exportForRecord } = require('./services/tallyExportService');
const { createGatewayClient } = require('./agent/gatewayClient');
const { runAgentLoop } = require('./agent/agentLoop');

const runExportForRecord = createKeyedSerialRunner((recordId) =>
  exportForRecord(config.tally, recordId)
);

runAgentLoop({
  gatewayClient: createGatewayClient(config.gateway),
  runExport: runExportForRecord,
  retryDelayMs: config.gateway.retryDelayMs,
});