import test from "node:test";
import assert from "node:assert/strict";
import { createSubmissionAttempt, questionPath, yes } from "../src/utils/portalForms.js";

test("synchronous duplicate guard, immutable retry and deliberate new attempt", () => {
  let id = 0;
  const attempt = createSubmissionAttempt(() => `attempt-${++id}`);
  const values = { answers: { name: "Original" }, definition_revision: "v1" };
  const first = attempt.begin(values);
  assert.equal(attempt.begin(values), null);
  values.answers.name = "Changed";
  attempt.finish("uncertain");
  assert.deepEqual(attempt.begin(values), first);
  attempt.finish("success");
  assert.equal(attempt.begin(values).attempt_id, "attempt-2");
});

test("definite validation rejection unlocks corrected answers", () => {
  const attempt = createSubmissionAttempt(() => "id");
  attempt.begin({ answers: { name: "" } });
  attempt.finish("rejected");
  assert.equal(attempt.begin({ answers: { name: "Corrected" } }).answers.name, "Corrected");
});

const definition = {
  questions: ["1", "2", "3"].map((id) => ({ id, config: {} })),
  conditions: [{ source_element_id: "1", choice_value: "Skip", target_element_id: "3", condition_type: "jump_to_question" }],
};
test("configured jump excludes skipped required questions", () => {
  assert.deepEqual(questionPath(definition, { 1: { selected: ["Skip"] } }), ["1", "3"]);
  assert.deepEqual(questionPath(definition, {}), ["1", "2", "3"]);
});
test("configured end and invalid backward jump", () => {
  const end = structuredClone(definition); end.conditions[0].condition_type = "end_form";
  assert.deepEqual(questionPath(end, { 1: { selected: ["Skip"] } }), ["1"]);
  const invalid = structuredClone(definition); invalid.conditions[0].target_element_id = "1";
  assert.throws(() => questionPath(invalid, { 1: { selected: ["Skip"] } }), /Invalid saved/);
});
test("conflicting destinations reject rather than guessing", () => {
  const conflict = structuredClone(definition);
  conflict.conditions.push({ ...conflict.conditions[0], choice_value: "End", condition_type: "end_form" });
  assert.throws(() => questionPath(conflict, { 1: { selected: ["Skip", "End"] } }), /conflicting/);
});
test("a conflict retains its editable source and recovers after changing the answer", () => {
  const conflict = structuredClone(definition);
  conflict.conditions.push({ ...conflict.conditions[0], choice_value: "End", condition_type: "end_form" });
  assert.throws(() => questionPath(conflict, { 1: { selected: ["Skip", "End"] } }), (error) => {
    assert.match(error.message, /conflicting/);
    assert.deepEqual(error.path, ["1"]);
    assert.equal(error.questionId, "1");
    return true;
  });
  assert.deepEqual(questionPath(conflict, { 1: { selected: ["Skip"] } }), ["1", "3"]);
  assert.deepEqual(questionPath(conflict, { 1: { selected: ["End"] } }), ["1"]);
  assert.deepEqual(questionPath(conflict, { 1: { selected: [] } }), ["1", "2", "3"]);
});
test("a later conflict retains the reachable prefix without exposing skipped or undecided questions", () => {
  const later = {
    questions: ["1", "2", "3", "4", "5"].map((id) => ({ id, config: {} })),
    conditions: [
      definition.conditions[0],
      { source_element_id: "3", choice_value: "Review", target_element_id: "4", condition_type: "jump_to_question" },
      { source_element_id: "3", choice_value: "Finish", condition_type: "end_form" },
    ],
  };
  assert.throws(() => questionPath(later, { 1: { selected: ["Skip"] }, 3: { selected: ["Review", "Finish"] } }), (error) => {
    assert.deepEqual(error.path, ["1", "3"]);
    assert.equal(error.questionId, "3");
    return true;
  });
  assert.deepEqual(questionPath(later, { 1: { selected: ["Skip"] }, 3: { selected: ["Review"] } }), ["1", "3", "4", "5"]);
});
test("invalid saved destinations retain their source while remaining rejected", () => {
  for (const target of ["1", "missing"]) {
    const invalid = structuredClone(definition);
    invalid.conditions[0].target_element_id = target;
    assert.throws(() => questionPath(invalid, { 1: { selected: ["Skip"] } }), (error) => {
      assert.match(error.message, /Invalid saved/);
      assert.deepEqual(error.path, ["1"]);
      assert.equal(error.questionId, "1");
      return true;
    });
    assert.deepEqual(questionPath(invalid, { 1: { selected: [] } }), ["1", "2", "3"]);
  }
});
test("multiple selected choices with the same destination remain valid", () => {
  const same = structuredClone(definition);
  same.conditions.push({ ...same.conditions[0], choice_value: "Also skip" });
  assert.deepEqual(questionPath(same, { 1: { selected: ["Skip", "Also skip"] } }), ["1", "3"]);
});
test("legacy boolean flags are normalized consistently", () => {
  for (const value of [true, "true", 1, "1"]) assert.equal(yes(value), true);
  for (const value of [false, "false", 0, "0", null]) assert.equal(yes(value), false);
});
