import test from "node:test";
import assert from "node:assert/strict";
import { validateBuildEnvironment } from "../config/buildEnvironment.js";
import { loginErrorMessage } from "../src/utils/loginError.js";
const valid = { VITE_API_URL: "https://api.example.com/api", VITE_GOOGLE_CLIENT_ID: "test-client" };
for (const value of [undefined, "", "bad", "http://api.example.com/api", "https://localhost/api", "https://localhost./api", "https://127.0.0.1/api", "https://127.1/api", "https://[::1]/api", "https://[::ffff:127.0.0.1]/api"]) {
  test(`reject unsafe API URL: ${value}`, () => assert.throws(() => validateBuildEnvironment({ ...valid, VITE_API_URL: value })));
}
test("require Google client ID", () => assert.throws(() => validateBuildEnvironment({ ...valid, VITE_GOOGLE_CLIENT_ID: " " })));
test("accept explicit HTTPS configuration", () => assert.doesNotThrow(() => validateBuildEnvironment(valid)));
test("network failure is distinct from account denial", () => {
  assert.match(loginErrorMessage({}), /Hindi makakonekta/);
  const message = "Access denied for this user. (Please Contact Engagia Team)";
  assert.equal(loginErrorMessage({ response: { data: { message } } }), message);
});
test("hide HTML and internal server diagnostics", () => {
  for (const data of ["<html>Server error</html>", { message: "SQL error with internal details" }]) {
    assert.equal(loginErrorMessage({ response: { data } }), "Google Sign-In failed. Please try again.");
  }
});