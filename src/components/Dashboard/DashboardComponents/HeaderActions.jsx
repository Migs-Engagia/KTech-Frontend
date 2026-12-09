import PropTypes from "prop-types";
import { Stack, Button, TextField } from "@mui/material";
import FilterListIcon from "@mui/icons-material/FilterList";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";

import LkCsvExport from "./LkCsvExport";
const HeaderActions = ({
  onFilterClick,
  onDuplicateClick,
  onSearchChange,
  searchQuery,
  filters,
  loading,
  sortModel,
  quality,
}) => {
  return (
    <>
      <Stack
        direction="row"
        mb={2}
        justifyContent="space-between"
        alignItems="center"
        sx={{ flexWrap: "wrap", gap: 1.5, p: 2, bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: 3 }}
      >
        <TextField
          size="small"
          variant="outlined"
          label="Search Raiser Name"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          sx={{ width: { xs: "100%", sm: 320 } }}
        />

        <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
          <Button
            variant="contained"
            startIcon={<FilterListIcon />}
            onClick={onFilterClick}
            disabled={loading}
          >
            Filter
          </Button>
          <Button
            variant="contained"
            startIcon={<ContentCopyIcon />}
            onClick={onDuplicateClick}
            disabled={loading}
          >
            Duplicate Records
          </Button>
          <LkCsvExport
            disabled={loading || !quality.export_allowed}
            query={{ search: searchQuery, filters, sort: sortModel[0] || {} }}
            revision={quality.results_revision}
            onStateChanged={quality.refresh}
          />
        </Stack>
      </Stack>
    </>
  );
};

HeaderActions.propTypes = {
  onFilterClick: PropTypes.func.isRequired,
  onDuplicateClick: PropTypes.func.isRequired,
  onSearchChange: PropTypes.func.isRequired,
  searchQuery: PropTypes.string.isRequired,
  filters: PropTypes.object.isRequired,
  loading: PropTypes.bool.isRequired,
  sortModel: PropTypes.array.isRequired,
  quality: PropTypes.object.isRequired,
};

export default HeaderActions;
