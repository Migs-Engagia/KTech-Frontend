import { useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import axios from "../../utils/axiosInstance";
import { actionPayload, TLC_ACTIONS } from "../../utils/tlcActions";

const QUARTERS = ["January February March", "April May June", "July August September", "October November December"].map(x => x.split(" "));
const blankForm = () => ({ date: "", status: 0, remarks: "", freeItems: "", months: {} });

export default function TlcActionDialog({ selection, onClose, onSaved, onAccessError }) {
  const { row, action } = selection;
  const [year, setYear] = useState(new Date().getFullYear());
  const [yearInput, setYearInput] = useState(String(new Date().getFullYear()));
  const [state, setState] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);
  const savingRef = useRef(false);
  const active = useRef(true);
  const [refresh, setRefresh] = useState(0);
  const title = TLC_ACTIONS.find(([key]) => key === action)[1];

  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true); setState(null); setError(""); setPending(null);
    axios.get(`/tlc/row-actions/${row.id}.json`, { params: { year }, signal: abort.signal })
      .then(response => {
        const data = response.data?.data;
        if (response.data?.success !== true || data?.id !== Number(row.id) || data.year !== year || !data.capabilities || !data.months) throw new Error("Could not confirm the selected submission.");
        if (abort.signal.aborted) return;
        setState(data);
        setForm({ date: action === "visit-date" ? (data.date_of_visit?.slice(0, 10) ?? "") : (data.date_recruited ?? ""),
          status: data.recruitment_status, remarks: action === "duplicate" ? "" : (data.recruitment_remarks ?? ""), freeItems: data.recruitment_free_items ?? "",
          months: Object.fromEntries(Object.entries(data.months).map(([month, entry]) => [month, entry.kilos ?? ""])) });
      }).catch(err => {
        if (abort.signal.aborted) return;
        onAccessError(err);
        setError(err.response?.data?.message || err.message || "Could not load this action.");
      }).finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [row.id, action, year, refresh, onAccessError]);

  const permission = action === "visit-date" ? "visit" : action === "bags-purchase" ? "bags" : action;
  const editable = state?.capabilities?.[permission] === true;
  const update = (key, value) => { setForm(prev => ({ ...prev, [key]: value })); setError(""); };
  const confirm = () => {
    try { setPending(actionPayload(action, form, state)); setError(""); }
    catch (err) { setError(err.message); }
  };
  const save = async () => {
    if (savingRef.current || !pending || !editable) return;
    savingRef.current = true; setSaving(true); setError("");
    try {
      const response = await axios.post(`/tlc/row-actions/${row.id}/${action}.json`, pending);
      if (response.data?.success !== true || response.data?.data?.id !== Number(row.id)) throw new Error("Could not confirm the save. Reload the action to check its current state.");
      if (active.current) await onSaved(title);
    } catch (err) {
      if (active.current) {
        onAccessError(err); setPending(null);
        setError(err.response?.data?.message || err.message || "Could not confirm the save. Reload the action before retrying.");
      }
    } finally {
      savingRef.current = false;
      if (active.current) setSaving(false);
    }
  };

  return <>
    <Dialog open onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth aria-labelledby="tlc-action-title">
      <DialogTitle id="tlc-action-title">{title}</DialogTitle>
      <DialogContent>
        <Typography variant="caption" component="p" sx={{ mb: 2, overflowWrap: "anywhere" }}>Submission: {row.eas_submission_id}</Typography>
        {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
        {action === "bags-purchase" ? <><TextField label="Year" type="number" value={yearInput} disabled={loading || saving} onChange={e => setYearInput(e.target.value)} onBlur={() => {
          if (/^[1-9][0-9]{3}$/.test(yearInput)) setYear(Number(yearInput));
          else { setYearInput(String(year)); setError("Enter a four-digit year."); }
        }} inputProps={{ min: 1000, max: 9999 }} size="small" sx={{ my: 1 }} /><Alert severity="info" sx={{ my: 1 }}>Enter actual purchased quantity <strong>in kilos</strong> for each month. No target or bag conversion.</Alert></> : null}
        {loading ? <CircularProgress aria-label="Loading action" size={24} /> : state ? <Box component="fieldset" disabled={!editable || saving} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
          {!editable ? <Alert severity="info" sx={{ my: 1 }}>{!state.capabilities.editable ? state.capabilities.reason : action === "visit-date" ? "Visit Date is saved and cannot be changed." : action === "recruitment" ? "Recruited status is saved and cannot be changed." : "A saved visit and Recruited status are required."}</Alert> : null}
          {action === "visit-date" ? <><Typography variant="body2" sx={{ my: 2 }}>This cannot be edited after a successful save.</Typography><TextField fullWidth required type="date" label="Date of Visit" value={form.date} onChange={e => update("date", e.target.value)} inputProps={{ min: state.source_created_date ?? undefined }} InputLabelProps={{ shrink: true }} />{state.date_of_visit_input ? <Typography variant="caption">Date of Input: {state.date_of_visit_input}</Typography> : null}</> : null}
          {action === "recruitment" ? <>
            <TextField fullWidth select disabled={!editable || saving} label="Recruitment Status" value={form.status} onChange={e => update("status", Number(e.target.value))} sx={{ mt: 1, mb: 2 }}><MenuItem value={0} disabled>Select Status</MenuItem><MenuItem value={3}>Not Recruited</MenuItem><MenuItem value={1}>Work in Progress</MenuItem><MenuItem value={2}>Recruited</MenuItem></TextField>
            {form.status === 1 ? <TextField fullWidth required multiline rows={4} label="Remarks" value={form.remarks} onChange={e => update("remarks", e.target.value)} inputProps={{ maxLength: 255 }} /> : null}
            {form.status === 2 ? <><TextField fullWidth required type="date" label="Recruitment Date" value={form.date} onChange={e => update("date", e.target.value)} inputProps={{ min: state.source_created_date ?? undefined }} InputLabelProps={{ shrink: true }} sx={{ mb: 2 }} /><TextField fullWidth required multiline rows={4} label="Free Items" value={form.freeItems} onChange={e => update("freeItems", e.target.value)} inputProps={{ maxLength: 255 }} /></> : null}
          </> : null}
          {action === "bags-purchase" ? QUARTERS.map((months, q) => <Box key={q} sx={{ mt: 3 }}><Typography component="h3" fontWeight={700}>Q{q + 1}: {months[0]}–{months[2]}</Typography>{months.map((month, index) => {
            const key = q * 3 + index + 1;
            return <Box key={key} sx={{ mt: 1.5 }}><TextField fullWidth label={`${month} (in kilos)`} value={form.months[key] ?? ""} onChange={e => update("months", { ...form.months, [key]: e.target.value })} inputProps={{ inputMode: "decimal" }} size="small" /><Typography variant="caption" color="text.secondary">{state.months[key]?.modified ? `Last modified: ${state.months[key].modified}` : "Not modified"}</Typography></Box>;
          })}</Box>) : null}
          {action === "duplicate" ? <><Typography sx={{ mb: 2 }}>Tag this submission as duplicate? It will leave the main TLC table. Its source record will be kept.</Typography><TextField fullWidth required multiline rows={4} label="Remarks" value={form.remarks} onChange={e => update("remarks", e.target.value)} inputProps={{ maxLength: 255 }} /></> : null}
        </Box> : null}
      </DialogContent>
      <DialogActions><Button disabled={loading || saving} onClick={() => setRefresh(x => x + 1)}>Reload action</Button><Button disabled={saving} onClick={onClose}>{action === "duplicate" || action === "bags-purchase" ? "Cancel" : "Close"}</Button>{editable ? <Button variant="contained" disabled={loading || saving || (action === "bags-purchase" && Number(yearInput) !== state.year)} onClick={confirm}>Save</Button> : null}</DialogActions>
    </Dialog>
    <Dialog open={!!pending} onClose={saving ? undefined : () => setPending(null)} aria-labelledby="tlc-confirm-title"><DialogTitle id="tlc-confirm-title">Confirm {title}</DialogTitle><DialogContent>Save this action for submission {row.eas_submission_id}?</DialogContent><DialogActions><Button disabled={saving} onClick={() => setPending(null)}>Cancel</Button><Button variant="contained" disabled={saving} onClick={save}>{saving ? "Saving…" : "Confirm Save"}</Button></DialogActions></Dialog>
  </>;
}

const required = (props, name, component) => props[name] == null ? new Error(`${component}: ${name} is required.`) : null;
TlcActionDialog.propTypes = { selection: required, onClose: required, onSaved: required, onAccessError: required };
