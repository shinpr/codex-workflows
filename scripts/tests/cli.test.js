const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { afterEach, test } = require("node:test");
const { version: PACKAGE_VERSION } = require("../../package.json");

const REPOSITORY_ROOT = path.resolve(__dirname, "../..");
const CLI_PATH = path.resolve(__dirname, "../../bin/cli.js");
const temporaryDirectories = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

function makeTemporaryDirectory(name) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), `${name}-`));
  temporaryDirectories.push(directory);
  return directory;
}

function runCli(args, options = {}) {
  const cwd = options.cwd ?? makeTemporaryDirectory("codex-workflows-cwd");
  const home = options.home ?? makeTemporaryDirectory("codex-workflows-home");
  const env = { ...process.env, HOME: home };

  if (options.codexHome) env.CODEX_HOME = options.codexHome;
  else delete env.CODEX_HOME;

  return spawnSync(process.execPath, [options.cliPath ?? CLI_PATH, ...args], {
    cwd,
    env,
    encoding: "utf8",
  });
}

function runOk(args, options) {
  const result = runCli(args, options);
  assert.equal(result.status, 0, `${args.join(" ")}: ${result.stderr}`);
  return result.stdout;
}

function reportedPaths(output, action) {
  return output.split("\n")
    .filter(line => action.test(line))
    .flatMap(line => line.match(/[\w.-]+\/[\w./-]+/g) ?? []);
}

function assertReported(output, entry, action) {
  const paths = reportedPaths(output, action);
  assert.ok(paths.includes(entry), `Expected ${action} for ${entry}, got: ${paths.join(", ")}`);
}

function readTree(root) {
  return Object.fromEntries(fs.readdirSync(root, { recursive: true }).map(relativePath => {
    const file = path.join(root, relativePath);
    return [relativePath, fs.statSync(file).isDirectory() ? null : fs.readFileSync(file, "utf8")];
  }));
}

function sha256(content) {
  return crypto.createHash("sha256").update(content).digest("hex");
}

function writeFiles(root, files) {
  for (const [relativePath, content] of Object.entries(files)) {
    const filePath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  }
}

function createPackageFixture({ version, files, changes }) {
  const sourceDir = makeTemporaryDirectory("codex-workflows-package");
  const cliPath = path.join(sourceDir, "bin/cli.js");
  fs.mkdirSync(path.dirname(cliPath), { recursive: true });
  fs.copyFileSync(CLI_PATH, cliPath);
  fs.writeFileSync(
    path.join(sourceDir, "package.json"),
    `${JSON.stringify({ name: "codex-workflows-test", version }, null, 2)}\n`
  );
  fs.writeFileSync(
    path.join(sourceDir, "bin/update-history.json"),
    `${JSON.stringify({ changes }, null, 2)}\n`
  );
  writeFiles(sourceDir, files);
  return { cliPath };
}

function writeInstalledFixture({ cwd, version, files, scope = "project" }) {
  writeFiles(cwd, files);
  const hashes = Object.fromEntries(
    Object.entries(files).map(([file, content]) => [file, sha256(content)])
  );
  fs.writeFileSync(
    path.join(cwd, ".codex-workflows-manifest.json"),
    `${JSON.stringify({ version, installedAt: new Date().toISOString(), scope, files: hashes }, null, 2)}\n`
  );
}

test("custom agents declare required skills by name", () => {
  const agentsDirectory = path.join(REPOSITORY_ROOT, ".codex/agents");
  const agentFiles = fs.readdirSync(agentsDirectory).filter(file => file.endsWith(".toml"));

  assert.ok(agentFiles.length > 0, "No custom agents found");
  for (const agentFile of agentFiles) {
    const agentPath = path.join(agentsDirectory, agentFile);
    const content = fs.readFileSync(agentPath, "utf8");
    const required = content.split(/^## Required Skills\b.*$/m)[1]?.split(/^## /m)[0];
    const declaration = required?.match(/^[^:\n]*:\s*(`.+)$/m);

    assert.ok(declaration, `${agentFile} must declare its Required Skills by name`);
    assert.doesNotMatch(content, /\[\[skills\.config\]\]/, agentFile);
    assert.doesNotMatch(content, /\.agents\/skills\//, agentFile);

    const skillNames = [...declaration[1].matchAll(/`([^`\n]+)`/g)].map(match => match[1]);
    assert.ok(skillNames.length > 0, `${agentFile} must name at least one required skill`);
    for (const skillName of skillNames) {
      assert.equal(
        fs.existsSync(path.join(REPOSITORY_ROOT, ".agents/skills", skillName, "SKILL.md")),
        true,
        `${agentFile} references unknown skill ${skillName}`
      );
    }
  }
});

test("--version reports the package version", () => {
  assert.equal(runOk(["--version"]).trim(), PACKAGE_VERSION);
});

test("default install and uninstall leave the project's own config intact", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  writeFiles(cwd, { ".codex/config.toml": 'model = "custom"\n' });
  const original = readTree(cwd);

  runOk(["install"], { cwd });
  assert.equal(fs.existsSync(path.join(cwd, ".agents/skills/coding-rules/SKILL.md")), true);
  assert.equal(fs.existsSync(path.join(cwd, ".agents/skills/recipe-build/SKILL.md")), true);
  assert.equal(fs.existsSync(path.join(cwd, ".codex/agents/solver.toml")), true);
  assert.equal(fs.existsSync(path.join(cwd, ".codex-workflows-manifest.json")), true);
  assert.equal(fs.readFileSync(path.join(cwd, ".codex/config.toml"), "utf8"), original[".codex/config.toml"]);

  runOk(["uninstall"], { cwd });
  assert.deepEqual(readTree(cwd), original);
});

test("user install and uninstall manage only package files in CODEX_HOME", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const codexHome = makeTemporaryDirectory("codex-workflows-codex-home");
  writeFiles(codexHome, { "skills/personal/SKILL.md": "personal skill\n" });
  const original = readTree(codexHome);

  runOk(["install", "--user"], { cwd, codexHome });
  assert.equal(fs.existsSync(path.join(codexHome, "skills/coding-rules/SKILL.md")), true);
  assert.equal(fs.existsSync(path.join(codexHome, "agents/solver.toml")), true);
  assert.deepEqual(fs.readdirSync(cwd), []);

  const manifest = JSON.parse(
    fs.readFileSync(path.join(codexHome, ".codex-workflows-manifest.json"), "utf8")
  );
  assert.equal(manifest.scope, "user");
  assert.equal(Object.hasOwn(manifest.files, "skills/coding-rules/SKILL.md"), true);
  assert.equal(Object.hasOwn(manifest.files, "agents/solver.toml"), true);
  assert.equal(Object.hasOwn(manifest.files, "skills/personal/SKILL.md"), false);

  runOk(["uninstall", "--user"], { cwd, codexHome });
  assert.deepEqual(readTree(codexHome), original);
  assert.deepEqual(fs.readdirSync(cwd), []);
});

test("guidance-only installs the eight skills with their supporting files and no agents", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const skills = path.join(cwd, ".agents/skills");
  const expectedSkills = [
    "ai-development-guide", "coding-rules", "documentation-criteria",
    "implementation-approach", "integration-e2e-testing", "llm-friendly-context",
    "reviewee-judgment", "testing",
  ];

  runOk(["install", "--guidance-only"], { cwd });
  assert.deepEqual(fs.readdirSync(skills).sort(), expectedSkills);
  assert.equal(fs.existsSync(path.join(cwd, ".codex/agents")), false);
  for (const name of expectedSkills) {
    assert.equal(fs.existsSync(path.join(skills, name, "SKILL.md")), true);
    assert.equal(fs.existsSync(path.join(skills, name, "agents/openai.yaml")), true);
  }
  assert.equal(fs.existsSync(path.join(skills, "coding-rules/references/security-checks.md")), true);
});

test("update --user keeps guidance only until --full restores recipes and agents in CODEX_HOME", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const codexHome = makeTemporaryDirectory("codex-workflows-codex-home");
  const guide = path.join(codexHome, "skills/testing/SKILL.md");
  const recipe = path.join(codexHome, "skills/recipe-build/SKILL.md");
  runOk(["install", "--user", "--guidance-only"], { cwd, codexHome });
  assert.equal(fs.existsSync(path.join(codexHome, "agents")), false);
  assert.equal(fs.existsSync(recipe), false);
  fs.unlinkSync(guide);

  runOk(["update", "--user"], { cwd, codexHome });
  assert.equal(
    fs.readFileSync(guide, "utf8"),
    fs.readFileSync(path.join(REPOSITORY_ROOT, ".agents/skills/testing/SKILL.md"), "utf8")
  );
  assert.equal(fs.existsSync(path.join(codexHome, "agents")), false);
  assert.equal(fs.existsSync(recipe), false);
  assert.deepEqual(fs.readdirSync(cwd), []);

  runOk(["update", "--user", "--full"], { cwd, codexHome });
  for (const [installed, source] of [
    [recipe, ".agents/skills/recipe-build/SKILL.md"],
    [path.join(codexHome, "agents/solver.toml"), ".codex/agents/solver.toml"],
  ]) {
    const expected = fs.readFileSync(path.join(REPOSITORY_ROOT, source), "utf8");
    assert.equal(fs.readFileSync(installed, "utf8"), expected, installed);
  }
  assert.deepEqual(fs.readdirSync(cwd), []);
});

test("switches a legacy full installation in both directions and preserves local edits", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const run = (...args) => runOk(args, { cwd });
  const guide = ".agents/skills/testing/SKILL.md";
  const agent = ".codex/agents/solver.toml";
  const recipe = ".agents/skills/recipe-build/SKILL.md";
  writeInstalledFixture({ cwd, version: "1.9.0", files: { [guide]: "guide", [agent]: "agent" } });
  fs.writeFileSync(path.join(cwd, guide), "my guide");
  fs.writeFileSync(path.join(cwd, agent), "my agent");
  run("update");
  assert.match(run("status"), /Profile:\s+full/);
  assert.equal(fs.existsSync(path.join(cwd, recipe)), true);
  const beforePreview = readTree(cwd);
  assertReported(run("update", "--guidance-only", "--dry-run"), recipe, /remov/i);
  assert.deepEqual(readTree(cwd), beforePreview);

  run("update", "--guidance-only");
  assert.equal(fs.existsSync(path.join(cwd, recipe)), false);
  assert.equal(fs.existsSync(path.join(cwd, agent)), false);
  const backup = path.join(cwd, ".codex-workflows-preserved", PACKAGE_VERSION, agent);
  assert.equal(fs.readFileSync(backup, "utf8"), "my agent");
  assert.equal(fs.readFileSync(path.join(cwd, guide), "utf8"), "my guide");
  assert.match(run("status"), /Profile:\s+guidance-only/);
  run("update");
  assert.equal(fs.existsSync(path.join(cwd, recipe)), false);

  run("update", "--full");
  assert.match(run("status"), /Profile:\s+full/);
  assert.equal(fs.existsSync(path.join(cwd, recipe)), true);
  run("update");
  assert.equal(fs.existsSync(path.join(cwd, recipe)), true);
  assert.equal(fs.existsSync(path.join(cwd, agent)), true);
  assert.equal(fs.readFileSync(path.join(cwd, guide), "utf8"), "my guide");
});

test("switching to guidance preserves files with no legacy install hashes", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const guide = ".agents/skills/testing/SKILL.md";
  const agent = ".codex/agents/solver.toml";
  const files = { [guide]: "local guide", [agent]: "local agent" };
  writeFiles(cwd, files);
  fs.writeFileSync(path.join(cwd, ".codex-workflows-manifest.json"),
    JSON.stringify({ version: PACKAGE_VERSION, files: Object.keys(files) }));

  runOk(["update", "--guidance-only"], { cwd });
  assert.equal(fs.readFileSync(path.join(cwd, guide), "utf8"), "local guide");
  const backup = path.join(cwd, ".codex-workflows-preserved", PACKAGE_VERSION, agent);
  assert.equal(fs.readFileSync(backup, "utf8"), "local agent");
});

test("legacy cleanup skips personal files excluded by the previous or next profile", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const guide = ".agents/skills/testing/SKILL.md";
  writeInstalledFixture({ cwd, version: "1.0.0", files: { [guide]: "original" } });

  for (const [version, flags, operation] of [
    ["2.0.0", ["--guidance-only"], { type: "delete", path: ".codex/agents/old.toml" }],
    ["3.0.0", [], {
      type: "move", from: ".agents/skills/recipe-old/SKILL.md", to: ".agents/skills/recipe-new/SKILL.md",
    }],
    ["4.0.0", ["--full"], { type: "delete", path: ".codex/agents/other.toml" }],
  ]) {
    const personal = path.join(cwd, operation.path ?? operation.from);
    fs.mkdirSync(path.dirname(personal), { recursive: true });
    fs.writeFileSync(personal, "personal");
    const { cliPath } = createPackageFixture({
      version,
      files: { [guide]: version },
      changes: [{ version, operations: [operation] }],
    });

    runOk(["update", ...flags], { cwd, cliPath });
    assert.equal(fs.readFileSync(path.join(cwd, guide), "utf8"), version);
    assert.equal(fs.readFileSync(personal, "utf8"), "personal");
  }
});

test("rejects conflicting update profiles", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  writeInstalledFixture({ cwd, version: "1.9.0", files: {} });
  const original = readTree(cwd);

  const result = runCli(["update", "--guidance-only", "--full"], { cwd });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /(?<![\w-])--guidance-only(?![\w-])/);
  assert.match(result.stderr, /(?<![\w-])--full(?![\w-])/);
  assert.deepEqual(readTree(cwd), original);
});

test("uses ~/.codex when CODEX_HOME is not set", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const home = makeTemporaryDirectory("codex-workflows-home");

  runOk(["install", "--user"], { cwd, home });
  assert.equal(
    fs.existsSync(path.join(home, ".codex/skills/coding-rules/SKILL.md")),
    true
  );
  assert.equal(fs.existsSync(path.join(home, ".codex/agents/solver.toml")), true);
});

test("fails before writing when a user-scoped file conflicts", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const codexHome = makeTemporaryDirectory("codex-workflows-codex-home");
  writeFiles(codexHome, { "agents/solver.toml": "user-owned content\n" });
  const original = readTree(codexHome);

  const result = runCli(["install", "--user"], { cwd, codexHome });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /conflict|overwrit/i);
  assert.match(result.stderr, /agents\/solver\.toml/);
  assert.deepEqual(readTree(codexHome), original);
  assert.deepEqual(fs.readdirSync(cwd), []);
});

test("updates and reports status for a user-scoped installation", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const codexHome = makeTemporaryDirectory("codex-workflows-codex-home");
  runOk(["install", "--user"], { cwd, codexHome });

  const modifiedAgent = path.join(codexHome, "agents/solver.toml");
  const edited = fs.readFileSync(modifiedAgent, "utf8") + "\n# personal override\n";
  fs.writeFileSync(modifiedAgent, edited);

  const update = runOk(["update", "--user"], { cwd, codexHome });
  assertReported(update, "agents/solver.toml", /preserv/i);
  assert.equal(fs.readFileSync(modifiedAgent, "utf8"), edited);
  assert.match(runOk(["status", "--user"], { cwd, codexHome }), /Scope:\s+user/);
});

test("local edits follow a move chain in release order across skipped versions", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const oldPath = ".agents/skills/example/old.md";
  const middlePath = ".agents/skills/example/middle.md";
  const newPath = ".agents/skills/example/new.md";
  const { cliPath } = createPackageFixture({
    version: "3.0.0",
    files: { [newPath]: "package v3\n" },
    changes: [
      { version: "3.0.0", operations: [{ type: "move", from: middlePath, to: newPath }] },
      { version: "2.0.0", operations: [{ type: "move", from: oldPath, to: middlePath }] },
    ],
  });
  writeInstalledFixture({ cwd, version: "1.0.0", files: { [oldPath]: "package v1\n" } });
  fs.writeFileSync(path.join(cwd, oldPath), "personal edit\n");

  const report = runOk(["update"], { cwd, cliPath });

  assertReported(report, newPath, /preserv/i);
  assert.equal(fs.existsSync(path.join(cwd, oldPath)), false, oldPath);
  assert.equal(fs.existsSync(path.join(cwd, middlePath)), false, middlePath);
  assert.equal(fs.readFileSync(path.join(cwd, newPath), "utf8"), "personal edit\n");
  const manifest = JSON.parse(
    fs.readFileSync(path.join(cwd, ".codex-workflows-manifest.json"), "utf8")
  );
  assert.deepEqual(manifest.files, { [newPath]: sha256("package v3\n") });
});

test("moves install the new versions and back up only untracked legacy content", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const dir = ".agents/skills/example";
  const tracked = dir + "/tracked.md";
  const personal = dir + "/personal.md";
  const missing = dir + "/missing.md";
  const { cliPath } = createPackageFixture({
    version: "2.0.0",
    files: {
      [dir + "/updated.md"]: "updated\n",
      [dir + "/replacement.md"]: "replacement\n",
      [dir + "/added.md"]: "added\n",
    },
    changes: [{
      version: "2.0.0",
      operations: [
        { type: "move", from: tracked, to: dir + "/updated.md" },
        { type: "move", from: personal, to: dir + "/replacement.md" },
        { type: "move", from: missing, to: dir + "/added.md" },
      ],
    }],
  });
  writeInstalledFixture({ cwd, version: "1.0.0", files: { [tracked]: "original\n" } });
  fs.writeFileSync(path.join(cwd, personal), "unknown legacy content\n");

  runOk(["update"], { cwd, cliPath });

  assert.deepEqual(readTree(path.join(cwd, dir)), {
    "updated.md": "updated\n",
    "replacement.md": "replacement\n",
    "added.md": "added\n",
  });
  assert.deepEqual(readTree(path.join(cwd, ".codex-workflows-preserved/2.0.0", dir)), {
    "personal.md": "unknown legacy content\n",
  });
});

test("maps project history paths to user-scoped installation paths", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const codexHome = makeTemporaryDirectory("codex-workflows-codex-home");
  const sourceOldPath = ".agents/skills/example/old.md";
  const sourceNewPath = ".agents/skills/example/new.md";
  const installedOldPath = "skills/example/old.md";
  const installedNewPath = "skills/example/new.md";
  const { cliPath } = createPackageFixture({
    version: "2.0.0",
    files: { [sourceNewPath]: "package v2\n" },
    changes: [
      {
        version: "2.0.0",
        operations: [{ type: "move", from: sourceOldPath, to: sourceNewPath }],
      },
    ],
  });
  writeInstalledFixture({
    cwd: codexHome,
    scope: "user",
    version: "1.0.0",
    files: { [installedOldPath]: "package v1\n" },
  });
  fs.writeFileSync(path.join(codexHome, installedOldPath), "personal edit\n");

  runOk(["update", "--user"], { cwd, codexHome, cliPath });

  assert.equal(fs.existsSync(path.join(codexHome, installedOldPath)), false);
  assert.equal(fs.readFileSync(path.join(codexHome, installedNewPath), "utf8"), "personal edit\n");
  assert.deepEqual(fs.readdirSync(cwd), []);
});

test("removes retired managed files and automatically installs additions without touching unrelated files", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const deletedPath = ".codex/agents/retired.toml";
  const addedPath = ".codex/agents/new.toml";
  const unrelatedPath = ".codex/agents/personal.toml";
  const { cliPath } = createPackageFixture({
    version: "2.0.0",
    files: { [addedPath]: "new agent\n" },
    changes: [
      {
        version: "2.0.0",
        operations: [{ type: "delete", path: deletedPath }],
      },
    ],
  });
  writeInstalledFixture({ cwd, version: "1.0.0", files: { [deletedPath]: "retired agent\n" } });
  fs.writeFileSync(path.join(cwd, unrelatedPath), "personal agent\n");

  runOk(["update"], { cwd, cliPath });

  assert.equal(fs.existsSync(path.join(cwd, deletedPath)), false);
  assert.equal(fs.readFileSync(path.join(cwd, addedPath), "utf8"), "new agent\n");
  assert.equal(fs.readFileSync(path.join(cwd, unrelatedPath), "utf8"), "personal agent\n");
});

test("reports a move destination conflict before changing installed files", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const oldPath = ".agents/skills/example/old.md";
  const newPath = ".agents/skills/example/new.md";
  const { cliPath } = createPackageFixture({
    version: "2.0.0",
    files: { [newPath]: "package v2\n" },
    changes: [
      { version: "2.0.0", operations: [{ type: "move", from: oldPath, to: newPath }] },
    ],
  });
  writeInstalledFixture({ cwd, version: "1.0.0", files: { [oldPath]: "package v1\n" } });
  fs.writeFileSync(path.join(cwd, newPath), "personal file\n");
  const original = readTree(cwd);

  const result = runCli(["update"], { cwd, cliPath });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /conflict|already exists/i);
  assert.ok(result.stderr.includes(newPath), result.stderr);
  assert.deepEqual(readTree(cwd), original);
});

test("rejects unsupported options instead of ignoring them", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");

  const result = runCli(["install", "--global"], { cwd });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /unknown|unsupported|invalid/i);
  assert.match(result.stderr, /(?<![\w-])--global(?![\w-])/);
  assert.deepEqual(fs.readdirSync(cwd), []);
});

test("update previews and removes only directories left empty by retirement", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const skills = ".agents/skills";
  const edited = skills + "/edited/SKILL.md";
  const retired = {
    [skills + "/retired/SKILL.md"]: "retired\n",
    [skills + "/retired/references/notes.md"]: "notes\n",
    [skills + "/retired/agents/openai.yaml"]: "config\n",
    [skills + "/shared/SKILL.md"]: "shared\n",
    [skills + "/shared/references/notes.md"]: "notes\n",
    [edited]: "original\n",
  };
  const kept = { [skills + "/kept/SKILL.md"]: "kept\n" };
  const { cliPath } = createPackageFixture({
    version: "2.0.0",
    files: kept,
    changes: [{
      version: "2.0.0",
      operations: Object.keys(retired).map(path => ({ type: "delete", path })),
    }],
  });
  writeInstalledFixture({ cwd, version: "1.0.0", files: { ...retired, ...kept } });
  fs.writeFileSync(path.join(cwd, edited), "locally edited\n");
  fs.writeFileSync(path.join(cwd, skills, "shared/my-notes.md"), "mine\n");
  const original = readTree(cwd);

  const preview = runOk(["update", "--dry-run"], { cwd, cliPath });

  assert.deepEqual(readTree(cwd), original);
  const previewed = reportedPaths(preview, /remov/i).filter(entry => entry.endsWith("/"));

  runOk(["update"], { cwd, cliPath });

  assert.deepEqual(readTree(path.join(cwd, skills)), {
    kept: null,
    "kept/SKILL.md": "kept\n",
    shared: null,
    "shared/my-notes.md": "mine\n",
  });
  const backup = path.join(cwd, ".codex-workflows-preserved/2.0.0", edited);
  assert.equal(fs.readFileSync(backup, "utf8"), "locally edited\n");

  const removed = Object.keys(original)
    .filter(entry => original[entry] === null && !fs.existsSync(path.join(cwd, entry)))
    .map(entry => entry + "/");
  assert.deepEqual(previewed.sort(), removed.sort());
});

test("uninstall keeps locally modified and user-added files in place", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const modifiedPath = ".agents/skills/example/SKILL.md";
  const siblingPath = ".agents/skills/example/references/notes.md";
  const userPath = ".agents/skills/personal/SKILL.md";
  writeInstalledFixture({
    cwd,
    version: "1.0.0",
    files: { [modifiedPath]: "original\n", [siblingPath]: "notes\n" },
  });
  fs.writeFileSync(path.join(cwd, modifiedPath), "locally edited\n");
  fs.mkdirSync(path.dirname(path.join(cwd, userPath)), { recursive: true });
  fs.writeFileSync(path.join(cwd, userPath), "mine\n");

  const report = runOk(["uninstall"], { cwd });

  assertReported(report, modifiedPath, /kept/i);
  assert.equal(fs.readFileSync(path.join(cwd, modifiedPath), "utf8"), "locally edited\n");
  assert.equal(fs.readFileSync(path.join(cwd, userPath), "utf8"), "mine\n");
  assert.equal(fs.existsSync(path.join(cwd, ".agents/skills/example/references")), false);
  assert.equal(fs.existsSync(path.join(cwd, ".codex-workflows-preserved")), false);
  assert.equal(fs.existsSync(path.join(cwd, ".codex-workflows-manifest.json")), false);
});

test("uninstall dry run reports removals without changing files", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");
  const managedPath = ".agents/skills/example/SKILL.md";
  writeInstalledFixture({ cwd, version: "1.0.0", files: { [managedPath]: "original\n" } });
  const original = readTree(cwd);

  const preview = runOk(["uninstall", "--dry-run"], { cwd });

  assert.match(preview, /dry[ -]run/i);
  assertReported(preview, ".agents/skills/example/", /remov/i);
  assert.deepEqual(readTree(cwd), original);
});

test("uninstall fails when nothing is installed", () => {
  const cwd = makeTemporaryDirectory("codex-workflows-project");

  const result = runCli(["uninstall"], { cwd });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /not installed/);
});
