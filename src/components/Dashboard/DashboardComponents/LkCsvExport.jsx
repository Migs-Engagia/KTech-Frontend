import { useRef, useState } from "react";
import { Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from "@mui/material";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import PropTypes from "prop-types";
import { useLkApi } from "../../../utils/lkProduct";
import { requireTlcCsv, saveTlcCsv, tlcExportErrorData } from "../../../utils/tlcExport";

export default function LkCsvExport({ disabled, query, revision, onStateChanged }) {
  const axios = useLkApi();
  const inFlight = useRef(false);
  const [state, setState] = useState({ open: false, busy: false, error: "" });
  const download = async () => {
    if (disabled || inFlight.current) return;
    inFlight.current = true;
    setState({ open: true, busy: true, error: "" });
    try {
      const response = await axios.post("/dashboard/fetchRecruitmentListsCSV.json", { ...query, format: "csv", results_revision: revision }, { responseType: "blob", timeout: 120000 });
      saveTlcCsv(requireTlcCsv(response), "Raisers.csv");
      setState({ open: false, busy: false, error: "" });
    } catch (error) {
      const data = await tlcExportErrorData(error);
      setState({ open: true, busy: false, error: data.message || "CSV export failed. Please try again." });
      onStateChanged();
    } finally { inFlight.current = false; }
  };
  return <>
    <Button variant="contained" startIcon={<FileDownloadIcon />} disabled={disabled || state.busy} onClick={download}>CSV Out</Button>
    <Dialog open={state.open} onClose={() => { if (!state.busy) setState(s => ({ ...s, open: false })); }} maxWidth="xs" fullWidth>
      <DialogTitle>Exporting CSV</DialogTitle><DialogContent>
        {state.busy ? <Stack direction="row" spacing={2} alignItems="center"><CircularProgress size={24} /><Typography>Preparing the complete matching results…</Typography></Stack> : <Alert severity="error">{state.error}</Alert>}
      </DialogContent><DialogActions><Button disabled={state.busy} onClick={() => setState(s => ({ ...s, open: false }))}>Close</Button></DialogActions>
    </Dialog>
  </>;
}
LkCsvExport.propTypes = { disabled: PropTypes.bool.isRequired, query: PropTypes.object.isRequired, revision: PropTypes.string, onStateChanged: PropTypes.func.isRequired };
