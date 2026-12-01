// This file is the packaged exe's single entry point, so it has to decide which of
// the two things the exe can do: run the long-poll agent loop (the default, and what
// the Windows service invokes), or walk through first-time setup (`--setup`).
const isSetupMode = process.argv.includes("--setup");

if (isSetupMode) {
  const { runSetupWizard } = require("./setup/runSetupWizard");
  runSetupWizard().catch((error) => {
    console.error("Setup failed:", error.message);
    process.exitCode = 1;
  });
} else {
  const { startAgent } = require("./agent/startAgent");
  startAgent();
}
