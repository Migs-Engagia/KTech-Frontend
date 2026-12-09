import { Alert, Button, CircularProgress, Stack, Typography } from "@mui/material";
import dayjs from "dayjs";
import PropTypes from "prop-types";
export default function QualityResultsStatus({ status }) {
  const label = values => values.map(value => dayjs(`${value}-01`).format("MMMM YYYY")).join(", ");
  return <Stack spacing={1} sx={{ mb: 2 }} aria-live="polite">
    {status.checking && <Typography variant="body2"><CircularProgress size={14} sx={{ mr: 1 }} />Checking result status…</Typography>}
    {status.state === "updating" && <Alert severity="info" icon={<CircularProgress size={20} />}><b>Updating {label(status.months)} results…</b><br />Showing last complete results when available. CSV Out will be available after the update.</Alert>}
    {status.failed_months?.length > 0 && <Alert severity="error">Couldn’t update {label(status.failed_months)} results. Please try again later. Showing last complete results; CSV Out is unavailable until the update succeeds.</Alert>}
    {status.error && <Alert severity="error" action={<Button onClick={status.refresh}>Try again</Button>}>{status.error}</Alert>}
  </Stack>;
}
QualityResultsStatus.propTypes = { status: PropTypes.object.isRequired };
