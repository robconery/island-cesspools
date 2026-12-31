// Receives each request from the site and adds it as a row to this spreadsheet.
// Setup: docs/guides/leads-sheet.md. Anyone holding the web app address can add
// rows, so treat that address like a password.
const HEADERS = ["Received (Hawaii time)", "Name", "Email", "Phone", "Island", "What they need", "When", "Notes", "Their plan", "Request id", "Status"];
const STATUSES = ["New", "Contacted", "Sent list", "Introduced", "Closed"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const row = JSON.parse(e.postData.contents).row;
    if (!Array.isArray(row) || row.length !== HEADERS.length - 1) return answer(false);
    lock.waitLock(8000);
    const sheet = leadsTab();
    // The apostrophe makes Sheets keep the text as typed and never run it as a formula.
    sheet.appendRow(row.map((v) => (v === "" ? "" : "'" + String(v))).concat("New"));
    return answer(true);
  } catch (err) {
    console.error(err);
    return answer(false);
  } finally {
    lock.releaseLock();
  }
}

/** The "Leads" tab, made and laid out the first time. */
function leadsTab() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const found = book.getSheetByName("Leads");
  if (found) return found;
  const sheet = book.insertSheet("Leads", 0);
  sheet.appendRow(HEADERS);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#dcefee");
  [160, 150, 220, 130, 110, 220, 160, 320, 260, 120, 110].forEach((w, i) => sheet.setColumnWidth(i + 1, w));
  sheet.getRange("H:H").setWrap(true);
  sheet.getRange("K2:K").setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  return sheet;
}

/** Run this once from the editor: it asks for permission and makes the tab. */
function setup() {
  leadsTab();
}

function answer(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON);
}
