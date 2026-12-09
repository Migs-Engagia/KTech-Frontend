import { useEffect, useState } from "react";
import { Alert, Box, Button, Checkbox, FormControl, FormControlLabel, FormHelperText, InputLabel, MenuItem, Radio, RadioGroup, Rating, Select, Stack, TextField, Typography } from "@mui/material";
import axios from "../../utils/axiosInstance";
import { formPropType, yes } from "../../utils/portalForms";

function LocationField({ code, question, value = {}, onChange, disabled, error }) {
  const [options, setOptions] = useState({ provinces: [], cities: [], barangays: [] });
  const [lookupError, setLookupError] = useState("");
  const [retry, setRetry] = useState(0);
  const province = value.Province ?? "";
  const city = value["City/Municipality"] ?? "";
  useEffect(() => {
    const controller = new AbortController();
    setOptions({ provinces: [], cities: [], barangays: [] });
    setLookupError("");
    const get = async (params) => {
      const result = await axios.get(`/portal-forms/${code}/options.json`, { params: { question_id: question.id, ...params }, signal: controller.signal, timeout: 15000 });
      if (!result.data.success) throw new Error(result.data.message);
      return result.data.data.options;
    };
    Promise.all([get({}), province ? get({ province }) : [], province && city ? get({ province, city }) : []])
      .then(([provinces, cities, barangays]) => { if (!controller.signal.aborted) setOptions({ provinces, cities, barangays }); })
      .catch(() => { if (!controller.signal.aborted) setLookupError("Could not load location choices."); });
    return () => controller.abort();
  }, [code, question.id, province, city, retry]);
  return <Stack spacing={2}>
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
      {[["Province", options.provinces], ["City/Municipality", options.cities], ["Barangay", options.barangays]].map(([name, choices], index) => <FormControl fullWidth key={name} error={!!error}>
        <InputLabel id={`location-${question.id}-${index}`}>{name}</InputLabel>
        <Select labelId={`location-${question.id}-${index}`} label={name} value={choices.includes(value[name]) ? value[name] : ""} disabled={disabled || !choices.length}
          onChange={(event) => {
            const next = { ...value, [name]: event.target.value };
            if (index === 0) { next["City/Municipality"] = ""; next.Barangay = ""; }
            if (index === 1) next.Barangay = "";
            onChange(next);
          }}><MenuItem value="">Select</MenuItem>{choices.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}</Select>
      </FormControl>)}
    </Stack>
    <TextField label="Street (optional)" value={value["Street (optional)"] ?? ""} disabled={disabled} onChange={(event) => onChange({ ...value, "Street (optional)": event.target.value })} />
    {lookupError && <Alert severity="warning" action={<Button onClick={() => setRetry((n) => n + 1)}>Try again</Button>}>{lookupError}</Alert>}
  </Stack>;
}

export default function QuestionField({ code, question: q, value, onChange, disabled, error, number }) {
  const c = q.config;
  const title = `${number}. ${q.question}${yes(c.isRequired) ? " *" : ""}`;
  let control;
  if (q.type === "Location Picker") {
    control = <LocationField code={code} question={q} value={value} onChange={onChange} disabled={disabled} error={error} />;
  } else if (q.type === "Multiple Choice" || q.type === "Dropdown") {
    const selection = value ?? { selected: [], other: "" };
    const multiple = q.type === "Dropdown" ? c.source === "Products" || yes(c.allowMoreResponse) : yes(c.allowMoreResponse);
    const changeSelected = (selected) => onChange({ ...selection, selected, other: multiple ? selection.other : "" });
    if (q.type === "Dropdown") {
      control = <FormControl fullWidth error={!!error}><InputLabel id={`choice-${q.id}`}>Select an answer</InputLabel>
        <Select labelId={`choice-${q.id}`} label="Select an answer" multiple={multiple} disabled={disabled} value={multiple ? selection.selected : selection.selected[0] ?? ""}
          onChange={(event) => changeSelected(multiple ? event.target.value : (event.target.value ? [event.target.value] : []))}>
          {!multiple && <MenuItem value="">Select</MenuItem>}{q.options.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
        </Select></FormControl>;
    } else if (multiple) {
      control = <Box>{q.options.map((o) => <FormControlLabel key={o.value} label={o.label} control={<Checkbox disabled={disabled} checked={selection.selected.includes(o.value)} onChange={(event) => changeSelected(event.target.checked ? [...selection.selected, o.value] : selection.selected.filter((v) => v !== o.value))} />} />)}</Box>;
    } else {
      control = <RadioGroup value={selection.selected[0] ?? ""} onChange={(event) => changeSelected([event.target.value])}>{q.options.map((o) => <FormControlLabel key={o.value} value={o.value} label={o.label} disabled={disabled} control={<Radio />} />)}</RadioGroup>;
    }
    if (yes(c.addOthers)) control = <Stack spacing={2}>{control}<TextField label="Other answer (optional)" value={selection.other ?? ""} disabled={disabled} onChange={(event) => onChange({ selected: multiple ? selection.selected : [], other: event.target.value })} /></Stack>;
  } else if (q.type === "Star Rating") {
    const min = Number(c.minimumRating ?? 1);
    const max = Number(c.maximumRating ?? 5);
    control = min === 1 && max <= 10 ? <Rating aria-label={q.question} name={`rating-${q.id}`} max={max} value={value === undefined || value === "" ? null : Number(value)} disabled={disabled} onChange={(_, next) => onChange(next ?? "")} />
      : <RadioGroup row value={value ?? ""} onChange={(event) => onChange(event.target.value)}>{Array.from({ length: Math.max(0, Math.min(100, max - min + 1)) }, (_, index) => min + index).map((v) => <FormControlLabel key={v} value={String(v)} control={<Radio />} label={String(v)} disabled={disabled} />)}</RadioGroup>;
  } else if (q.type === "Ranking") {
    control = <Stack spacing={1}>{q.options.map((_, index) => <TextField key={index} select label={`Rank ${index + 1}`} value={value?.[index] ?? ""} disabled={disabled} onChange={(event) => {
      const next = q.options.map((_, i) => value?.[i] ?? ""); next[index] = event.target.value; onChange(next);
    }}><MenuItem value="">Select</MenuItem>{q.options.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}</TextField>)}</Stack>;
  } else if (q.type === "Date Picker") {
    const range = yes(c.allowDateRange);
    const values = range ? (value ?? "").split(" / ") : [value ?? ""];
    control = <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>{Array.from({ length: range ? 2 : 1 }, (_, index) => <TextField fullWidth key={index} type="date" label={range ? index === 0 ? "From" : "To" : "Date"} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: c.minimumDate, max: c.maximumDate } }} value={values[index] ?? ""} disabled={disabled} onChange={(event) => {
      if (!range) return onChange(event.target.value);
      const next = [values[0] ?? "", values[1] ?? ""]; next[index] = event.target.value; onChange(next.join(" / "));
    }} />)}</Stack>;
  } else {
    const numeric = !yes(c.chkText) && (yes(c.chkNumber) || yes(c.chkDecimal) || yes(c.inputType?.number) || yes(c.inputType?.decimal));
    control = <Stack spacing={1}>{q.type === "Input Type with Source" && c.selectedProduct && <Typography color="text.secondary">{c.selectedProduct.name} ({c.selectedProduct.code})</Typography>}
      <TextField fullWidth label="Answer" type={numeric ? "number" : "text"} value={value ?? ""} error={!!error} disabled={disabled} slotProps={{ htmlInput: { maxLength: Number(c.maximumCharacter) > 0 ? Number(c.maximumCharacter) : undefined, step: yes(c.chkDecimal) || yes(c.inputType?.decimal) ? "any" : "1" } }} onChange={(event) => onChange(event.target.value)} /></Stack>;
  }
  return <Box id={`question-${q.id}`} role="group" aria-labelledby={`question-title-${q.id}`} sx={{ p: { xs: 2, sm: 2.5 }, border: "1px solid", borderColor: error ? "error.main" : "divider", borderRadius: 3, bgcolor: "background.paper" }}>
    <Typography id={`question-title-${q.id}`} component="h2" variant="subtitle2" fontWeight={600} sx={{ mb: 2 }}>{title}</Typography>
    {control}{error && <FormHelperText error role="alert">{error}</FormHelperText>}
  </Box>;
}

LocationField.propTypes = {
  code: formPropType("string"), question: formPropType("object"), value: formPropType("object"),
  onChange: formPropType("function"), disabled: formPropType("boolean"), error: formPropType("string"),
};
QuestionField.propTypes = {
  code: formPropType("string"), question: formPropType("object"), value: formPropType("answer"),
  onChange: formPropType("function"), disabled: formPropType("boolean"), error: formPropType("string"), number: formPropType("number"),
};
