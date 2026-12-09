import PropTypes from "prop-types";
import useQualityResults from "./useQualityResults";
import QualityResultsStatus from "./DashboardComponents/QualityResultsStatus";
import { useState, useEffect, useRef, useCallback } from "react";
import { Box } from "@mui/material";

import { useLkApi, useLkBusy } from "../../utils/lkProduct";

import HeaderActions from "./DashboardComponents/HeaderActions";
import DashboardTable from "./DashboardComponents/DashboardTable";
import DashboardModals from "./DashboardComponents/DashboardModals";
import FilterDialog from "./DashboardComponents/DataTableUtilities/FilterDialog";
import RecruitmentDashboardGuide from "./DashboardComponents/Card/RecruitmentDashboardGuide";

import ProgressModal from "./../ProgressModal";
import SuccessErrorModal from "./../SuccessErrorModal";
import UploadToKTechRaisers from "./../UploadToKTechRaisers";

import SyncCloud from "../SyncCloud";

import { useNavigate } from "react-router-dom";

const Dashboard = ({ user, productLine }) => {
  const axios = useLkApi();
  const navigate = useNavigate();
  const quality = useQualityResults(user);
  const [displayedRevision, setDisplayedRevision] = useState(null);
  const listAbort = useRef(null);
  useEffect(() => () => listAbort.current?.abort(), []);
  const [openModal, setOpenModal] = useState("");
  const [activeRow, setActiveRow] = useState(null);

  const [data, setData] = useState([]);
  const [sortModel, setSortModel] = useState([]);
  const [loading, setLoading] = useState(true);

  const [progressLoading, setProgressLoading] = useState(false);
  const [uploadFormRecords, setUploadFormRecords] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  useLkBusy(progressLoading || uploadFormRecords === true || uploadFormRecords === "true");

  const [metrics, setMetrics] = useState({
    recruited: 0,
    wip: 0,
    qualityRaisers: 0,
    totalRaisers: 0,
  });

  const [resultModal, setResultModal] = useState({
    open: false,
    type: "success",
    message: "",
  });

  const showResultModal = (type, message) => {
    setResultModal({
      open: true,
      type,
      message,
    });
  };

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
  });

  const [filterOptions, setFilterOptions] = useState({
    provinces: [],
    cities: [],
    municipalities: [],
    provinceCities: {},
  });

  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [filters, setFilters] = useState({
    province: "All",
    city: "All",
    qualityRaiser: "All",
    visited: "All",
  });

  const fetchRecruitmentData = useCallback(async () => {
    listAbort.current?.abort();
    const current = new AbortController(); listAbort.current = current;
    try {
      setLoading(true);
      const response = await axios.post(
        "/dashboard/fetchRecruitmentLists.json",
        {
          page: pagination.page,
          limit: pagination.limit,
          search: searchQuery.trim(),
          filters: filters,
          sort: sortModel[0] || {},
        },
        { signal: current.signal }
      );

      if (current.signal.aborted) return;
      const { data } = response.data;

      setData(data);
      if (quality.state === "ready") setDisplayedRevision(quality.results_revision);
      setPagination((prev) => ({
        ...prev,
        total: response?.data?.pagination?.total || 0,
      }));
    } catch (error) {
      if (current.signal.aborted) return;
      if (error.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/signin");
      }
      console.error("Error fetching recruitment data:", error);
    } finally {
      if (!current.signal.aborted) setLoading(false);
    }
  }, [pagination.page, pagination.limit, searchQuery, filters, sortModel, quality.state, quality.results_revision, navigate, axios]);

  const fetchDashboardMetrics = useCallback(async () => {
    try {
      const response = await axios.get("/dashboard/fetchDashboardMetrics.json");

      if (response.status === 200) {
        const metrics = response.data.dashboard;
        setMetrics(metrics);
      }
    } catch (error) {
      console.error("Error fetching dashboard metrics", error);
    }
  }, [axios]);

  useEffect(() => {
    if (uploadFormRecords === null) {
      setUploadFormRecords(localStorage.getItem("upload_form_records"));
    }
    if (uploadFormRecords === "false" || uploadFormRecords === false) {
      fetchRecruitmentData();
      fetchDashboardMetrics();
    }
  }, [uploadFormRecords, fetchRecruitmentData, fetchDashboardMetrics]);

  const handleSortModelChange = (model) => {
    setSortModel(model);
  };

  const handleActionClick = (type, row) => {
    setActiveRow(row);
    setOpenModal(type);
  };

  const handleCloseModal = () => {
    setOpenModal("");
    setActiveRow(null);
  };

  const handleSaveHandlers = {
    date: async (data) => {
      try {
        const payload = { data };
        setProgressLoading(true);

        const response = await axios.post(
          "/dashboard/saveDateVisited.json",
          payload
        );
        if (response.data?.success) {
          showResultModal("success", response.data.message);
          fetchRecruitmentData();
          fetchDashboardMetrics();
        } else {
          showResultModal(
            "error",
            response.data?.message || "Failed to save Date of Visit."
          );
        }
      } catch {
        showResultModal(
          "error",
          "Something went wrong while saving Date of Visit."
        );
      } finally {
        setProgressLoading(false);
      }
    },

    recruit: async (data) => {
      try {
        const payload = { data };
        setProgressLoading(true);

        const response = await axios.post(
          "/dashboard/saveRecruitmentStatus.json",
          payload
        );

        if (response.data?.success) {
          showResultModal("success", response.data.message);
          fetchRecruitmentData();
          fetchDashboardMetrics();
        } else {
          showResultModal(
            "error",
            response.data?.message || "Failed to save recruitment."
          );
        }
      } catch (err) {
        showResultModal("error", err.response.data.message);
      } finally {
        setProgressLoading(false);
      }
    },

    bags: async (data, row) => {
      try {
        const payload = {
          id: row.id,
          bags_per_month: data.bagsPerMonth,
        };

        setProgressLoading(true);

        const response = await axios.post(
          "/dashboard/saveMonthlyBags.json",
          payload
        );

        if (response.data?.success) {
          showResultModal("success", response.data.message || "Bags saved.");
          fetchRecruitmentData();
          fetchDashboardMetrics();
        } else {
          showResultModal(
            "error",
            response.data?.message || "Failed to save bags purchased."
          );
        }
      } catch (err) {
        showResultModal(
          "error",
          err?.response?.data?.message ||
            "Something went wrong while saving bags."
        );
      } finally {
        setProgressLoading(false);
      }
    },

    duplicate: async (data, row) => {
      try {
        const payload = {
          id: row.id,
          remarks: data.remarks,
        };

        setProgressLoading(true);

        const response = await axios.post(
          "/dashboard/tagAsDuplicate.json",
          payload
        );

        if (response.data?.success) {
          showResultModal("success", response.data.message || "Entry tagged as duplicate successfully.");
          fetchRecruitmentData();
          fetchDashboardMetrics();
        } else {
          showResultModal(
            "error",
            response.data?.message || "Failed to tag entry as duplicate."
          );
        }
      } catch (err) {
        showResultModal(
          "error",
          err?.response?.data?.message ||
            "Something went wrong while tagging as duplicate."
        );
      } finally {
        setProgressLoading(false);
      }
    },
  };

  const handleMarkAsUploaded = async () => {
    setUploadFormRecords("true");
    setPagination({
      page: 1,
      limit: 10,
      total: 0,
    });
  };

  return (
    <Box>
      <RecruitmentDashboardGuide metrics={metrics} />
      <QualityResultsStatus status={quality} />
      
      <HeaderActions
        onFilterClick={() => setFilterModalOpen(true)}
        onDuplicateClick={() => setOpenModal("duplicateRecords")}
        onSearchChange={(query) => {
          setSearchQuery(query);
          setPagination((prev) => ({ ...prev, page: 1 }));
        }}
        searchQuery={searchQuery}
        filters={filters}
        loading={loading}
        sortModel={sortModel}
        quality={{ ...quality, export_allowed: quality.export_allowed && displayedRevision === quality.results_revision }}
      />

      <DashboardTable
        data={data}
        productLine={productLine}
        onAction={handleActionClick}
        loading={loading}
        pagination={pagination}
        setPagination={setPagination}
        sortModel={sortModel}
        setSortModel={handleSortModelChange}
      />

      <DashboardModals
        openModal={openModal}
        row={activeRow}
        onClose={handleCloseModal}
        onSaveHandlers={handleSaveHandlers}
      />

      <FilterDialog
        open={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        onApply={() => setFilterModalOpen(false)}
        filters={filters}
        setFilters={setFilters}
        filterOptions={filterOptions}
        setFilterOptions={setFilterOptions}
      />

      <ProgressModal open={progressLoading} message="Saving Record..." />

      <SuccessErrorModal
        open={resultModal.open}
        type={resultModal.type}
        message={resultModal.message}
        onClose={() => setResultModal({ ...resultModal, open: false })}
      />

      <UploadToKTechRaisers
        showResultModal={showResultModal}
        uploadFormRecords={uploadFormRecords}
        setUploadFormRecords={setUploadFormRecords}
      />

      <SyncCloud disabled={loading} onClick={handleMarkAsUploaded} />
    </Box>
  );
};

Dashboard.propTypes = { user: PropTypes.object.isRequired, productLine: PropTypes.string.isRequired };

export default Dashboard;
