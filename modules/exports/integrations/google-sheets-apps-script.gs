/**
 * Local Apps Script receiver template. Script Properties required:
 * KBS_SPREADSHEET_ID and KBS_SHEETS_SHARED_SECRET (minimum 32 chars).
 */
function doPost(event) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return jsonResponse({ ok: false, error: "busy" });
  try {
    var properties = PropertiesService.getScriptProperties();
    var spreadsheetId = properties.getProperty("KBS_SPREADSHEET_ID");
    var secret = properties.getProperty("KBS_SHEETS_SHARED_SECRET");
    if (!spreadsheetId || !secret || secret.length < 32) return jsonResponse({ ok: false, error: "not_configured" });
    var raw = event && event.postData && event.postData.contents;
    if (!raw || raw.length > 500000) return jsonResponse({ ok: false, error: "invalid_body" });
    var envelope = JSON.parse(raw);
    if (!isValidEnvelope(envelope, secret)) return jsonResponse({ ok: false, error: "invalid_signature" });

    var spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    var allowedSheet = envelope.type === "booking.upsert" ? "Bookings" : "Sessions";
    if (envelope.type === "booking.sheet-edit") throw new Error("wrong_endpoint");
    var count = 0;
    envelope.records.forEach(function (record) {
      if (!record || record.sheet !== allowedSheet || typeof record.key !== "string" || !record.key || record.key.length > 200) throw new Error("invalid_record");
      upsertRecord(spreadsheet, record);
      count += 1;
    });
    return jsonResponse({ ok: true, eventId: envelope.eventId, upserted: count });
  } catch (error) {
    console.error("Sheets sync failed", error && error.message ? error.message : String(error));
    return jsonResponse({ ok: false, error: "sync_failed" });
  } finally {
    lock.releaseLock();
  }
}

function isValidEnvelope(value, secret) {
  if (!value || value.version !== 1 || typeof value.eventId !== "string" || !value.eventId || value.eventId.length > 128) return false;
  if (value.type !== "booking.upsert" && value.type !== "session.upsert" && value.type !== "booking.sheet-edit") return false;
  if (!Number.isSafeInteger(value.timestamp) || Math.abs(Math.floor(Date.now() / 1000) - value.timestamp) > 300) return false;
  if (!Array.isArray(value.records) || value.records.length > 100) return false;
  if (typeof value.signature !== "string" || !/^[0-9a-f]{64}$/.test(value.signature)) return false;
  var unsigned = {};
  Object.keys(value).forEach(function (key) { if (key !== "signature") unsigned[key] = value[key]; });
  var bytes = Utilities.computeHmacSha256Signature(stableJson(unsigned), secret, Utilities.Charset.UTF_8);
  var expected = bytes.map(function (byte) { return (byte & 255).toString(16).padStart(2, "0"); }).join("");
  return constantTimeEqual(expected, value.signature);
}

function stableJson(value) {
  if (Array.isArray(value)) return "[" + value.map(stableJson).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort().map(function (key) { return JSON.stringify(key) + ":" + stableJson(value[key]); }).join(",") + "}";
  return JSON.stringify(value);
}

function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false;
  var difference = 0;
  for (var i = 0; i < left.length; i += 1) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

function upsertRecord(spreadsheet, record) {
  var sheet = spreadsheet.getSheetByName(record.sheet) || spreadsheet.insertSheet(record.sheet);
  var values = record.values;
  if (!values || typeof values !== "object" || Array.isArray(values)) throw new Error("invalid_values");
  var fields = Object.keys(values).sort();
  if (fields.length > 100) throw new Error("too_many_fields");
  fields.forEach(function (field) { if (!/^[a-z][a-z0-9_]{0,63}$/.test(field)) throw new Error("invalid_field"); });
  var lastColumn = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getLastRow() === 0 ? [] : sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(String);
  if (!headers.length || headers[0] !== "_key") headers = ["_key"].concat(headers.filter(function (header) { return header && header !== "_key"; }));
  fields.forEach(function (field) { if (headers.indexOf(field) === -1) headers.push(field); });
  if (sheet.getLastRow() === 0 || headers.length !== lastColumn) sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

  var existing = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues() : [];
  var rowIndex = -1;
  for (var i = 0; i < existing.length; i += 1) if (String(existing[i][0]) === record.key) { rowIndex = i + 2; break; }
  var row = new Array(headers.length).fill("");
  row[0] = record.key;
  headers.forEach(function (header, index) {
    if (header !== "_key" && Object.prototype.hasOwnProperty.call(values, header)) row[index] = safeCell(values[header]);
  });
  if (rowIndex < 0) rowIndex = sheet.getLastRow() + 1;
  sheet.getRange(rowIndex, 1, 1, row.length).setValues([row]);
}

function safeCell(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return /^[\s]*[=+\-@]/.test(value) ? "'" + value : value;
  if (typeof value === "number" && !Number.isFinite(value)) throw new Error("invalid_number");
  if (typeof value === "number" || typeof value === "boolean") return value;
  throw new Error("invalid_cell_value");
}

function jsonResponse(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

/** Install an installable on-edit trigger for this function. */
function syncEditsToKbs(event) {
  if (!event || !event.range) return;
  var sheet = event.range.getSheet();
  if (sheet.getName() !== "Bookings") return;
  var spreadsheet = sheet.getParent();
  var properties = PropertiesService.getScriptProperties();
  var siteUrl = properties.getProperty("KBS_SITE_WEBHOOK_URL");
  var secret = properties.getProperty("KBS_SHEETS_SHARED_SECRET");
  if (!siteUrl || !secret || secret.length < 32) throw new Error("KBS_SITE_WEBHOOK_URL or shared secret is missing");

  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  var keyColumn = headers.indexOf("_key") + 1;
  var noteColumn = headers.indexOf("internal_note") + 1;
  var phoneColumn = headers.indexOf("customer_phone") + 1;
  if (keyColumn < 1 || (!noteColumn && !phoneColumn)) return;
  var firstEditedColumn = event.range.getColumn();
  var lastEditedColumn = firstEditedColumn + event.range.getNumColumns() - 1;
  var noteChanged = noteColumn && noteColumn >= firstEditedColumn && noteColumn <= lastEditedColumn;
  var phoneChanged = phoneColumn && phoneColumn >= firstEditedColumn && phoneColumn <= lastEditedColumn;
  if (!noteChanged && !phoneChanged) return;

  var firstRow = Math.max(2, event.range.getRow());
  var lastRow = Math.min(sheet.getLastRow(), event.range.getRow() + event.range.getNumRows() - 1);
  if (lastRow < firstRow || lastRow - firstRow + 1 > 100) throw new Error("edit_range_too_large");
  var records = [];
  for (var row = firstRow; row <= lastRow; row += 1) {
    var key = String(sheet.getRange(row, keyColumn).getValue());
    if (!key) continue;
    var values = {};
    if (noteChanged) values.internal_note = String(sheet.getRange(row, noteColumn).getValue());
    if (phoneChanged) values.customer_phone = String(sheet.getRange(row, phoneColumn).getValue());
    records.push({ sheet: "Bookings", key: key, values: values });
  }
  if (!records.length) return;

  var envelope = {
    version: 1,
    eventId: "sheet:" + Utilities.getUuid(),
    type: "booking.sheet-edit",
    timestamp: Math.floor(Date.now() / 1000),
    records: records
  };
  envelope.signature = hexHmac(stableJson(envelope), secret);
  var response = UrlFetchApp.fetch(siteUrl, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify(envelope),
    muteHttpExceptions: true
  });
  var result = JSON.parse(response.getContentText());
  if (response.getResponseCode() !== 200 || !result.ok || !Array.isArray(result.records)) throw new Error("website_rejected_sheet_edit");
  result.records.forEach(function (canonical) {
    var rowIndex = findKeyRow(sheet, keyColumn, canonical.key);
    if (rowIndex < 2) return;
    if (noteColumn && canonical.internal_note !== undefined) sheet.getRange(rowIndex, noteColumn).setValue(safeCell(canonical.internal_note));
    if (phoneColumn && canonical.customer_phone !== undefined) sheet.getRange(rowIndex, phoneColumn).setValue(canonical.customer_phone);
  });
}

function hexHmac(value, secret) {
  return Utilities.computeHmacSha256Signature(value, secret, Utilities.Charset.UTF_8)
    .map(function (byte) { return (byte & 255).toString(16).padStart(2, "0"); }).join("");
}

function findKeyRow(sheet, keyColumn, key) {
  var count = sheet.getLastRow() - 1;
  if (count < 1) return -1;
  var values = sheet.getRange(2, keyColumn, count, 1).getValues();
  for (var i = 0; i < values.length; i += 1) if (String(values[i][0]) === String(key)) return i + 2;
  return -1;
}
