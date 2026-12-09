import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Box, Button, CircularProgress, Stack, Typography } from "@mui/material";
import axios from "../../utils/axiosInstance";
import { createSubmissionAttempt, formPropType, questionPath } from "../../utils/portalForms";
import QuestionField from "./QuestionField";
import SignatureField from "./SignatureField";

function ManualFormScreen({ code }) {
  const [definition, setDefinition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [signatures, setSignatures] = useState({});
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [revoked, setRevoked] = useState(false);
  const [accessUncertain, setAccessUncertain] = useState(false);
  const [definitionChanged, setDefinitionChanged] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [responseNumber, setResponseNumber] = useState(0);
  const attempt = useRef(null);
  if (attempt.current === null) attempt.current = createSubmissionAttempt();
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setDefinition(null); setMessage("");
    axios.get(`/portal-forms/${code}.json`, { signal: controller.signal, timeout: 15000 }).then(({ data }) => {
      if (controller.signal.aborted) return;
      if (!data.success) throw new Error(data.message);
      setDefinition(data.data);
      setDefinitionChanged(false); setRevoked(false); setAccessUncertain(false);
      setAnswers((previous) => Object.fromEntries(Object.entries(previous).filter(([id]) => data.data.questions.some((q) => q.id === id))));
    }).catch((error) => {
      if (controller.signal.aborted) return;
      if (error.response?.status === 403) setRevoked(true);
      setMessage(error.response?.data?.message || "Could not load this form. Please try again.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [code, refresh]);

  useEffect(() => {
    if (!definition) return;
    let controller;
    let stopped = false;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      controller?.abort();
      const current = new AbortController(); controller = current;
      try {
        const { data } = await axios.get(`/portal-forms/${code}/access.json`, { signal: current.signal, timeout: 15000 });
        if (stopped || current.signal.aborted) return;
        if (!data.success) throw new Error(data.message);
        setAccessUncertain(false);
      } catch (error) {
        if (stopped || current.signal.aborted) return;
        if (error.response?.status === 403) { setRevoked(true); setAccessUncertain(false); }
        else setAccessUncertain(true);
      }
    };
    const timer = setInterval(check, 15000);
    window.addEventListener("focus", check); window.addEventListener("online", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true; controller?.abort(); clearInterval(timer);
      window.removeEventListener("focus", check); window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [code, definition]);

  let path = [];
  let pathError = "";
  let pathErrorQuestionId = "";
  if (definition) {
    try {
      path = questionPath(definition, answers);
    } catch (error) {
      path = error.path ?? [];
      pathError = error.message;
      pathErrorQuestionId = error.questionId ?? "";
    }
  }

  const submit = async () => {
    if (!definition || saving || (!uncertain && (revoked || accessUncertain || definitionChanged || pathError))) return;
    const payload = attempt.current.begin({ definition_revision: definition.revision, answers, signatures });
    if (!payload) return;
    setSaving(true); setMessage(""); setSuccess(""); setErrors({});
    try {
      const { data } = await axios.post(`/portal-forms/${code}/submissions.json`, payload, { timeout: 30000 });
      if (!data.success || !Number.isInteger(data.data?.response_id)) throw new Error("Could not confirm the save.");
      attempt.current.finish("success");
      if (!alive.current) return;
      setAnswers({}); setSignatures({}); setUncertain(false); setResponseNumber((n) => n + 1);
      setSuccess(`Response submitted. Reference: ${data.data.response_unique_id}`);
    } catch (error) {
      const data = error.response?.data;
      const status = error.response?.status;
      const rejected = [403, 409, 422].includes(status);
      attempt.current.finish(rejected ? "rejected" : "uncertain");
      if (!alive.current) return;
      setErrors(data?.errors ?? {});
      setMessage(data?.message || "Could not confirm the save. Your answers are still here. Retry the same attempt.");
      setUncertain(!rejected);
      if (status === 403) setRevoked(true);
      if (data?.code === "DEFINITION_CHANGED") setDefinitionChanged(true);
    } finally {
      if (alive.current) setSaving(false);
    }
  };

  return <Stack spacing={2.5} sx={{ maxWidth: 760, mx: "auto" }}>
    <Box><Button component={Link} to="/forms">← Back to Available Forms</Button>
      <Box sx={{ mt: 1, p: { xs: 2.5, sm: 3 }, bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderTop: "6px solid", borderTopColor: "primary.main", borderRadius: 3 }}>
        {definition && <Typography sx={{ fontSize: 10.5, fontWeight: 600, color: "primary.main", mb: 1.5 }}>FORM CODE {definition.form_code}</Typography>}
        <Typography component="h1" sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: 750, letterSpacing: "-.025em", lineHeight: 1.3 }}>{definition?.name ?? "Online manual response"}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1, fontSize: 12 }}>Complete the questions below. Fields marked with * are required.</Typography>
      </Box></Box>
    {loading && <CircularProgress aria-label="Loading form" />}
    {success && <Alert severity="success" role="status">{success}</Alert>}
    {revoked && <Alert severity="warning">Access changed. You no longer have access to this form. Previously saved responses are retained.</Alert>}
    {accessUncertain && <Alert severity="warning">Could not verify current access. Submit is paused; access will be checked again automatically.</Alert>}
    {message && <Alert severity="error" role="alert">{message}</Alert>}
    {pathError && <Alert severity="error">{pathError}</Alert>}
    {!definition && !loading && !revoked && <Button onClick={() => setRefresh((n) => n + 1)}>Try again</Button>}
    {definitionChanged && <Button onClick={() => { setErrors({}); setSignatures({}); setRefresh((n) => n + 1); }}>Review latest form</Button>}
    {definition && <>
      <Stack spacing={2}>{definition.questions.filter((q) => path.includes(q.id)).map((q, index) => <QuestionField key={`${responseNumber}-${q.id}`} code={code} question={q} number={index + 1} value={answers[q.id]} error={q.id === pathErrorQuestionId ? pathError : errors[q.id]} disabled={saving || uncertain || revoked || definitionChanged}
        onChange={(value) => { setAnswers((previous) => ({ ...previous, [q.id]: value })); setErrors((previous) => ({ ...previous, [q.id]: "" })); setSuccess(""); }} />)}</Stack>
      {definition.signature_required && <Stack key={`signatures-${responseNumber}`} spacing={2}>{["user", "audience"].map((key) => <SignatureField key={key} label={key === "user" ? "User signature" : "Audience signature"} error={errors[`signature_${key}`]} disabled={saving || uncertain || revoked || definitionChanged} onChange={(value) => setSignatures((previous) => ({ ...previous, [key]: value }))} />)}</Stack>}
      <Box sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", p: 2.5, borderRadius: 3, display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center", justifyContent: "space-between" }}>
        <Typography variant="body2" color="text.secondary">Review your answers before submitting.</Typography>
        <Button variant="contained" onClick={submit} disabled={saving || (!uncertain && (revoked || accessUncertain || definitionChanged || !!pathError))}>
          {saving ? "Submitting…" : uncertain ? revoked ? "Check submission" : "Try again" : "Submit"}
        </Button>
      </Box>
      {uncertain && <Typography variant="body2">Your answers are preserved. Retry confirms the same attempt; it does not start a new response.</Typography>}
    </>}
  </Stack>;
}

ManualFormScreen.propTypes = { code: formPropType("string") };

export default function ManualForm() {
  const { formCode } = useParams();
  return <ManualFormScreen key={formCode} code={formCode} />;
}
