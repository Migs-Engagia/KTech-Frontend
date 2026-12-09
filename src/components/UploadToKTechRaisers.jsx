import PropTypes from "prop-types";
import { useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Typography,
  CircularProgress,
  Box,
} from "@mui/material";
import { useLkApi } from "../utils/lkProduct";
import { isLegacyEmptyAnswersStop, parseBatchProgress } from "../utils/syncProgress";

const UploadToKtechRaisers = ({
  showResultModal,
  uploadFormRecords,
  setUploadFormRecords,
}) => {
  const axios = useLkApi();
  const [total, setTotal] = useState(null);
  const [processed, setProcessed] = useState(0);
  const [uploaded, setUploaded] = useState(0);
  const [failed, setFailed] = useState(0);
  const [uploading, setUploading] = useState(false);
  const BATCH_SIZE = 200;

  const abortRef = useRef(false);
  const startUploadRef = useRef(null);

  useEffect(() => {
    return () => {
      abortRef.current = true;
    };
  }, []);

  useEffect(() => {
    if (uploadFormRecords === true || uploadFormRecords === "true") {
      const run = async () => {
        await startUploadRef.current();
        setUploadFormRecords("false");
        localStorage.setItem("upload_form_records", "false");
      };
      run();
    }
  }, [uploadFormRecords, setUploadFormRecords]);

  const startUpload = async () => {
    abortRef.current = false;
    setUploading(true);
    setProcessed(0);
    setUploaded(0);
    setFailed(0);

    try {
      const res = await axios.get("/KTechRaisers/countKtechToUpload.json");
      if (typeof res.data !== "object" || res.data === null) {
        throw new Error("Backend returned a non-JSON response. Check the backend error log.");
      }
      if (res.data?.success !== true) {
        throw new Error(res.data?.message || "Failed to get pending count.");
      }
      const count = Number(res.data.count);
      if (!Number.isInteger(count) || count < 0) {
        throw new Error("Backend returned an invalid pending count.");
      }
      setTotal(count);
      if (count === 0) {
        showResultModal("success", "No records to upload.");
        return;
      }

      let cursor = 0;
      let scanned = 0;
      let saved = 0;
      let skipped = 0;
      let ignored = 0;

      while (!abortRef.current) {
        const batch = await axios.post(
          "/KTechRaisers/upload-from-answered-forms.json",
          { limit: BATCH_SIZE, last_id: cursor },
          { timeout: 60000 }
        );
        if (typeof batch.data !== "object" || batch.data?.success !== true) {
          throw new Error(
            typeof batch.data === "string"
              ? "Backend returned a non-JSON response. Check the backend error log."
              : batch.data?.message || "Batch upload failed."
          );
        }

        const { processedCount, uploadedCount, failedCount, ignoredCount, lastProcessedId } = parseBatchProgress(batch.data);
        if (processedCount === 0) break;
        if (lastProcessedId <= cursor) {
          throw new Error("Batch cursor did not advance; sync stopped to avoid a loop.");
        }

        cursor = lastProcessedId;
        scanned += processedCount;
        saved += uploadedCount;
        skipped += failedCount;
        ignored += ignoredCount;
        setProcessed(scanned);
        setUploaded(saved);
        setFailed(skipped);
        if (isLegacyEmptyAnswersStop({ uploadedCount, failedCount, ignoredCount })) break;
        if (processedCount < BATCH_SIZE) break;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      if (abortRef.current) return;
      const remainingRes = await axios.get("/KTechRaisers/countKtechToUpload.json");
      const remaining = remainingRes.data?.success ? Number(remainingRes.data.count) : "unknown";
      showResultModal(
        skipped > 0 ? "error" : "success",
        ignored > 0 && skipped === 0
          ? `Sync completed (${saved} record/s synced).`
          : `Sync finished: ${saved} synced, ${skipped} skipped, ${remaining} still pending.`
      );
    } catch (err) {
      const backendMessage = err.response?.data?.message;
      const nonJsonResponse = typeof err.response?.data === "string";
      showResultModal("error", backendMessage || (
        nonJsonResponse
          ? `Backend returned a non-JSON response (HTTP ${err.response.status}). Check the backend error log.`
          : err.message || "Sync failed."
      ));
    } finally {
      setUploading(false);
    }
  };

  startUploadRef.current = startUpload;

  const getPercentage = () =>
    total ? Math.min(100, Math.round((processed / total) * 100)) : 0;

  return (
    <Dialog open={uploading} maxWidth="xs" fullWidth>
      <DialogTitle>Syncing Records</DialogTitle>
      <DialogContent sx={{ textAlign: "center" }}>
        <Box position="relative" display="inline-flex" mt={1} mb={2}>
          <CircularProgress
            size={100}
            value={getPercentage()}
            variant="determinate"
          />
          <Box
            top={0}
            left={0}
            bottom={0}
            right={0}
            position="absolute"
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            <Typography variant="h6" component="div" color="textPrimary">
              {`${getPercentage()}%`}
            </Typography>
          </Box>
        </Box>
        <Typography variant="body2">
          {processed.toLocaleString()} of {Number(total || 0).toLocaleString()} checked · {uploaded.toLocaleString()} synced · {failed.toLocaleString()} skipped
        </Typography>
      </DialogContent>
    </Dialog>
  );
};

UploadToKtechRaisers.propTypes = {
  showResultModal: PropTypes.func.isRequired,
  uploadFormRecords: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]),
  setUploadFormRecords: PropTypes.func.isRequired,
};
export default UploadToKtechRaisers;
