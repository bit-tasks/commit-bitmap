import * as core from "@actions/core";
import { DefaultArtifactClient } from "@actions/artifact";
import run from "./scripts/commit-bitmap";

async function uploadBitLog() {
  try {
    const { getExecOutput } = await import("@actions/exec");
    const output = await getExecOutput("bit", ["globals", "--json"], { silent: true });
    const globals = JSON.parse(output.stdout);
    const logFile = globals["Log file"];
    if (!logFile) return;
    const fs = await import("fs");
    if (!fs.existsSync(logFile)) return;
    const path = await import("path");
    const artifact = new DefaultArtifactClient();
    await artifact.uploadArtifact(
      "bit-debug-log-commit-bitmap",
      [logFile],
      path.dirname(logFile),
      { retentionDays: 5 }
    );
    core.info(`Uploaded Bit log: ${logFile}`);
  } catch (e) {
    core.warning(`Failed to upload Bit log: ${(e as Error).message}`);
  }
}

const shouldUploadLog = core.getInput("upload-bit-log") === "true";

async function main() {
  const wsDir: string = core.getInput("ws-dir") || process.env.WSDIR || "./";
  const skipPush: boolean =
    core.getInput("skip-push") === "true" ? true : false;
  const skipCI: boolean = core.getInput("skip-ci") === "false" ? false : true;

  const gitUserName = process.env.GIT_USER_NAME;
  if (!gitUserName) {
    throw new Error("Git user name not found");
  }

  const gitUserEmail = process.env.GIT_USER_EMAIL;
  if (!gitUserEmail) {
    throw new Error("Git user email token not found");
  }

  await run(skipPush, skipCI, gitUserName, gitUserEmail, wsDir);
}

main()
  .catch((error) => core.setFailed((error as Error).message))
  .finally(async () => {
    if (shouldUploadLog) await uploadBitLog();
  });
