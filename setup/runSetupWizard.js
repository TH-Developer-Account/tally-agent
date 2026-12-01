const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline/promises");
const { PROMPT_FIELDS } = require("./promptFields");

const ENV_FILE_NAME = ".env";

function buildEnvFileContents(values) {
  return `${Object.entries(values)
    .map(([envName, value]) => `${envName}=${value}`)
    .join("\n")}\n`;
}

async function promptForField(rl, field) {
  for (;;) {
    const answer = (await rl.question(`${field.question}: `)).trim();
    const validationError = field.validate(answer);
    if (!validationError) {
      return answer;
    }
    console.log(`  ${validationError} Please try again.`);
  }
}

async function confirmOverwrite(rl, envFilePath) {
  const answer = await rl.question(
    `${envFilePath} already exists. Overwrite it? (y/N): `,
  );
  return answer.trim().toLowerCase() === "y";
}

// Writes .env into the current directory rather than next to the exe's own bundled
// code, since that's what both dotenv and the NSSM service (started with this folder
// as its working directory) will actually read from.
async function runSetupWizard() {
  const envFilePath = path.join(process.cwd(), ENV_FILE_NAME);
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    if (
      fs.existsSync(envFilePath) &&
      !(await confirmOverwrite(rl, envFilePath))
    ) {
      console.log("Setup cancelled.");
      return;
    }

    console.log("\nTally agent setup — enter the values for this machine.\n");

    const values = {};
    for (const field of PROMPT_FIELDS) {
      values[field.envName] = await promptForField(rl, field);
    }

    fs.writeFileSync(envFilePath, buildEnvFileContents(values));
    console.log(`\nSaved configuration to ${envFilePath}.`);
  } finally {
    rl.close();
  }
}

module.exports = { runSetupWizard };
