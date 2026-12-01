const fs = require("node:fs");
const path = require("node:path");

// Mirrors the gateway's own MIN_API_KEY_LENGTH so a bad key is caught here, on the
// machine where it's typed, instead of surfacing later as a confusing auth failure.
const MIN_API_KEY_LENGTH = 16;

function validateNonEmpty(value) {
  return value.trim() === "" ? "This value cannot be empty." : null;
}

function validateApiKey(value) {
  return value.trim().length < MIN_API_KEY_LENGTH
    ? `Must be at least ${MIN_API_KEY_LENGTH} characters.`
    : null;
}

function validateExistingFile(value) {
  return fs.existsSync(value) ? null : `No file found at "${value}".`;
}

function validateOutputPath(value) {
  const parentDirectory = path.dirname(value);
  return fs.existsSync(parentDirectory)
    ? null
    : `Folder "${parentDirectory}" does not exist.`;
}

// The single source of truth for what the setup wizard asks: add a field here and
// both the prompt and the written .env pick it up, with nothing to keep in sync.
const PROMPT_FIELDS = [
  {
    envName: "AGENT_API_KEY",
    question: "Agent API key (from the gateway's agent registry)",
    validate: validateApiKey,
  },
  {
    envName: "TALLY_EXECUTABLE_PATH",
    question: "Full path to tally.exe on this machine",
    validate: validateExistingFile,
  },
  {
    envName: "TALLY_LOAD_CODE",
    question: "Tally TDL load code",
    validate: validateNonEmpty,
  },
  {
    envName: "TALLY_OUTPUT_FILE_PATH",
    question: "Full path where Tally should write its export JSON",
    validate: validateOutputPath,
  },
];

module.exports = { PROMPT_FIELDS };
