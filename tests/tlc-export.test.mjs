import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_TLC_FILTERS } from "../src/utils/tlcFilters.js";
import { TLC_HEADERS } from "../src/utils/tlcSync.js";
import { tlcExportParams, requireTlcCsv, tlcExportErrorData } from "../src/utils/tlcExport.js";
test("export serializes every applied filter without pagination",()=>{
  const filters={...EMPTY_TLC_FILTERS,species:"dog",province:"Laguna",city:"Calamba",visited:"Y",lkDateCreatedFrom:"2026-12-01",visitDateTo:"2026-12-03"};
  const query={page:8,search:" Jeff ",filters};assert.deepEqual(tlcExportParams(query),{search:"Jeff",...filters});assert.equal(query.page,8);assert.equal(query.search," Jeff ");
});
test("only a nonempty CSV blob can become a download",()=>{
  const blob=new Blob(["header\r\nvalue"],{type:"text/csv;charset=utf-8"});assert.equal(requireTlcCsv({data:blob}),blob);
  for(const data of [new Blob([],{type:"text/csv"}),new Blob(['{"error":true}'],{type:"application/json"}),new Blob(['<html>error</html>'],{type:"text/html"}),"CSV",null])assert.throws(()=>requireTlcCsv({data}));
});
test("blob error responses are parsed without mistaking HTML or malformed JSON for API data",async()=>{
  assert.deepEqual(await tlcExportErrorData({response:{data:new Blob(['{"code":"NO_MATCHING_RECORDS"}'],{type:"application/json"})}}),{code:"NO_MATCHING_RECORDS"});
  for(const data of [new Blob(['oops'],{type:"application/json"}),new Blob(['<html>'],{type:"text/html"}),null])assert.deepEqual(await tlcExportErrorData({response:{data}}),{});
});
test("main table exposes the approved13 CSV columns in order",()=>{
  assert.equal(TLC_HEADERS.length,13);
  assert.deepEqual(TLC_HEADERS.map(x=>x[1]),["Pet Owner Name","Dealer Name","Province","City or Municipality","Barangay","Street","Contact No.","Adult Dogs","Puppy Dogs","Dog Food","Adult Cats","Kitten Cats","Cat Food"]);
});
