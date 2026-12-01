const { spawn } = require("node:child_process");
const fs = require("node:fs/promises");
const { setTimeout: sleep } = require("node:timers/promises");
const { TallyExportTimeoutError } = require("../errors/tallyExportErrors");
const { isValidRecordId } = require("../lib/isValidRecordId");

function buildCommandArguments({ loadCode, functionName }, recordId) {
  return [
    "/NOGUI",
    `/LOAD:${loadCode}`,
    `/ACTION:CALL:${functionName}:${recordId}`,
  ];
}

async function removeStaleOutputFile(outputFilePath) {
  // A file left over from a previous run would otherwise be mistaken for fresh output.
  await fs.rm(outputFilePath, { force: true });
}

function launchTally(executablePath, commandArguments) {
  return new Promise((resolve, reject) => {
    const childProcess = spawn(executablePath, commandArguments, {
      stdio: "ignore",
      windowsHide: true,
    });

    childProcess.once("error", reject);
    childProcess.once("spawn", () => {
      childProcess.removeListener("error", reject);
      // An unhandled 'error' event after launch would crash the whole agent.
      childProcess.on("error", (error) =>
        console.error("Tally process error:", error.message),
      );
      resolve(childProcess);
    });
  });
}

function terminateIfStillRunning(childProcess) {
  const hasExited =
    childProcess.exitCode !== null || childProcess.signalCode !== null;
  if (!hasExited) {
    childProcess.kill();
  }
}

async function readFileOrNull(filePath) {
  try {
    return await fs.readFile(filePath);
  } catch (error) {
    // ENOENT: not written yet. EBUSY: Tally still holds the file. Both resolve on a later poll.
    if (error.code === "ENOENT" || error.code === "EBUSY") {
      return null;
    }
    throw error;
  }
}

function decodeText(buffer, fallbackEncoding) {
  const hasUtf16Bom = buffer[0] === 0xff && buffer[1] === 0xfe;
  // Without a BOM, UTF-16 text still shows as a zero byte after each ASCII character.
  const looksUtf16WithoutBom =
    !hasUtf16Bom && buffer.length >= 2 && buffer[0] !== 0 && buffer[1] === 0;
  const text = buffer.toString(
    hasUtf16Bom || looksUtf16WithoutBom ? "utf16le" : fallbackEncoding,
  );
  return text.replace(/^\uFEFF/, "");
}

function parseJsonContainer(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch (error) {
    return { problem: `not valid JSON (${error.message})` };
  }
  // A bare number or string can be a half-written file that happens to parse.
  if (typeof value !== "object" || value === null) {
    return { problem: "valid JSON but not an object or array" };
  }
  return { value };
}

// Completion is inferred from the file itself: it exists and holds complete, valid JSON.
async function waitForJsonOutput({
  outputFilePath,
  outputEncoding,
  pollIntervalMs,
  timeoutMs,
}) {
  const deadline = Date.now() + timeoutMs;
  let lastObservation = "the output file was never checked";

  while (Date.now() < deadline) {
    const buffer = await readFileOrNull(outputFilePath);

    if (buffer === null) {
      lastObservation = "the output file does not exist";
    } else if (buffer.length === 0) {
      lastObservation = "the output file exists but is empty";
    } else {
      const { value, problem } = parseJsonContainer(
        decodeText(buffer, outputEncoding),
      );
      if (value !== undefined) {
        return value;
      }
      lastObservation = `the output file (${buffer.length} bytes) is ${problem}`;
    }

    await sleep(pollIntervalMs);
  }

  throw new TallyExportTimeoutError(
    `Tally output not ready within ${timeoutMs}ms: ${lastObservation} (${outputFilePath})`,
  );
}

async function exportForRecord(tallyConfig, recordId) {
  if (!isValidRecordId(recordId)) {
    throw new Error("Refusing to run Tally with an invalid record id");
  }

  console.log(`Starting Tally export for id="${recordId}"`);
  await removeStaleOutputFile(tallyConfig.outputFilePath);
  const tallyProcess = await launchTally(
    tallyConfig.executablePath,
    buildCommandArguments(tallyConfig, recordId),
  );

  try {
    return await waitForJsonOutput(tallyConfig);
  } finally {
    // A hung or lingering tally.exe would block every later run.
    terminateIfStillRunning(tallyProcess);
  }
}

module.exports = { exportForRecord };
