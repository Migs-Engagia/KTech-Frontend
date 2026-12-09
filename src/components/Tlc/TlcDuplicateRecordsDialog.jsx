import { useCallback, useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import axios from "../../utils/axiosInstance";
import { isCityValidForProvince } from "../../utils/locationFilters";
import { EMPTY_DUPLICATE_FILTERS, DUPLICATE_HEADERS, DUPLICATE_EMPTY, duplicateParams, validateDuplicateFilters, parseDuplicateRecords, duplicateCell } from "../../utils/tlcDuplicates";
import { TLC_EXPORT_ERROR, requireTlcCsv, saveTlcCsv, tlcExportErrorData } from "../../utils/tlcExport";

export default function TlcDuplicateRecordsDialog({ onClose, onAccessError }) {
  const [draft, setDraft] = useState({ ...EMPTY_DUPLICATE_FILTERS });
  const [applied, setApplied] = useState({ ...EMPTY_DUPLICATE_FILTERS });
  const [rows, setRows] = useState([]), [total, setTotal] = useState(0), [page, setPage] = useState(1);
  const [options, setOptions] = useState(null), [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true), [ready, setReady] = useState(false), [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState(""), [exportMessage, setExportMessage] = useState("");
  const active = useRef(false), request = useRef(0), read = useRef(null), exportingRef = useRef(null);
  const load = useCallback(async (filters, nextPage = 1) => {
    const id = ++request.current; read.current?.abort(); const abort = new AbortController(); read.current = abort;
    setLoading(true); setMessage(""); setExportMessage(""); setErrors({});
    try {
      const [list, choices] = await Promise.all([
        axios.get("/tlc/duplicates.json", { params: { ...duplicateParams(filters), page: nextPage }, signal: abort.signal }),
        axios.get("/tlc/duplicates/filter-options.json", { signal: abort.signal }),
      ]);
      if (!active.current || abort.signal.aborted || id !== request.current) return;
      const data = parseDuplicateRecords(list.data), opts = choices.data?.data;
      if (choices.data?.success !== true || !Array.isArray(opts?.provinces) || !Array.isArray(opts?.cities) || !opts?.provinceCities) throw new Error("Invalid duplicate locations.");
      setRows(data.rows); setTotal(data.total); setPage(data.page); setOptions(opts); setApplied({ ...filters }); setReady(true);
    } catch (error) {
      if (active.current && !abort.signal.aborted && id === request.current) {
        setReady(false); if (!onAccessError(error)) { setErrors(error.response?.data?.errors ?? {}); setMessage(error.response?.data?.message || "Could not load duplicate records. Please try again."); }
      }
    } finally { if (active.current && id === request.current) setLoading(false); }
  }, [onAccessError]);
  useEffect(() => {
    active.current = true; load(EMPTY_DUPLICATE_FILTERS);
    return () => { active.current = false; read.current?.abort(); exportingRef.current?.abort(); };
  }, [load]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(applied), busy = loading || exporting;
  const update = (key, value) => {
    setMessage(""); setErrors({}); setExportMessage("");
    setDraft(previous => ({ ...previous, [key]: value, ...(key === "province" && !isCityValidForProvince(value, previous.city, options?.provinceCities) ? { city: "All" } : {}) }));
  };
  const apply = () => {
    if (busy || !options) return;
    const validation = validateDuplicateFilters(draft, options, applied); setErrors(validation);
    if (!Object.keys(validation).length) load(draft);
  };
  const clear = () => { if (!busy) { setDraft({ ...EMPTY_DUPLICATE_FILTERS }); load(EMPTY_DUPLICATE_FILTERS); } };
  const exportCsv = async () => {
    if (exportingRef.current || busy || dirty || !ready || !total) return;
    const abort = new AbortController(); exportingRef.current = abort; setExporting(true); setExportMessage("");
    try {
      const response = await axios.get("/tlc/duplicates/export", { params: duplicateParams(applied), responseType: "blob", signal: abort.signal });
      if (active.current && !abort.signal.aborted) saveTlcCsv(requireTlcCsv(response), "TLC-Duplicate-Records.csv");
    } catch (error) {
      if (!active.current || abort.signal.aborted) return;
      const data = await tlcExportErrorData(error);
      if (!active.current || abort.signal.aborted) return;
      if ([401,403].includes(error?.response?.status)) onAccessError({ response: { status: error.response.status, data } });
      else if (error?.response?.status === 409 && data.code === "NO_MATCHING_RECORDS") await load(applied);
      else setExportMessage(TLC_EXPORT_ERROR);
    } finally { if (exportingRef.current === abort) exportingRef.current = null; if (active.current) setExporting(false); }
  };
  const cities = draft.province === "All" ? options?.cities ?? [] : options?.provinceCities[draft.province] ?? [];
  const select = (key, label, values) => <TextField key={key} select fullWidth size="small" label={label} disabled={busy || !options} value={draft[key]} error={!!errors[key]} helperText={errors[key]} onChange={e => update(key,e.target.value)}>
    {["All",...values].map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}
    {draft[key] !== "All" && !values.includes(draft[key]) ? <MenuItem value={draft[key]}>{draft[key]}</MenuItem> : null}
  </TextField>;
  const date = (key, label) => <TextField key={key} type="date" fullWidth size="small" label={label} disabled={busy} value={draft[key]} error={!!errors[key]} helperText={errors[key]} InputLabelProps={{ shrink: true }} onChange={e => update(key,e.target.value)} />;
  return <Dialog open fullWidth maxWidth="xl" onClose={onClose} aria-labelledby="tlc-duplicates-title" PaperProps={{ sx: { borderRadius: 3, maxWidth: 1320, maxHeight: "90vh" } }}>
    <DialogTitle id="tlc-duplicates-title">Duplicate Records</DialogTitle>
    <DialogContent>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>Shows tagged TLC submissions within your access. These filters are separate from the main table.</Typography>
      {message ? <Alert severity="error" sx={{ mb: 2 }} action={<Button disabled={busy} onClick={() => load(applied,page)}>Try again</Button>}>{message}</Alert> : null}
      {exportMessage ? <Alert role="status" severity="error" sx={{ mb: 2 }}>{exportMessage}</Alert> : null}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr" }, gap: 2, pt: 1 }}>
        <TextField fullWidth size="small" label="Search Pet Owner" value={draft.search} disabled={busy} inputProps={{ maxLength: 255 }} onChange={e => update("search",e.target.value)} />
        {select("province","Province",options?.provinces ?? [])}{select("city","City or Municipality",cities)}
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", md: "repeat(4,1fr)" }, gap: 2, mt: 2 }}>
        {date("lkDateCreatedFrom","LK Date Created From")}{date("lkDateCreatedTo","LK Date Created To")}{date("visitDateFrom","Visit Date From")}{date("visitDateTo","Visit Date To")}
      </Box>
      <Box sx={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: 1, my: 2 }}>
        <Button disabled={busy} variant="outlined" onClick={clear}>Clear Filters</Button><Button disabled={busy || !options} variant="contained" onClick={apply}>Apply Filters</Button>
        <Button disabled={busy || dirty || !ready || !total} variant="contained" onClick={exportCsv}>CSV Out</Button>
      </Box>
      {loading || exporting ? <CircularProgress aria-label={exporting ? "Exporting duplicate CSV" : "Loading duplicate records"} size={24} sx={{ mb: 2 }} /> : null}
      <TableContainer tabIndex={0} role="region" aria-label="Duplicate records — scroll horizontally" sx={{ overflowX: "auto" }}>
        <Table size="small" aria-label="TLC duplicate records" sx={{ minWidth: 1080 }}><TableHead><TableRow>{DUPLICATE_HEADERS.map(([key,label]) => <TableCell key={key} sx={{ bgcolor: "#f1f5f9", whiteSpace: "nowrap", fontWeight: 700 }}>{label}</TableCell>)}</TableRow></TableHead>
          <TableBody>{rows.map(row => <TableRow key={row.id} data-source-id={row.eas_submission_id}>{DUPLICATE_HEADERS.map(([key]) => <TableCell key={key} sx={{ whiteSpace: "pre-wrap", minWidth: 110 }}>{duplicateCell(key,row.values[key])}</TableCell>)}</TableRow>)}
            {!loading && ready && !rows.length ? <TableRow><TableCell colSpan={8} sx={{ textAlign: "center", py: 4 }}>{DUPLICATE_EMPTY}</TableCell></TableRow> : null}
          </TableBody></Table>
      </TableContainer>
      <TablePagination component="div" count={total} page={page-1} rowsPerPage={10} rowsPerPageOptions={[10]} onPageChange={(_,next) => load(applied,next+1)} disabled={busy || dirty || !ready} />
    </DialogContent>
    <DialogActions sx={{ px: 3, py: 2 }}><Button variant="outlined" onClick={onClose}>Close</Button></DialogActions>
  </Dialog>;
}
const required = (props,name,component) => props[name] == null ? new Error(`${component}: ${name} is required.`) : null;
TlcDuplicateRecordsDialog.propTypes = { onClose: required, onAccessError: required };
