import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { readWorkbook } from '../lib/core/xlsx-lite.js'
import { createTools } from '../lib/plugin/tools.js'
import { parseCsv } from '../lib/core/bankrec.js'
import { parseMt940 } from '../lib/core/mt940.js'
import { parseCamt } from '../lib/core/camt.js'
class T{map=new Map();get(k){return this.map.get(k)};entries(){return this.map.entries()};get size(){return this.map.size};async put(k,v){this.map.set(k,v)}}
const bank='date,amount,reference\n2026-01-01,100.00,A\n2026-01-03,50.00,B'
const gl='date,amount,reference\n2026-01-02,100.00,A\n2026-01-04,50.00,B'
test('ingest match export',async()=>{const d=await mkdtemp(path.join(os.tmpdir(),'br-'));try{const ts=createTools({transactions:new T(),matches:new T(),baseDir:d});const by=Object.fromEntries(ts.map(t=>[t.name,t]));const e={callId:'c'};const i=await by['bankrec_ingest'].execute({account_id:'A1',period:'2026-01',bank_csv:bank,gl_csv:gl},e);assert.equal(i.bank_rows,2);const m=await by['bankrec_match'].execute({account_id:'A1',period:'2026-01'},e);assert.equal(m.matched,2);const x=await by['bankrec_export'].execute({account_id:'A1',period:'2026-01'},e);const wb=readWorkbook(await readFile(x.path));assert.deepEqual(wb.sheets.map(s=>s.name),['Bank','GL','Matches']);assert.deepEqual(wb.sheets.map(s=>s.rows.length),[3,3,3])}finally{await rm(d,{recursive:true,force:true})}})
test('bad amount rejected',async()=>{const d=await mkdtemp(path.join(os.tmpdir(),'br-'));try{const ts=createTools({transactions:new T(),matches:new T(),baseDir:d});const by=Object.fromEntries(ts.map(t=>[t.name,t]));await assert.rejects(()=>by['bankrec_ingest'].execute({account_id:'A1',period:'2026-01',bank_csv:'date,amount\n2026-01-01,abc',gl_csv:gl},{callId:'c'}),/E_BR_CSV_INVALID/)}finally{await rm(d,{recursive:true,force:true})}})
test('reads a BOM and a quoted reference containing a comma',()=>{const rows=parseCsv('\uFEFFdate,amount,reference\n2026-01-01,100.00,"ACME, INC"\n','bank','A1','2026-01','sha');assert.equal(rows.length,1);assert.equal(rows[0].reference,'ACME, INC');assert.equal(rows[0].amount_cents,10000)})
test('rejects an unterminated quoted field',()=>{assert.throws(()=>parseCsv('date,amount,reference\n2026-01-01,100.00,"ACME','bank','A1','2026-01','sha'),/E_BR_CSV_INVALID/)})
test('export keeps only matches for the requested account and period',async()=>{const d=await mkdtemp(path.join(os.tmpdir(),'br-'));try{const ts=createTools({transactions:new T(),matches:new T(),baseDir:d});const by=Object.fromEntries(ts.map(t=>[t.name,t]));const e={callId:'c'};await by['bankrec_ingest'].execute({account_id:'A1',period:'2026-01',bank_csv:bank,gl_csv:gl},e);await by['bankrec_match'].execute({account_id:'A1',period:'2026-01'},e);await by['bankrec_ingest'].execute({account_id:'A1',period:'2026-02',bank_csv:bank,gl_csv:gl},e);await by['bankrec_match'].execute({account_id:'A1',period:'2026-02'},e);const x=await by['bankrec_export'].execute({account_id:'A1',period:'2026-01'},e);const wb=readWorkbook(await readFile(x.path));assert.deepEqual(wb.sheets.map(s=>s.rows.length),[3,3,3])}finally{await rm(d,{recursive:true,force:true})}})

test('MT940 accepts an optional funds code and multi-line :86: descriptions', () => {
  const text = ':20:STARTUMS\n:25:ACC1\n:60F:C260101USD0,00\n:61:2601010101DUSD123,45NTRFNONREF\n:86:SUPPLIER NAME\n:86:INVOICE 42\n:62F:C260101USD0,00\n'
  const rows = parseMt940(text)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].amount_cents, -12345)
  assert.equal(rows[0].reference.includes('SUPPLIER NAME'), true)
  assert.equal(rows[0].reference.includes('INVOICE 42'), true)
})
test('CAMT rejects a missing CdtDbtInd and keeps references from every TxDtls', () => {
  const missing = '<Document><BkToCstmrStmt><Stmt><Acct><Id><IBAN>DE1</IBAN></Id></Acct><Ntry><Amt>10.00</Amt><BookgDt><Dt>2026-01-01</Dt></BookgDt></Ntry></Stmt></BkToCstmrStmt></Document>'
  assert.throws(() => parseCamt(missing), /E_BR_CSV_INVALID/)
  const multi = '<Document><BkToCstmrStmt><Stmt><Acct><Id><IBAN>DE1</IBAN></Id></Acct><Ntry><Amt>10.00</Amt><CdtDbtInd>CRDT</CdtDbtInd><BookgDt><Dt>2026-01-01</Dt></BookgDt><NtryDtls><TxDtls><Refs><TxId>TX-A</TxId></Refs></TxDtls><TxDtls><Refs><TxId>TX-B</TxId></Refs></TxDtls></NtryDtls></Ntry></Stmt></BkToCstmrStmt></Document>'
  assert.equal(parseCamt(multi)[0].reference, 'TX-A / TX-B')
})
