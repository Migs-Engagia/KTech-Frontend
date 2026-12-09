import { useCallback, useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import axios from "../../utils/axiosInstance";
import SyncCloud from "../SyncCloud";
import { EMPTY_TLC_COUNTS, TLC_HEADERS, parseTlcBatch, tlcOutcome } from "../../utils/tlcSync";
import { parseTlcOverview } from "../../utils/tlcOverview";
import TlcMetricCards from "./TlcMetricCards";
import TlcToolbar, { TlcRowActions } from "./TlcToolbar";
import TlcActionDialog from "./TlcActionDialog";
import TlcFilterDialog from "./TlcFilterDialog";
import TlcDuplicateRecordsDialog from "./TlcDuplicateRecordsDialog";
import { EMPTY_TLC_FILTERS, tlcFilterSummary, tlcQueryParams } from "../../utils/tlcFilters";

import { TLC_EXPORT_ERROR, TLC_EXPORT_EMPTY, tlcExportParams, requireTlcCsv, tlcExportErrorData, saveTlcCsv } from "../../utils/tlcExport";

const INITIAL_QUERY = { page: 0, search: "", filters: EMPTY_TLC_FILTERS };

export default function TlcOverview() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [overview, setOverview] = useState(null);
  const [query, setQuery] = useState(INITIAL_QUERY);
  const queryRef = useRef(INITIAL_QUERY);
  const retryQuery = useRef(INITIAL_QUERY);
  const [search, setSearch] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [duplicatesOpen, setDuplicatesOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [notice, setNotice] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [selection, setSelection] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState(null);
  const [tableReady, setTableReady] = useState(false);
  const exportController = useRef(null);
  const running = useRef(false);
  const mounted = useRef(false);
  const requests = useRef(0);
  const controller = useRef(null);
  const readController = useRef(null);

  const rejectAccess = useCallback(error => {
    if ([401, 403].includes(error?.response?.status)) {
      requests.current++;
      setRows([]); setTotal(0); setOverview(null); setAllowed(false); setSelection(null); setFilterOpen(false); setDuplicatesOpen(false);
      setNotice({ state: "failed", message: error?.response?.data?.message || "TLC access is no longer available." });
      return true;
    }
    return false;
  }, []);

  const load = useCallback(async (nextQuery, propagate = false) => {
    const request = ++requests.current;
    readController.current?.abort();
    const abort = new AbortController(); readController.current = abort;
    retryQuery.current = nextQuery;
    if (mounted.current) setLoading(true);
    try {
      const result = await axios.get("/tlc/submissions.json", { params: tlcQueryParams(nextQuery), signal: abort.signal });
      if (mounted.current && request === requests.current) {
        if (result.data?.success !== true || !Array.isArray(result.data?.data?.rows)) throw new Error("Could not load TLC records.");
        const metrics = parseTlcOverview(result.data.data.overview);
        const lastPage = Math.max(0, Math.ceil(result.data.data.total / 100) - 1);
        if (nextQuery.page > lastPage) {
          return load({ ...nextQuery, page: lastPage }, propagate);
        }
        setRows(result.data.data.rows); setTotal(result.data.data.total); setAllowed(true);
        queryRef.current = nextQuery; setQuery(nextQuery);
        setOverview(metrics); setTableReady(true);
        return true;
      }
      return false;
    } catch (error) {
      if (mounted.current && request === requests.current && error.code !== "ERR_CANCELED") {
        if (!rejectAccess(error)) {
          if (propagate) throw error;
          setTableReady(false);
          setNotice({ state: "failed", message: error?.response?.data?.message || "Could not refresh TLC records. Please try again.", retry: true });
        }
      }
      return false;
    } finally {
      if (mounted.current && request === requests.current) setLoading(false);
    }
  }, [rejectAccess]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; controller.current?.abort(); readController.current?.abort(); exportController.current?.abort(); };
  }, []);

  useEffect(() => {
    // Reading the table never starts a sync. No storage flags, focus or reconnect triggers.
    load(INITIAL_QUERY);
  }, [load]);

  useEffect(() => {
    if (filterOpen || duplicatesOpen || syncing || selection || exporting || search.trim() === queryRef.current.search) return;
    const timer = setTimeout(() => {
      setNotice(null);
      load({ ...queryRef.current, page: 0, search: search.trim() });
    }, 350);
    return () => clearTimeout(timer);
  }, [search, filterOpen, duplicatesOpen, syncing, selection, exporting, load]);

  const queryPending = search.trim() !== query.search;
  const exportDisabled = !tableReady || total === 0 || queryPending || !!notice?.retry;
  const exportCsv = async () => {
    if (exportController.current || exportDisabled || loading || syncing || selection || filterOpen || duplicatesOpen) return;
    const abort = new AbortController(); exportController.current = abort;
    setExporting(true); setExportNotice(null);
    try {
      const result = await axios.get("/tlc/export", { params: tlcExportParams(queryRef.current), responseType: "blob", signal: abort.signal });
      if (mounted.current && !abort.signal.aborted) saveTlcCsv(requireTlcCsv(result));
    } catch (error) {
      if (!mounted.current || abort.signal.aborted) return;
      const data = await tlcExportErrorData(error);
      if (!mounted.current || abort.signal.aborted) return;
      const status = error?.response?.status;
      if ([401, 403].includes(status)) rejectAccess({ response: { status, data } });
      else if (status === 409 && data.code === "NO_MATCHING_RECORDS") {
        setExportNotice(TLC_EXPORT_EMPTY);
        await load(queryRef.current);
      } else setExportNotice(TLC_EXPORT_ERROR);
    } finally {
      if (exportController.current === abort) exportController.current = null;
      if (mounted.current) setExporting(false);
    }
  };

  const sync = async () => {
    if (running.current) return;
    running.current = true;
    setSyncing(true); setNotice({ state: "syncing", message: "Syncing TLC records. Last available data remains visible." });
    const abort = new AbortController(); controller.current = abort;
    let counts = { ...EMPTY_TLC_COUNTS };
    let failures = [];
    let cursor = { last_id: 0, limit: 200 };
    let run;
    try {
      do {
        const response = await axios.post("/tlc/sync.json", cursor, { signal: abort.signal, timeout: 60000 });
        const batch = parseTlcBatch(response.data, cursor.last_id);
        for (const key of Object.keys(counts)) counts[key] += batch[key];
        failures = failures.concat(batch.failures);
        run = batch.run_reference;
        if (batch.done) break;
        cursor = { last_id: batch.last_id, through_id: batch.through_id, mapping_revision: batch.mapping_revision,
          scope_revision: batch.scope_revision, run_reference: run, limit: 200 };
      } while (!abort.signal.aborted);
      if (!mounted.current || abort.signal.aborted) return;
      const state = tlcOutcome(counts);
      const successful = counts.created + counts.updated + counts.unchanged;
      setNotice({ state, message: state === "complete" ? `Sync complete. ${successful} TLC records confirmed.` :
        state === "partial" ? `Some records did not sync. ${successful} succeeded; ${counts.failed} need follow-up.` :
          `TLC sync failed. ${counts.failed} records need follow-up. Last valid data remains visible.`,
        failures, run });
      await load(queryRef.current);
    } catch (error) {
      if (mounted.current && error.code !== "ERR_CANCELED") {
        if (!rejectAccess(error)) {
          setNotice({ state: "failed", message: error?.response?.data?.message || error.message || "TLC sync failed. Use the cloud icon to retry safely.", run, failures });
          // Earlier batches may already be committed. Recheck access before displaying them.
          await load(queryRef.current);
        }
      }
    } finally {
      running.current = false;
      if (mounted.current) setSyncing(false);
    }
  };

  return <Box sx={{ pb: 7 }}>
    <Typography component="h1" sx={{ fontSize: 24, fontWeight: 750, letterSpacing: "-.025em" }}>TLC Dog and Cat Overview</Typography>
    <Typography color="text.secondary" sx={{ mt: .5, mb: 3, fontSize: 13 }}>Pet Owners counts submitted entries matching the table filters. All metrics respect your access permissions.</Typography>
    {notice ? <Alert role="status" severity={notice.state === "complete" ? "success" : notice.state === "syncing" ? "info" : notice.state === "partial" ? "warning" : "error"} sx={{ mb: 2 }} action={notice.retry ? <Button disabled={loading || syncing} onClick={() => { setNotice(null); load(retryQuery.current); }}>Try again</Button> : null}>
      {syncing ? <CircularProgress size={16} sx={{ mr: 1 }} /> : null}{notice.message}
      {notice.run ? <Typography variant="caption" display="block">Support reference: {notice.run}</Typography> : null}
      {notice.failures?.length ? <Box component="ul" sx={{ my: 0 }}>{notice.failures.map((item, index) =>
        <li key={`${item.source_row_id}-${index}`}>Source record {item.source_row_id}: {item.reason}</li>)}</Box> : null}
    </Alert> : null}
    {exportNotice ? <Alert role="status" severity={exportNotice === TLC_EXPORT_EMPTY ? "info" : "error"} sx={{ mb: 2 }}>{exportNotice}</Alert> : null}
    {exporting ? <CircularProgress aria-label="Exporting TLC CSV" size={24} /> : null}
    {loading ? <CircularProgress aria-label="Loading TLC records" size={24} /> : null}
    {allowed && overview ? <TlcMetricCards overview={overview} /> : null}
    <Paper variant="outlined" sx={{ borderRadius: 3, overflow: "hidden" }}>
    {allowed ? <><TlcToolbar search={search} onSearchChange={value => {
      requests.current++; readController.current?.abort(); setLoading(false); setExportNotice(null); setSearch(value);
    }} onFilter={() => { setExportNotice(null); setFilterOpen(true); }} onExport={exportCsv} exportDisabled={exportDisabled} exporting={exporting} onDuplicates={() => setDuplicatesOpen(true)} duplicateDisabled={!tableReady || queryPending} busy={syncing || !!selection || filterOpen || duplicatesOpen || exporting} loading={loading} />
    {tableReady && !loading && !queryPending && total === 0 ? <Typography role="status" sx={{ px: 2, pb: 1.5 }}>{TLC_EXPORT_EMPTY}</Typography> : null}
    <Typography component="p" aria-label="Applied TLC filters" color="text.secondary" sx={{ px: 2, pb: 1.5, fontSize: 12 }}>{tlcFilterSummary(query.filters)}</Typography></> : null}
    <TableContainer component={Paper} variant="outlined" tabIndex={0} role="region" aria-busy={loading} aria-label="TLC table — scroll horizontally for more columns" sx={{ borderRadius: 3, overflowX: "auto" }}>
      <Table size="small" aria-label="TLC Dog and Cat records" sx={{ minWidth: 1580 }}>
        <TableHead><TableRow>{TLC_HEADERS.map(([key, label]) => <TableCell key={key} sx={{ py: 2, whiteSpace: "nowrap", color: key.includes("dog") ? "#075985" : key.includes("cat") ? "#9d174d" : "#334155", bgcolor: key.includes("cat") ? "#fdf6f9" : "#f8fafc" }}>{label}</TableCell>)}<TableCell sx={{ py: 2, bgcolor: "#f8fafc" }}>Actions</TableCell></TableRow></TableHead>
        <TableBody>{rows.map(row => <TableRow key={row.id} data-source-id={row.eas_submission_id}>
          {TLC_HEADERS.map(([key]) => <TableCell key={key} sx={{ py: 2, fontSize: 12, minWidth: 110 }}>{row.values[key] ?? ""}</TableCell>)}
          <TableCell><TlcRowActions row={row} busy={loading || syncing || !!selection || duplicatesOpen || exporting} onAction={(action, selectedRow) => { setNotice(null); setSelection({ action, row: selectedRow }); }} /></TableCell>
        </TableRow>)}{!loading && rows.length === 0 ? <TableRow><TableCell colSpan={14} sx={{ textAlign: "center", py: 5, color: "text.secondary" }}>{notice?.retry ? "TLC records could not be loaded." : "No matching TLC submissions."}</TableCell></TableRow> : null}</TableBody>
      </Table>
    </TableContainer>
    <TablePagination component="div" count={total} page={query.page} rowsPerPage={100} rowsPerPageOptions={[100]}
      onPageChange={(_, next) => load({ ...queryRef.current, page: next })} disabled={loading || syncing || !!selection || filterOpen || duplicatesOpen || exporting} />
    </Paper>
    {allowed ? <SyncCloud disabled={loading || syncing || !!selection || filterOpen || duplicatesOpen || exporting} onClick={sync} label="Sync TLC records" /> : null}
    {allowed && filterOpen ? <TlcFilterDialog filters={query.filters} onClose={() => setFilterOpen(false)} onAccessError={rejectAccess} onApply={async filters => {
      const ok = await load({ page: 0, search: search.trim(), filters }, true);
      if (ok) { setFilterOpen(false); setNotice(null); }
      else throw new Error("Could not apply filters. Please try again.");
    }} /> : null}
    {allowed && duplicatesOpen ? <TlcDuplicateRecordsDialog onAccessError={rejectAccess} onClose={() => { setDuplicatesOpen(false); load(queryRef.current); }} /> : null}
    {selection ? <TlcActionDialog key={`${selection.row.id}-${selection.action}`} selection={selection} onClose={() => setSelection(null)} onAccessError={rejectAccess} onSaved={async title => {
      setSelection(null);
      setNotice({ state: "complete", message: `${title} saved.` });
      await load(queryRef.current);
    }} /> : null}
  </Box>;
}
