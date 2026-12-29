/**
 * Google Apps Script for the Data Collection app.
 * Sends every submission to staapitxd@gmail.com with Name, Gender, Age, and Gmail.
 *
 * MODE 1 (Recommended — works with index.html out of the box):
 *   1. Open the linked Google Sheet for your Google Form (or the Form itself).
 *   2. Go to Extensions -> Apps Script, paste this file, and save.
 *   3. Open Triggers (clock icon) -> Add Trigger:
 *      - Function: sendEmailOnFormSubmit
 *      - Event source: From spreadsheet (or From form)
 *      - Event type: On form submit
 *   4. Authorize Gmail sending permissions when prompted.
 *
 * MODE 2 (Optional — Web App endpoint for verified JSON responses):
 *   1. Open the linked Google Sheet -> Extensions -> Apps Script and paste this file.
 *   2. Click Deploy -> New deployment -> Web app.
 *      - Execute as: Me
 *      - Who has access: Anyone
 *   3. Copy the /exec URL into CONFIG.appsScriptWebAppUrl inside app.js.
 */

const RECIPIENT_EMAIL = "staapitxd@gmail.com";

/**
 * Mode 1: Installable "On form submit" trigger.
 * Works when attached to either the linked Google Sheet or the Google Form.
 */
function sendEmailOnFormSubmit(e) {
  let name = "";
  let gender = "";
  let age = "";
  let email = "";
  let timestamp = new Date().toLocaleString();

  if (e && e.namedValues) {
    // Spreadsheet "On form submit" event
    name = getNamedValue_(e.namedValues, "Name");
    gender = getNamedValue_(e.namedValues, "Gender");
    age = getNamedValue_(e.namedValues, "Age");
    email = getNamedValue_(e.namedValues, "Email");
    timestamp = getNamedValue_(e.namedValues, "Timestamp") || timestamp;
  } else if (e && e.response) {
    // Google Form "On form submit" event
    const items = e.response.getItemResponses();
    items.forEach(function (itemResponse) {
      const title = String(itemResponse.getItem().getTitle()).trim().toLowerCase();
      const answer = String(itemResponse.getResponse());
      if (title === "name") name = answer;
      else if (title === "gender") gender = answer;
      else if (title === "age") age = answer;
      else if (title === "email" || title === "gmail") email = answer;
    });
    timestamp = e.response.getTimestamp().toLocaleString();
  } else {
    throw new Error("Run this via an installable 'On form submit' trigger.");
  }

  sendNotificationEmail_({ name, gender, age, email, timestamp });
}

/**
 * Mode 2: Web App POST endpoint (optional).
 * Appends a row to the active Google Sheet and sends the notification email.
 */
function doPost(e) {
  try {
    const rawBody = e && e.postData ? e.postData.contents : "{}";
    const data = JSON.parse(rawBody);

    const name = String(data.name || "").trim();
    const gender = String(data.gender || "").trim();
    const age = String(data.age || "").trim();
    const email = String(data.email || "").trim();

    if (!name || !gender || !age || !email) {
      return jsonResponse_({ ok: false, error: "All fields are required." });
    }

    const now = new Date();
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    sheet.appendRow([now, name, gender, age, email]);

    sendNotificationEmail_({
      name,
      gender,
      age,
      email,
      timestamp: now.toLocaleString(),
    });

    return jsonResponse_({ ok: true });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function sendNotificationEmail_(entry) {
  const subject = "New Data Collection Submission: " + (entry.name || "Unknown");

  const plainBody = [
    "New entry received:",
    "",
    "Name: " + entry.name,
    "Gender: " + entry.gender,
    "Age: " + entry.age,
    "Gmail: " + entry.email,
    "Submitted: " + entry.timestamp,
  ].join("\n");

  const htmlBody = [
    '<div style="font-family:Arial,sans-serif;max-width:520px;color:#1c241b;">',
    '<h2 style="margin:0 0 12px;color:#3d8f2d;">New Data Collection Submission</h2>',
    '<table style="width:100%;border-collapse:collapse;border:1px solid #d5e2d2;">',
    htmlRow_("Name", entry.name),
    htmlRow_("Gender", entry.gender),
    htmlRow_("Age", entry.age),
    htmlRow_("Gmail", entry.email),
    htmlRow_("Submitted", entry.timestamp),
    "</table>",
    "</div>",
  ].join("");

  MailApp.sendEmail({
    to: RECIPIENT_EMAIL,
    subject: subject,
    body: plainBody,
    htmlBody: htmlBody,
  });
}

function getNamedValue_(namedValues, key) {
  const values = namedValues[key];
  return Array.isArray(values) && values.length > 0 ? String(values[0]).trim() : "";
}

function htmlRow_(label, value) {
  const safeLabel = escapeHtml_(label);
  const safeValue = escapeHtml_(value);
  return (
    "<tr>" +
    '<td style="padding:8px 12px;background:#f6faf5;border:1px solid #d5e2d2;font-weight:bold;width:120px;">' +
    safeLabel +
    "</td>" +
    '<td style="padding:8px 12px;border:1px solid #d5e2d2;">' +
    safeValue +
    "</td>" +
    "</tr>"
  );
}

function escapeHtml_(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
