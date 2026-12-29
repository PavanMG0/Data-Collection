# Data Collection App

A simple, zero-dependency web app with **Name**, **Gender**, **Age**, and **Gmail** fields.

## Files

- [index.html](index.html) — Form page (open directly in any browser; no server or build step needed).
- [styles.css](styles.css) — Clean, responsive styling matching your Google Form theme.
- [app.js](app.js) — Client-side validation and submission to your Google Form.
- [google-apps-script.gs](google-apps-script.gs) — Automated email script targeting `staapitxd@gmail.com`.

## Pre-wired Google Form

The link `https://forms.gle/Gt1KcLdrK19XJXMT8` resolves to the **Data Collection** Google Form (`1FAIpQLSeRrK1Cihh4Vy07z60Kb_ILVWWmL-O4_4o31ATw2odDM0CHcw`). Its exact fields are already configured in `app.js`:

| App Field | Google Form Label | Entry ID | Validation |
| --- | --- | --- | --- |
| Name | Name | `entry.2005620554` | Required, min 2 characters |
| Gender | Gender | `entry.1918387724` | Required (`Male` or `Female`) |
| Age | Age | `entry.2125166465` | Required, whole number `1`–`120` |
| Gmail | Email | `entry.1045781291` | Required, valid email format |

> **Note:** The Google Form currently accepts only `Male` and `Female` for **Gender**, so this app uses the exact same options to ensure submissions are accepted. If you add more options to the Google Form later, add matching `<label class="radio-card">` inputs in `index.html` and allow them in `validate()` inside `app.js`.

## How to Run

Double-click `index.html` (or open it in Chrome/Edge/Firefox). Submitting the form posts directly to your Google Form, which automatically appends the row to the form's linked Google Sheet.

## One-Time Setup for Automatic Emails to `staapitxd@gmail.com`

A static HTML file in a browser cannot send emails silently on its own (without SMTP credentials or a backend). The cleanest, free, secure way is the included Google Apps Script:

1. Open your Google Form's **Responses** tab and click **View in Sheets** (or **Link to Sheets** if not linked yet).
2. In the Google Sheet, click **Extensions → Apps Script**.
3. Replace the default code with the contents of `google-apps-script.gs` and click **Save**.
4. In the left sidebar, click **Triggers** (clock icon) → **Add Trigger**:
   - **Choose which function to run:** `sendEmailOnFormSubmit`
   - **Select event source:** `From spreadsheet`
   - **Select event type:** `On form submit`
5. Click **Save** and approve the Gmail permission prompt.

Once enabled, every submission from this app (or directly from the Google Form) updates the Google Sheet **and** sends a formatted email with Name, Gender, Age, and Gmail to `staapitxd@gmail.com`.

### Optional: Verified JSON Responses (Mode 2)

Because Google Forms does not return CORS headers to browser `fetch()` requests, direct submissions use `mode: "no-cors"` (the browser dispatches the POST, but JavaScript cannot inspect Google's HTTP response status). If you want verified `{ ok: true }` confirmation in the UI:

1. In the same Apps Script project, click **Deploy → New deployment → Web app**.
   - **Execute as:** Me
   - **Who has access:** Anyone
2. Copy the deployed `/exec` URL into `CONFIG.appsScriptWebAppUrl` in `app.js`.

When `appsScriptWebAppUrl` is set, `app.js` sends one request to the Web App instead of `formResponse` (avoiding duplicate rows). Make sure the sheet columns match `[Timestamp, Name, Gender, Age, Email]`.

## Notes

- Until the Apps Script trigger is set up, the confirmation screen also includes a **Send Copy via Email App** (`mailto:staapitxd@gmail.com`) fallback button.
- No personal data is stored in `localStorage` or sent to any third-party service.
