import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import PersonAddAlt1OutlinedIcon from "@mui/icons-material/PersonAddAlt1Outlined";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import Tooltip from "@mui/material/Tooltip";
import { TLC_ACTIONS } from "../../utils/tlcActions";

/** Search/filter share the main TLC query; export/duplicate consumers remain separate tasks. */
export default function TlcToolbar({ search, onSearchChange, onFilter, onExport, exportDisabled, exporting, onDuplicates, duplicateDisabled, busy, loading }) {
  return <Box sx={{ p: 2, pb: 1.5 }}>
    <Typography component="h2" sx={{ fontWeight: 750, fontSize: 19 }}>TLC Submissions</Typography>
    <Box role="toolbar" aria-label="TLC submissions tools" sx={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 1.5, mt: 1.5 }}>
      <TextField disabled={busy} value={search} onChange={event => onSearchChange(event.target.value)} size="small" label="Search Pet Owner" inputProps={{ maxLength: 255 }} sx={{ width: { xs: "100%", sm: 280 } }} />
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <Button disabled={busy || loading} variant="outlined" onClick={onFilter}>Filter</Button>
        <Button disabled={busy || loading || duplicateDisabled} variant="outlined" onClick={onDuplicates}>Duplicate Records</Button>
        <Button disabled={busy || loading || exportDisabled} variant="outlined" onClick={onExport} aria-busy={exporting}>CSV Out</Button>
      </Box>
    </Box>
  </Box>;
}

/** Eligibility is returned by the server; every save independently rechecks it. */
export function TlcRowActions({ row, busy, onAction }) {
  const icons = [CalendarMonthOutlinedIcon, PersonAddAlt1OutlinedIcon, ShoppingBagOutlinedIcon, ContentCopyOutlinedIcon];
  const permitted = [row.capabilities?.editable, row.capabilities?.editable && !!row.date_of_visit,
    row.capabilities?.bags, row.capabilities?.duplicate];
  return <Box sx={{ display: "flex", whiteSpace: "nowrap" }}>
    {TLC_ACTIONS.map(([action, label], i) => {
      const Icon = icons[i];
      return <Tooltip key={action} title={!row.capabilities?.editable ? row.capabilities?.reason || "View only" : label}><span><IconButton disabled={busy || !permitted[i]} size="small" aria-label={label} onClick={() => onAction(action, row)}><Icon fontSize="small" /></IconButton></span></Tooltip>;
    })}
  </Box>;
}
const required = (props, name, component) => props[name] == null ? new Error(`${component}: ${name} is required.`) : null;
TlcToolbar.propTypes = { search: required, onSearchChange: required, onFilter: required, busy: required, loading: required, onExport: required, exportDisabled: required, exporting: required, onDuplicates: required, duplicateDisabled: required };
TlcRowActions.propTypes = { row: required, busy: required, onAction: required };
