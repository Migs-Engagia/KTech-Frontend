import Fab from "@mui/material/Fab";
import CloudUpload from "@mui/icons-material/CloudUpload";
import PropTypes from "prop-types";

/** The existing bottom-left sync affordance, shared by the active Portal view. */
export default function SyncCloud({ disabled = false, onClick, label = "Sync records" }) {
  return <Fab color="primary" disabled={disabled} onClick={onClick} aria-label={label} title={label}
    sx={{ position: "fixed", bottom: 24, left: 24, zIndex: 1000 }}>
    <CloudUpload />
  </Fab>;
}

SyncCloud.propTypes = { disabled: PropTypes.bool, onClick: PropTypes.func.isRequired, label: PropTypes.string };
