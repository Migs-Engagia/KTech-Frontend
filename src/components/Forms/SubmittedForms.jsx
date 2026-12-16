import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Alert, Box, Button, CircularProgress, FormControl, InputLabel, Menu, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Typography } from "@mui/material";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import PropTypes from "prop-types";
import axios from "../../utils/axiosInstance";
import { requireTlcCsv, saveTlcCsv, tlcExportErrorData } from "../../utils/tlcExport";

const defaults = { search: "", form_code: "All", account: "All", date_from: "", date_to: "" };
const fieldLabels = ["Submission ID", "Form Code", "Form Name", "Type", "Submitted By", "Account", "Branch", "Submitted Date and Time"];
const fields = ["submission_id", "form_code", "form_name", "type", "submitted_by", "account_name", "branch_name", "submitted_at"];

function ResponsePanel({ id, refresh, onAccessChanged }) {
  const [state, setState] = useState({ loading: true, response: null, error: "", images: [], imageError: "" });
  useEffect(() => {
    const abort = new AbortController(); const urls = [];
    setState({ loading: true, response: null, error: "", images: [], imageError: "" });
    (async () => {
      try {
        const result = await axios.get(`/portal-submissions/${id}.json`, { signal: abort.signal, timeout: 15000 });
        if (result.data?.success !== true || !Array.isArray(result.data?.data?.questions)) throw new Error("Invalid saved response.");
        if (abort.signal.aborted) return;
        const response = result.data.data;
        setState({ loading: false, response, error: "", images: [], imageError: "" });
        const images = await Promise.all((response.signatures || []).map(async role => {
          try {
            const image = await axios.get(`/portal-submissions/${id}/signatures/${role}.png`, { signal: abort.signal, responseType: "blob", timeout: 15000 });
            if (!/^image\/png(?:;|$)/i.test(image.headers["content-type"] || "")) throw new Error("Signature unavailable.");
            if (abort.signal.aborted) return null;
            const url = URL.createObjectURL(image.data); urls.push(url); return { role, url };
          } catch (error) {
            if (!abort.signal.aborted && [401, 403, 404].includes(error.response?.status)) throw error;
            return { error: true };
          }
        }));
        if (!abort.signal.aborted) setState(s => ({ ...s, images: images.filter(i => i && !i.error), imageError: images.some(i => i?.error) ? "A saved signature could not be loaded. Please refresh to try again." : "" }));
      } catch (error) {
        if (abort.signal.aborted) return;
        setState({ loading: false, response: null, images: [], imageError: "", error: error.response?.data?.message || "Could not load this saved response. Please try again." });
        if ([401, 403, 404].includes(error.response?.status)) onAccessChanged();
      }
    })();
    return () => { abort.abort(); urls.forEach(url => URL.revokeObjectURL(url)); };
  }, [id, refresh, onAccessChanged]);
  return <Paper component="section" variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }} aria-label="View Response">
    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}><Typography component="h2" variant="h6">View Response{state.response ? `: ${state.response.form_name}` : ""}</Typography><Typography color="success.main" fontSize={12} fontWeight={700}>READ-ONLY</Typography></Stack>
    {state.loading && <CircularProgress aria-label="Loading saved response" />}
    {state.error && <Alert severity="error">{state.error}</Alert>}
    {state.response && <>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2, overflowWrap: "anywhere" }}>{state.response.submission_id} · {state.response.submitted_by} · {state.response.submitted_at}</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" }, gap: 1.5 }}>
        {state.response.questions.map(q => <Box key={q.position} sx={{ p: 2, bgcolor: "#f5f7fa", border: "1px solid", borderColor: "divider", borderRadius: 1, minWidth: 0 }}><Typography component="h3" fontSize={13} fontWeight={700} sx={{ mb: .75, overflowWrap: "anywhere" }}>{q.position}. {q.label}</Typography><Typography fontSize={14} sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{q.answer}</Typography></Box>)}
      </Box>
      {state.images.length > 0 && <Stack direction="row" flexWrap="wrap" gap={2} sx={{ mt: 2 }}>{state.images.map(image => <Box component="figure" key={image.role} sx={{ m: 0 }}><Box component="img" src={image.url} alt={`Saved ${image.role} signature`} sx={{ maxWidth: 260, maxHeight: 160, objectFit: "contain", border: "1px solid", borderColor: "divider" }} /><Typography component="figcaption" variant="caption">Saved {image.role} signature</Typography></Box>)}</Stack>}
      {state.imageError && <Alert severity="warning" sx={{ mt: 2 }}>{state.imageError}</Alert>}
    </>}
  </Paper>;
}
ResponsePanel.propTypes = { id: PropTypes.string.isRequired, refresh: PropTypes.number.isRequired, onAccessChanged: PropTypes.func.isRequired };

export default function SubmittedForms() {
  const { submissionId } = useParams(); const navigate = useNavigate(); const [params, setParams] = useSearchParams();
  const queryKey = params.toString(); const active = Object.fromEntries(Object.keys(defaults).map(key => [key, params.get(key) ?? defaults[key]]));
  const [draft, setDraft] = useState(active); const [refresh, setRefresh] = useState(0);
  const [state, setState] = useState({ loading: true, rows: [], total: 0, options: { forms: [], accounts: [] }, error: "" });
  const [csv, setCsv] = useState({ busy: false, error: "" }); const [csvAnchor, setCsvAnchor] = useState(null); const inFlight = useRef(false);
  const page = Number(params.get("page") || 1); const limit = Number(params.get("limit") || 10);
  useEffect(() => { setDraft(Object.fromEntries(Object.keys(defaults).map(key => [key, new URLSearchParams(queryKey).get(key) ?? defaults[key]]))); }, [queryKey]); // URL owns applied filters.
  useEffect(() => {
    const abort = new AbortController();
    setState(s => ({ ...s, loading: true, error: "" }));
    axios.get("/portal-submissions.json", { params: Object.fromEntries(new URLSearchParams(queryKey)), signal: abort.signal, timeout: 15000 })
      .then(result => {
        if (abort.signal.aborted) return;
        const data = result.data?.data;
        if (result.data?.success !== true || !Array.isArray(data?.submissions) || !data.pagination || !data.options) throw new Error("Invalid submission list.");
        setState({ loading: false, rows: data.submissions, total: data.pagination.total, options: data.options, error: "" });
      }).catch(error => { if (!abort.signal.aborted) setState({ loading: false, rows: [], total: 0, options: { forms: [], accounts: [] }, error: error.response?.data?.message || "Could not load submitted forms. Please try again." }); });
    return () => abort.abort();
  }, [queryKey, refresh]);
  useEffect(() => {
    const reload = () => { if (document.visibilityState === "visible") setRefresh(n => n + 1); };
    window.addEventListener("focus", reload); window.addEventListener("online", reload); document.addEventListener("visibilitychange", reload);
    return () => { window.removeEventListener("focus", reload); window.removeEventListener("online", reload); document.removeEventListener("visibilitychange", reload); };
  }, []);
  // Stable callback prevents response refetches on unrelated render changes.
  const accessChanged = useRef(() => setState({ loading: false, rows: [], total: 0, options: { forms: [], accounts: [] }, error: "Record access changed. Refresh this page." })).current;
  const apply = event => {
    event.preventDefault(); const next = new URLSearchParams({ ...draft, page: "1", limit: String(limit) });
    navigate(`/submitted-forms?${next.toString()}`);
  };
  const changePage = (newPage, newLimit = limit) => { const next = new URLSearchParams(params); next.set("page", String(newPage)); next.set("limit", String(newLimit)); setParams(next); };
  const download = async mode => {
    if (inFlight.current) return; inFlight.current = true; setCsv({ busy: true, error: "" });
    try {
      const response = await axios.get("/portal-submissions/export.csv", { params: { ...active, mode }, responseType: "blob", timeout: 120000 });
      saveTlcCsv(requireTlcCsv(response), mode === "default" ? "Submitted-Forms.csv" : "Submitted-Forms-With-Questions-and-Answers.csv");
      setCsv({ busy: false, error: "" });
    } catch (error) {
      const data = await tlcExportErrorData(error); setCsv({ busy: false, error: data.message || "Could not export submitted forms. Please try again." });
      if ([401, 403].includes(error.response?.status)) { accessChanged(); setRefresh(n => n + 1); }
    } finally { inFlight.current = false; }
  };
  return <Stack spacing={2.5}>
    <Box><Typography component="h1" fontSize={24} fontWeight={750}>Submitted Forms</Typography><Typography color="text.secondary" fontSize={13} sx={{ mt: .5 }}>Your permitted manual responses saved through Forms &amp; Surveys.</Typography></Box>
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Stack component="form" onSubmit={apply} direction="row" flexWrap="wrap" gap={1.5} alignItems="center" sx={{ mb: 2 }}>
        <TextField size="small" label="Submitted From" type="date" slotProps={{ inputLabel: { shrink: true } }} value={draft.date_from} onChange={e => setDraft(s => ({ ...s, date_from: e.target.value }))} />
        <TextField size="small" label="Submitted To" type="date" slotProps={{ inputLabel: { shrink: true } }} value={draft.date_to} onChange={e => setDraft(s => ({ ...s, date_to: e.target.value }))} />
        <FormControl size="small" sx={{ minWidth: 180 }}><InputLabel id="submitted-form-label">Form Name</InputLabel><Select labelId="submitted-form-label" label="Form Name" value={draft.form_code} onChange={e => setDraft(s => ({ ...s, form_code: e.target.value }))}><MenuItem value="All">All permitted forms</MenuItem>{state.options.forms.map(form => <MenuItem key={form.form_code} value={String(form.form_code)}>{form.name} ({form.form_code})</MenuItem>)}</Select></FormControl>
        <FormControl size="small" sx={{ minWidth: 180 }}><InputLabel id="submitted-account-label">Account</InputLabel><Select labelId="submitted-account-label" label="Account" value={draft.account} onChange={e => setDraft(s => ({ ...s, account: e.target.value }))}><MenuItem value="All">All permitted accounts</MenuItem>{state.options.accounts.map(account => <MenuItem key={`${account.code}:${account.name}`} value={account.code}>{account.name || account.code || "N/A"}</MenuItem>)}</Select></FormControl>
        <TextField size="small" label="Search submissions" value={draft.search} onChange={e => setDraft(s => ({ ...s, search: e.target.value }))} />
        <Button type="submit" variant="contained" disabled={state.loading}>Apply</Button>
        <Button onClick={() => navigate("/submitted-forms")}>Reset</Button>
      </Stack>
      <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 2 }} aria-label="CSV Download">
        <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} disabled={state.loading || !!state.error || csv.busy} aria-haspopup="menu" aria-expanded={!!csvAnchor} onClick={e => setCsvAnchor(e.currentTarget)}>CSV Download</Button>
        <Menu anchorEl={csvAnchor} open={!!csvAnchor} onClose={() => setCsvAnchor(null)}>
          <MenuItem onClick={() => { setCsvAnchor(null); download("default"); }}>CSV (default)</MenuItem>
          <MenuItem onClick={() => { setCsvAnchor(null); download("questions_answers"); }}>CSV (With questions and answers)</MenuItem>
        </Menu>
        {csv.busy && <Typography role="status" variant="body2"><CircularProgress size={16} sx={{ mr: 1 }} />Preparing CSV…</Typography>}
      </Stack>
      {csv.error && <Alert severity="error" sx={{ mb: 2 }}>{csv.error}</Alert>}
      {state.error && <Alert severity="error" action={<Button onClick={() => setRefresh(n => n + 1)}>Try again</Button>}>{state.error}</Alert>}
      {state.loading && <CircularProgress aria-label="Loading submitted forms" size={24} />}
      {!state.loading && !state.error && state.total === 0 && <Alert severity="info">No matching submitted forms.</Alert>}
      {!state.error && <TableContainer tabIndex={0} aria-label="Submitted forms — scroll horizontally for more columns"><Table size="small" aria-label="Submitted Forms"><TableHead><TableRow>{fieldLabels.map(label => <TableCell key={label} sx={{ whiteSpace: "nowrap", fontWeight: 700 }}>{label}</TableCell>)}<TableCell>Action</TableCell></TableRow></TableHead><TableBody>{state.rows.map(row => <TableRow key={row.submission_id} selected={row.submission_id === submissionId}>{fields.map(field => <TableCell key={field} sx={{ overflowWrap: "anywhere", minWidth: field === "submission_id" ? 150 : 90 }}>{row[field] ?? "N/A"}</TableCell>)}<TableCell><Button size="small" component={Link} to={`/submitted-forms/${row.submission_id}?${queryKey}`}>View Response</Button></TableCell></TableRow>)}</TableBody></Table></TableContainer>}
      <TablePagination component="div" count={state.total} page={Math.max(0, page - 1)} rowsPerPage={limit} rowsPerPageOptions={[10, 25, 50, 100]} onPageChange={(_, next) => changePage(next + 1)} onRowsPerPageChange={e => changePage(1, Number(e.target.value))} />
    </Paper>
    {submissionId && <><Button component={Link} to={`/submitted-forms?${queryKey}`} sx={{ alignSelf: "flex-start" }}>Close View Response</Button><ResponsePanel id={submissionId} refresh={refresh} onAccessChanged={accessChanged} /></>}
  </Stack>;
}
