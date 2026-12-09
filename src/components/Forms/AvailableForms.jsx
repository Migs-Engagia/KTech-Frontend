import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Stack, Typography } from "@mui/material";
import EditNoteOutlinedIcon from "@mui/icons-material/EditNoteOutlined";
import axios from "../../utils/axiosInstance";

export default function AvailableForms() {
  const [state, setState] = useState({ loading: true, forms: [], count: null, error: "" });
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    let controller;
    const load = async () => {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      setState({ loading: true, forms: [], count: null, error: "" });
      try {
        const response = await axios.get("/portal-forms.json", { signal: current.signal, timeout: 15000 });
        if (!response.data.success) throw new Error(response.data.message);
        if (active && !current.signal.aborted) setState({ ...response.data.data, loading: false, error: "" });
      } catch (error) {
        if (active && !current.signal.aborted) setState({ loading: false, forms: [], count: null, error: error.response?.data?.message || "Could not load available forms. Please try again." });
      }
    };
    load();
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    window.addEventListener("focus", onVisible);
    window.addEventListener("online", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      controller?.abort();
      window.removeEventListener("focus", onVisible);
      window.removeEventListener("online", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  return <Stack spacing={2.5}>
    <Box><Typography component="h1" sx={{ fontSize: 24, fontWeight: 750, letterSpacing: "-.025em" }}>Forms &amp; Surveys</Typography>
      <Typography color="text.secondary" sx={{ mt: .5, fontSize: 13 }}>Your available questionnaires and online responses.</Typography></Box>
    <Box sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: 3, p: { xs: 2, sm: 3 } }}>
    <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", gap: 2, mb: 2.5, pb: 2, borderBottom: "1px solid", borderColor: "divider" }}>
      <Box><Typography component="h2" sx={{ fontSize: 18, fontWeight: 700 }}>Available Forms</Typography>
        <Typography color="text.secondary" sx={{ fontSize: 12, mt: .5 }}>{state.count === null ? state.error ? "Access could not be verified." : "Checking current access…" : `${state.count} forms available for your account`}</Typography></Box>
      {state.count !== null && <Chip size="small" label={`${state.count} available`} sx={{ bgcolor: "#eef8f4", color: "#06775d", fontWeight: 600 }} />}
    </Stack>
    {state.loading && <CircularProgress aria-label="Loading available forms" />}
    {state.error && <Alert severity="error" action={<Button onClick={() => setRefresh((n) => n + 1)}>Try again</Button>}>{state.error}</Alert>}
    {!state.loading && !state.error && state.count === 0 && <Alert severity="info">No forms available for your account.</Alert>}
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" }, gap: 2 }}>
      {state.forms.map((form) => <Card key={form.form_code} component="article" aria-labelledby={`form-title-${form.form_code}`} variant="outlined" sx={{ borderRadius: 3, borderColor: "#e5eaf0", height: "100%" }}><CardContent sx={{ p: 2.5, display: "flex", flexDirection: "column", minHeight: 210, height: "100%" }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", gap: 1, mb: 1.5 }}><Typography color="text.secondary" sx={{ fontSize: 10.5, bgcolor: "#f6f8fa", px: 1, py: .35, borderRadius: 1 }}>Form Code {form.form_code}</Typography>
          <Typography sx={{ fontSize: 10.5, color: "#06775d", bgcolor: "#eef8f4", px: 1, py: .35, borderRadius: 2 }}>{form.type === 0 ? "Survey" : "Form"}</Typography></Stack>
        <Typography id={`form-title-${form.form_code}`} component="h3" sx={{ fontSize: 16, fontWeight: 700, mb: 1 }}>{form.name}</Typography>
        <Typography color="text.secondary" sx={{ fontSize: 12, mb: 2.5 }}>Open this form to start a new response.</Typography>
        <Box sx={{ mt: "auto", pt: 1.5, borderTop: "1px solid", borderColor: "divider", textAlign: "right" }}><Button component={Link} to={`/forms/${form.form_code}`} variant="contained" size="small" startIcon={<EditNoteOutlinedIcon />}>Open Form</Button></Box>
      </CardContent></Card>)}
    </Box>
    </Box>
  </Stack>;
}
