import { useRef } from "react";
import { Box, Button, FormHelperText, Typography } from "@mui/material";
import { formPropType } from "../../utils/portalForms";

export default function SignatureField({ label, onChange, disabled, error }) {
  const canvas = useRef(null);
  const drawing = useRef(false);
  const marked = useRef(false);
  const point = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return [(event.clientX - rect.left) * 480 / rect.width, (event.clientY - rect.top) * 140 / rect.height];
  };
  return <Box>
    <Typography>{label} *</Typography>
    <Box component="canvas" ref={canvas} width={480} height={140} role="img" aria-label={label}
      sx={{ width: "100%", maxWidth: 480, height: 140, border: "1px solid", borderColor: error ? "error.main" : "divider", borderRadius: 1, touchAction: "none", bgcolor: "white", pointerEvents: disabled ? "none" : "auto" }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drawing.current = true;
        marked.current = false;
        const context = event.currentTarget.getContext("2d");
        context.beginPath(); context.lineWidth = 2; context.lineCap = "round";
        context.moveTo(...point(event));
      }}
      onPointerMove={(event) => {
        if (!drawing.current) return;
        marked.current = true;
        const context = event.currentTarget.getContext("2d"); context.lineTo(...point(event)); context.stroke();
      }}
      onPointerUp={(event) => {
        if (drawing.current && marked.current) onChange(event.currentTarget.toDataURL("image/png"));
        drawing.current = false;
      }} onPointerCancel={() => { drawing.current = false; }} />
    <Button disabled={disabled} onClick={() => { canvas.current.getContext("2d").clearRect(0, 0, 480, 140); onChange(""); }}>Clear {label.toLowerCase()}</Button>
    {error && <FormHelperText error>{error}</FormHelperText>}
  </Box>;
}

SignatureField.propTypes = {
  label: formPropType("string"), onChange: formPropType("function"), disabled: formPropType("boolean"), error: formPropType("string"),
};
