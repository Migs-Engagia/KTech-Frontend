import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_DUPLICATE_FILTERS, DUPLICATE_HEADERS, duplicateParams, validateDuplicateFilters, parseDuplicateRecords, duplicateCell } from "../src/utils/tlcDuplicates.js";
const opts={provinces:["Laguna"],cities:["Calamba"],provinceCities:{Laguna:["Calamba"]}};
test("duplicate query is an independent seven-control contract",()=>{
 const filters={...EMPTY_DUPLICATE_FILTERS,search:" Jeff ",province:"Laguna",city:"Calamba",species:"dog",visited:"Y",page:3};
 assert.deepEqual(duplicateParams(filters),{...EMPTY_DUPLICATE_FILTERS,search:"Jeff",province:"Laguna",city:"Calamba"});assert.equal(filters.search," Jeff ");
 assert.deepEqual(DUPLICATE_HEADERS.map(x=>x[1]),["Pet Owner Name","Province","City or Municipality","LK Date Created","Visit Date","Remarks","Tagged By","Tagged Date"]);
});
test("duplicate validation preserves date and location rules without species or visited controls",()=>{
 const defaults={...EMPTY_DUPLICATE_FILTERS};assert.deepEqual(validateDuplicateFilters(defaults,opts,defaults),{});
 assert.ok(validateDuplicateFilters({...defaults,province:"Unknown"},opts,defaults).province);
 assert.ok(validateDuplicateFilters({...defaults,visitDateFrom:"2026-12-05",visitDateTo:"2026-12-01"},opts,defaults).visitDateTo);
 assert.ok(validateDuplicateFilters({...defaults,search:"x".repeat(256)},opts,defaults).search);
});
test("duplicate list accepts only the expected paginated eight-value shape",()=>{
 const row={id:1,values:Object.fromEntries(DUPLICATE_HEADERS.map(([key])=>[key,""]))};const response={success:true,data:{rows:[row],total:1,page:1,limit:10}};
 assert.equal(parseDuplicateRecords(response).rows[0],row);
 for(const data of [{...response.data,limit:100},{...response.data,total:-1},{...response.data,rows:[{id:1,values:{}}]}])assert.throws(()=>parseDuplicateRecords({success:true,data}));
 assert.equal(duplicateCell("remarks",""),"");assert.equal(duplicateCell("tagged_date",""),"");assert.match(duplicateCell("tagged_date","2026-12-03"),/Dec 3, 2026/);
});
