export const yes = (value) => [true, 1, "1", "true"].includes(value);

// Local validators keep the repository's prop contract without another dependency.
export const formPropType = (type) => (props, key, component) => {
  const value = props[key];
  if (value == null) return null;
  const valid = type === "answer"
    ? ["string", "number", "object"].includes(typeof value)
    : typeof value === type;
  return valid ? null : new TypeError(`${component}: invalid ${key}`);
};

function questionPathError(message, path, questionId) {
  return Object.assign(new Error(message), { path: [...path], questionId });
}

// Same forward-only conditional path as PortalFormRules::path on the server.
export function questionPath(definition, answers) {
  const questions = definition.questions;
  const path = [];
  for (let index = 0; index < questions.length; index++) {
    const question = questions[index];
    path.push(question.id);
    const value = answers[question.id];
    const selected = value?.selected ?? (Array.isArray(value) ? value : [value]);
    const targets = new Set();
    for (const rule of definition.conditions) {
      if (String(rule.source_element_id) !== question.id || !selected.includes(rule.choice_value)) continue;
      if (rule.condition_type === "end_form") {
        targets.add(questions.length);
        continue;
      }
      const target = rule.condition_type === "jump_to_section"
        ? questions.find((q) => q.config.section === rule.target_section)?.id
        : rule.target_element_id;
      const next = questions.findIndex((q) => q.id === target);
      if (next <= index) throw questionPathError("Invalid saved conditional path. Please contact your administrator.", path, question.id);
      targets.add(next);
    }
    if (targets.size > 1) throw questionPathError("These choices have conflicting saved conditions. Please choose a single destination.", path, question.id);
    if (targets.size) index = [...targets][0] - 1;
  }
  return path;
}

// Memory only. An uncertain request retains its immutable payload and UUID.
export function createSubmissionAttempt(uuid = () => crypto.randomUUID()) {
  let payload = null;
  let inFlight = false;
  return {
    begin(values) {
      if (inFlight) return null;
      payload ??= structuredClone({ attempt_id: uuid(), ...values });
      inFlight = true;
      return structuredClone(payload);
    },
    finish(outcome) {
      inFlight = false;
      if (outcome === "success" || outcome === "rejected") payload = null;
    },
  };
}
