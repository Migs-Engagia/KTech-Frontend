import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Alert, Button, CircularProgress, FormControl, InputLabel, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Typography } from "@mui/material";
import PropTypes from "prop-types";
import axios from "../../utils/axiosInstance";

const defaults = { date_from: "", date_to: "", action: "All" };
const columns = [["occurred_at", "Date / Time (Asia/Manila)"], ["changed_by", "Changed By"], ["action", "Action"], ["form_code", "Form Code"], ["submission_id", "Submission ID"], ["changed_fields", "Changed Fields"]];
const cell = (event, key) => key === "changed_fields" ? event.changed_fields.join(" · ") || "—" : event[key];
const validEvent = event => event && /^(submitted|edit)-[1-9][0-9]{0,17}$/.test(event.event_id) && ["Submitted", "Edit"].includes(event.action) && Number.isInteger(event.form_code) && ["occurred_at", "changed_by", "submission_id"].every(key => typeof event[key] === "string") && Array.isArray(event.changed_fields) && event.changed_fields.every(field => typeof field === "string");

function TraceEvent({ id, refresh, onAccessChanged }) {
  const [state, setState] = useState({ loading: true, event: null, error: "" });
  useEffect(() => {
    const abort = new AbortController();
    setState({ loading: true, event: null, error: "" });
    axios.get(`/portal-trace-logs/${id}.json`, { signal: abort.signal, timeout: 15000 }).then(({ data }) => {
      if (abort.signal.aborted) return;
      if (data?.success !== true || !validEvent(data.data)) throw new Error("Invalid event metadata.");
      setState({ loading: false, event: data.data, error: "" });
    }).catch(error => {
      if (abort.signal.aborted) return;
      setState({ loading: false, event: null, error: error.response?.data?.message || "Could not load this trace event. Please try again." });
      if ([401, 403, 404].includes(error.response?.status)) onAccessChanged();
    });
    return () => abort.abort();
  }, [id, refresh, onAccessChanged]);
  return <Paper component="section" aria-label="Trace Event" variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
    <Stack direction="row" justifyContent="space-between"><Typography component="h2" variant="h6">Trace Event</Typography><Typography color="success.main" fontSize={12}>READ-ONLY</Typography></Stack>
    {state.loading && <CircularProgress size={24} aria-label="Loading trace event" />}
    {state.error && <Alert severity="error" sx={{ mt: 2 }}>{state.error}</Alert>}
    {state.event && <Stack spacing={1} sx={{ mt: 2 }}>{columns.map(([key, label]) => <Typography key={key} sx={{ overflowWrap: "anywhere" }}><b>{label}:</b> {cell(state.event, key)}</Typography>)}</Stack>}
  </Paper>;
}
TraceEvent.propTypes = { id: PropTypes.string.isRequired, refresh: PropTypes.number.isRequired, onAccessChanged: PropTypes.func.isRequired };

export default function TraceLogs() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const queryKey = params.toString();
  const [draft, setDraft] = useState(defaults);
  const [refresh, setRefresh] = useState(0);
  const [state, setState] = useState({ loading: true, rows: [], total: 0, error: "" });
  const page = Number(params.get("page") || 1);
  const limit = Number(params.get("limit") || 10);
  useEffect(() => { setDraft(Object.fromEntries(Object.keys(defaults).map(key => [key, new URLSearchParams(queryKey).get(key) ?? defaults[key]]))); }, [queryKey]);
  useEffect(() => {
    const abort = new AbortController();
    setState({ loading: true, rows: [], total: 0, error: "" });
    axios.get("/portal-trace-logs.json", { params: Object.fromEntries(new URLSearchParams(queryKey)), signal: abort.signal, timeout: 15000 }).then(({ data }) => {
      if (abort.signal.aborted) return;
      const result = data?.data;
      if (data?.success !== true || !Array.isArray(result?.events) || !result.events.every(validEvent) || !Number.isInteger(result?.pagination?.total) || result.timezone !== "Asia/Manila") throw new Error("Invalid trace list.");
      setState({ loading: false, rows: result.events, total: result.pagination.total, error: "" });
    }).catch(error => { if (!abort.signal.aborted) setState({ loading: false, rows: [], total: 0, error: error.response?.data?.message || "Could not load Trace Logs. Please try again." }); });
    return () => abort.abort();
  }, [queryKey, refresh]);
  useEffect(() => {
    const reload = () => { if (document.visibilityState === "visible") setRefresh(n => n + 1); };
    window.addEventListener("focus", reload); window.addEventListener("online", reload); document.addEventListener("visibilitychange", reload);
    return () => { window.removeEventListener("focus", reload); window.removeEventListener("online", reload); document.removeEventListener("visibilitychange", reload); };
  }, []);
  const accessChanged = useCallback(() => setState({ loading: false, rows: [], total: 0, error: "Record access changed. Refresh Trace Logs." }), []);
  const apply = event => { event.preventDefault(); navigate(`/trace-logs?${new URLSearchParams({ ...draft, page: "1", limit: String(limit) })}`); };
  const changePage = (next, newLimit = limit) => { const query = new URLSearchParams(params); query.set("page", String(next)); query.set("limit", String(newLimit)); setParams(query); };
  return <Stack spacing={2.5}>
    <Typography component="h1" fontSize={24} fontWeight={750}>Trace Logs</Typography>
    <Typography color="text.secondary" fontSize={13}>Successful manual submissions and TLC edits permitted for your account. Times are shown in Asia/Manila. Edit history starts when Trace Logs is enabled.</Typography>
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3 }}>
      <Stack component="form" onSubmit={apply} direction="row" flexWrap="wrap" gap={1.5} alignItems="center" sx={{ mb: 2 }}>
        <TextField size="small" label="Date From" type="date" slotProps={{ inputLabel: { shrink: true } }} value={draft.date_from} onChange={e => setDraft(s => ({ ...s, date_from: e.target.value }))} />
        <TextField size="small" label="Date To" type="date" slotProps={{ inputLabel: { shrink: true } }} value={draft.date_to} onChange={e => setDraft(s => ({ ...s, date_to: e.target.value }))} />
        <FormControl size="small" sx={{ minWidth: 150 }}><InputLabel id="trace-action-label">Action</InputLabel><Select labelId="trace-action-label" label="Action" value={draft.action} onChange={e => setDraft(s => ({ ...s, action: e.target.value }))}>{["All", "Submitted", "Edit"].map(action => <MenuItem key={action} value={action}>{action}</MenuItem>)}</Select></FormControl>
        <Button type="submit" variant="contained" disabled={state.loading}>Apply</Button><Button onClick={() => navigate("/trace-logs")}>Reset</Button><Button onClick={() => setRefresh(n => n + 1)} disabled={state.loading}>Refresh</Button>
      </Stack>
      {state.loading && <CircularProgress size={24} aria-label="Loading Trace Logs" />}
      {state.error && <Alert severity="error" action={<Button onClick={() => setRefresh(n => n + 1)}>Try again</Button>}>{state.error}</Alert>}
      {!state.loading && !state.error && state.total === 0 && <Alert severity="info">No matching trace events.</Alert>}
      {!state.error && <TableContainer tabIndex={0} aria-label="Trace Logs — scroll horizontally for more columns"><Table size="small" aria-label="Trace Logs"><TableHead><TableRow>{columns.map(([key, label]) => <TableCell key={key} sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>{label}</TableCell>)}<TableCell>Details</TableCell></TableRow></TableHead><TableBody>{state.rows.map(event => <TableRow key={event.event_id} selected={event.event_id === eventId}>{columns.map(([key]) => <TableCell key={key} sx={{ minWidth: 100, overflowWrap: "anywhere" }}>{cell(event, key)}</TableCell>)}<TableCell><Button component={Link} to={`/trace-logs/${event.event_id}?${queryKey}`} size="small">View Event</Button></TableCell></TableRow>)}</TableBody></Table></TableContainer>}
      <TablePagination component="div" count={state.total} page={Number.isInteger(page) && page > 0 ? page - 1 : 0} rowsPerPage={[10, 25, 50, 100].includes(limit) ? limit : 10} rowsPerPageOptions={[10, 25, 50, 100]} onPageChange={(_, next) => changePage(next + 1)} onRowsPerPageChange={e => changePage(1, Number(e.target.value))} />
    </Paper>
    {eventId && <><Button component={Link} to={`/trace-logs?${queryKey}`} sx={{ alignSelf: "flex-start" }}>Close Trace Event</Button><TraceEvent id={eventId} refresh={refresh} onAccessChanged={accessChanged} /></>}
  </Stack>;
}
