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
import { EMPTY_TLC_FILTERS, validateTlcFilters } from "../../utils/tlcFilters";
import { isCityValidForProvince } from "../../utils/locationFilters";

export default function TlcFilterDialog({ filters, onApply, onClose, onAccessError }) {
  const [draft, setDraft] = useState(() => ({ ...filters }));
  const [options, setOptions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(0);
  const active = useRef(false), savingRef = useRef(false);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  useEffect(() => {
    const abort = new AbortController(); setLoading(true); setMessage("");
    axios.get("/tlc/filter-options.json", { signal: abort.signal }).then(response => {
      const data = response.data?.data;
      if (response.data?.success !== true || !Array.isArray(data?.provinces) || !Array.isArray(data?.cities) || !data?.provinceCities) throw new Error("Could not load filter options.");
      if (!abort.signal.aborted) setOptions(data);
    }).catch(error => {
      if (!abort.signal.aborted) { onAccessError(error); setMessage("Could not load filter options. Please try again."); }
    }).finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [retry, onAccessError]);

  const update = (key, value) => {
    setErrors({}); setMessage("");
    setDraft(previous => ({ ...previous, [key]: value,
      ...(key === "province" && !isCityValidForProvince(value, previous.city, options?.provinceCities) ? { city: "All" } : {}) }));
  };
  const apply = async () => {
    if (savingRef.current || !options) return;
    const validation = validateTlcFilters(draft, options, filters); setErrors(validation); setMessage("");
    if (Object.keys(validation).length) return;
    savingRef.current = true; setSaving(true);
    try { await onApply({ ...draft }); }
    catch (error) {
      if (active.current) { setErrors(error.response?.data?.errors ?? {}); setMessage(error.response?.data?.message || "Could not apply filters. Please try again."); }
    } finally { savingRef.current = false; if (active.current) setSaving(false); }
  };
  const cities = draft.province === "All" ? options?.cities ?? [] : options?.provinceCities[draft.province] ?? [];
  const disabled = loading || saving;
  const select = (key, label, items) => <TextField key={key} select fullWidth size="small" label={label} value={draft[key]} disabled={disabled || !options} error={!!errors[key]} helperText={errors[key]} onChange={event => update(key, event.target.value)}>
    {items.map(([value, text]) => <MenuItem key={value} value={value}>{text}</MenuItem>)}
    {!items.some(([value]) => value === draft[key]) ? <MenuItem value={draft[key]}>{draft[key]}</MenuItem> : null}
  </TextField>;
  const date = (key, label) => <TextField key={key} type="date" fullWidth size="small" label={label} value={draft[key]} disabled={disabled} error={!!errors[key]} helperText={errors[key]} InputLabelProps={{ shrink: true }} onChange={event => update(key, event.target.value)} />;

  return <Dialog open onClose={saving ? undefined : onClose} fullWidth maxWidth="md" aria-labelledby="tlc-filter-title" PaperProps={{ sx: { borderRadius: 3, maxWidth: 760 } }}>
    <DialogTitle id="tlc-filter-title" sx={{ pb: 1 }}>Filter TLC Table</DialogTitle>
    <DialogContent>
      <Typography color="text.secondary" variant="body2" sx={{ mb: 3 }}>Applies to permitted rows. Search text stays in place.</Typography>
      {loading ? <CircularProgress aria-label="Loading TLC filter options" size={24} sx={{ mb: 2 }} /> : null}
      {message ? <Alert severity="error" sx={{ mb: 2 }} action={!options ? <Button onClick={() => setRetry(value => value + 1)}>Try again</Button> : null}>{message}</Alert> : null}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 3, pt: 1 }}>
        {select("species", "Species", [["all", "All"], ["dog", "Dog"], ["cat", "Cat"]])}
        {select("visited", "Visited", [["All", "All"], ["Y", "Yes"], ["N", "No"]])}
        {select("province", "Province", [["All", "All"], ...(options?.provinces ?? []).map(value => [value, value])])}
        {select("city", "City or Municipality", [["All", "All"], ...cities.map(value => [value, value])])}
        {date("lkDateCreatedFrom", "LK Date Created From")}{date("lkDateCreatedTo", "LK Date Created To")}
        {date("visitDateFrom", "Visit Date From")}{date("visitDateTo", "Visit Date To")}
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>Search + all selected filters are applied together.</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Clear Filters resets the modal fields. The Pet Owner search stays.</Typography>
    </DialogContent>
    <DialogActions sx={{ mx: 3, px: 0, py: 2, borderTop: "1px solid", borderColor: "divider", flexWrap: "wrap", gap: 1 }}>
      <Button variant="outlined" disabled={saving} onClick={onClose}>Cancel</Button>
      <Button variant="outlined" disabled={saving} onClick={() => { setDraft({ ...EMPTY_TLC_FILTERS }); setErrors({}); setMessage(""); }}>Clear Filters</Button>
      <Button variant="contained" disabled={disabled || !options} onClick={apply}>{saving ? "Applying…" : "Apply Filters"}</Button>
    </DialogActions>
  </Dialog>;
}

const required = (props, name, component) => props[name] == null ? new Error(`${component}: ${name} is required.`) : null;
TlcFilterDialog.propTypes = { filters: required, onApply: required, onClose: required, onAccessError: required };
