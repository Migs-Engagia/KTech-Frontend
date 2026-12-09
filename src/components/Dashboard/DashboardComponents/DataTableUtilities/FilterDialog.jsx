import PropTypes from "prop-types";
import { useLkApi } from "../../../../utils/lkProduct";
import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Stack,
  Button,
  Typography,
  Divider,
  Box,
  InputAdornment,
} from "@mui/material";

import LocationOnIcon from "@mui/icons-material/LocationOn";
import HowToRegIcon from "@mui/icons-material/HowToReg";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import CircularProgress from "@mui/material/CircularProgress";

import LKDateRangePicker from "./DateRangePickers/LKDateRangePicker";
import VisitDateRangePicker from "./DateRangePickers/VisitDateRangePicker";
import {
  getProvinceCities,
  isCityValidForProvince,
} from "../../../../utils/locationFilters";
const FilterDialog = ({
  open,
  onClose,
  onApply,
  filters,
  setFilters,
  filterOptions,
  setFilterOptions,
}) => {
  const axios = useLkApi();
  const [pendingFilters, setPendingFilters] = useState({
    province: "All",
    city: "All",
    qualityRaiser: "All",
    visited: "All",
    lkDateCreatedFrom: "",
    lkDateCreatedTo: "",
    visitDateFrom: "",
    visitDateTo: "",
  });

  const [loadingFilters, setLoadingFilters] = useState(false);
  const provinceCities = useMemo(() => filterOptions.provinceCities || {}, [filterOptions.provinceCities]);
  const availableCities = getProvinceCities(
    pendingFilters.province,
    provinceCities
  );

  const handleApply = () => {
    setFilters(pendingFilters);
    onApply();
  };

  const clearFilters = () => {
    setPendingFilters({
      province: "All",
      city: "All",
      qualityRaiser: "All",
      visited: "All",
      lkDateCreatedFrom: "",
      lkDateCreatedTo: "",
      visitDateFrom: "",
      visitDateTo: "",
    });
  };

  useEffect(() => {
    if (!open || filterOptions?.provinces?.length !== 0) return;
    let active = true;
    setLoadingFilters(true);
    axios.get("/dashboard/fetchFilterOptions.json")
      .then(({ data }) => { if (active) setFilterOptions(data.data); })
      .catch((error) => console.error("Error fetching filter options:", error))
      .finally(() => { if (active) setLoadingFilters(false); });
    return () => { active = false; };
  }, [open, filterOptions?.provinces?.length, axios, setFilterOptions]);

  useEffect(() => {
    if (open) {
      setPendingFilters((prev) => ({
        ...prev,
        ...filters,
      }));
    }
  }, [open, filters]);

  useEffect(() => {
    if (
      !isCityValidForProvince(
        pendingFilters.province,
        pendingFilters.city,
        provinceCities
      )
    ) {
      setPendingFilters((prev) => ({
        ...prev,
        city: "All",
      }));
    }
  }, [pendingFilters.province, pendingFilters.city, provinceCities]);

  const handleDisabled = () => {
    const lkDateCreatedFrom = pendingFilters.lkDateCreatedFrom;
    const lkDateCreatedTo = pendingFilters.lkDateCreatedTo;
    const visitDateFrom = pendingFilters.visitDateFrom;
    const visitDateTo = pendingFilters.visitDateTo;

    const status =
      (lkDateCreatedFrom != "" && lkDateCreatedTo === "") ||
      (visitDateFrom != "" && visitDateTo === "");
    return status;
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          <Typography variant="h6">Filter Raiser Table</Typography>
        </Box>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={3}>
          <Box>
            <Typography
              variant="subtitle1"
              gutterBottom
              sx={{ mb: 2 }}
              display="flex"
              alignItems="center"
              gap={1}
            >
              {loadingFilters && (
                <>
                  <CircularProgress size={16} />
                </>
              )}
              Province, City or Municipality
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Province"
                select
                fullWidth
                disabled={loadingFilters}
                value={pendingFilters.province}
                onChange={(e) =>
                  setPendingFilters((prev) => ({
                    ...prev,
                    province: e.target.value,
                    city: isCityValidForProvince(
                      e.target.value,
                      prev.city,
                      provinceCities
                    )
                      ? prev.city
                      : "All",
                  }))
                }
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LocationOnIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              >
                <MenuItem value="All">All</MenuItem>
                {filterOptions.provinces.map((prov) => (
                  <MenuItem key={prov} value={prov}>
                    {prov}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                label="City/Municipality"
                select
                fullWidth
                value={pendingFilters.city}
                disabled={loadingFilters}
                onChange={(e) =>
                  setPendingFilters((prev) => ({
                    ...prev,
                    city: e.target.value,
                  }))
                }
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LocationOnIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              >
                <MenuItem value="All">All</MenuItem>
                {availableCities.map((city) => (
                  <MenuItem key={city} value={city}>
                    {city}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </Box>

          <Divider />

          <Box>
            <Typography variant="subtitle1" gutterBottom sx={{ mb: 2 }}>
              Raiser Status
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Quality Raiser"
                select
                fullWidth
                value={pendingFilters.qualityRaiser}
                onChange={(e) =>
                  setPendingFilters((prev) => ({
                    ...prev,
                    qualityRaiser: e.target.value,
                  }))
                }
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <HowToRegIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              >
                <MenuItem value="All">All</MenuItem>
                <MenuItem value="Y">Yes</MenuItem>
                <MenuItem value="N">No</MenuItem>
              </TextField>

              <TextField
                label="Visited"
                select
                fullWidth
                value={pendingFilters.visited}
                onChange={(e) =>
                  setPendingFilters((prev) => ({
                    ...prev,
                    visited: e.target.value,
                  }))
                }
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EventAvailableIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              >
                <MenuItem value="All">All</MenuItem>
                <MenuItem value="Y">Yes</MenuItem>
                <MenuItem value="N">No</MenuItem>
              </TextField>
            </Stack>
          </Box>

          <Divider />

          <Box>
            <Typography variant="subtitle1" gutterBottom sx={{ mb: 2 }}>
              LK Date Created
            </Typography>
            <LKDateRangePicker
              pendingFilters={pendingFilters}
              setPendingFilters={setPendingFilters}
            />
          </Box>
          <Box>
            <Typography variant="subtitle1" gutterBottom>
              Date Visited
            </Typography>
            <VisitDateRangePicker
              pendingFilters={pendingFilters}
              setPendingFilters={setPendingFilters}
            />
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="outlined" color="error">
          Cancel
        </Button>
        <Button onClick={clearFilters} variant="outlined" color="error">
          Clear Filters
        </Button>
        <Button
          variant="contained"
          onClick={handleApply}
          disabled={handleDisabled()}
        >
          Apply Filters
        </Button>
      </DialogActions>
    </Dialog>
  );
};

FilterDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onApply: PropTypes.func.isRequired,
  filters: PropTypes.object.isRequired,
  setFilters: PropTypes.func.isRequired,
  filterOptions: PropTypes.shape({ provinces: PropTypes.array, provinceCities: PropTypes.object }).isRequired,
  setFilterOptions: PropTypes.func.isRequired,
};
export default FilterDialog;
