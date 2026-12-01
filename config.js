// Every dealer machine talks to the same gateway, so this is a default rather than
// something the install wizard needs to ask about on each machine.
const DEFAULT_GATEWAY_BASE_URL = "https://thcmconnect.tatahitachi.co.in/tally";

function readRequiredVariable(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function readVariableWithDefault(name, fallback) {
  const value = process.env[name];
  return value ? value : fallback;
}

function readNumberVariable(name, fallback) {
  const value = process.env[name];
  return value ? Number(value) : fallback;
}

const config = {
  gateway: {
    baseUrl: readVariableWithDefault(
      "GATEWAY_BASE_URL",
      DEFAULT_GATEWAY_BASE_URL,
    ).replace(/\/+$/, ""),
    agentApiKey: readRequiredVariable("AGENT_API_KEY"),
    // Must exceed the gateway's long-poll wait (20 s), or every idle poll aborts.
    requestTimeoutMs: readNumberVariable("GATEWAY_REQUEST_TIMEOUT_MS", 30000),
    retryDelayMs: readNumberVariable("GATEWAY_RETRY_DELAY_MS", 5000),
  },
  tally: {
    executablePath: readRequiredVariable("TALLY_EXECUTABLE_PATH"),
    loadCode: readRequiredVariable("TALLY_LOAD_CODE"),
    functionName: process.env.TALLY_FUNCTION_NAME ?? "ExportLedgers",
    outputFilePath: readRequiredVariable("TALLY_OUTPUT_FILE_PATH"),
    // Used only when the file has no UTF-16 byte order mark.
    outputEncoding: process.env.TALLY_OUTPUT_ENCODING ?? "utf8",
    // The gateway's JOB_TIMEOUT_MS must stay at least 2x this plus slack.
    timeoutMs: readNumberVariable("TALLY_EXPORT_TIMEOUT_MS", 20000),
    pollIntervalMs: readNumberVariable("TALLY_POLL_INTERVAL_MS", 500),
  },
};

module.exports = config;
