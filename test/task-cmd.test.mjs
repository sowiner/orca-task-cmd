import assert from "node:assert/strict";
import test from "node:test";
import { commandName, parseArgs, parseTasks } from "../extensions/task-cmd.ts";

test("parseTasks reads task names and descriptions", () => {
  const raw = JSON.stringify({
    tasks: [
      { name: "tag", task: "tag", desc: "Create release tag" },
      { name: "dev:setup", task: "dev:setup", desc: "" },
      { desc: "no name" },
    ],
  });
  assert.deepEqual(parseTasks(raw), [
    { name: "tag", desc: "Create release tag" },
    { name: "dev:setup", desc: "" },
  ]);
  assert.deepEqual(parseTasks("not json"), []);
});

test("commandName turns Taskfile namespaces into slash-safe names", () => {
  assert.equal(commandName("tag"), "task-tag");
  assert.equal(commandName("dev:setup:clean"), "task-dev-setup-clean");
  assert.equal(commandName(":::"), "task-task");
});

test("parseArgs splits on whitespace and keeps quotes", () => {
  assert.deepEqual(parseArgs("--force 'two words' \"three words\""), [
    "--force",
    "two words",
    "three words",
  ]);
  assert.deepEqual(parseArgs("   "), []);
});
