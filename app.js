// Configuration for the Google Form behind https://forms.gle/Gt1KcLdrK19XJXMT8
const CONFIG = {
  notificationEmail: "staapitxd@gmail.com",
  googleFormAction:
    "https://docs.google.com/forms/d/e/1FAIpQLSeRrK1Cihh4Vy07z60Kb_ILVWWmL-O4_4o31ATw2odDM0CHcw/formResponse",
  entryIds: {
    name: "entry.2005620554",
    gender: "entry.1918387724",
    age: "entry.2125166465",
    email: "entry.1045781291",
  },
  // Optional: If you deploy google-apps-script.gs as a Web App (Mode 2 in README.md),
  // paste the /exec URL below. When set, the app sends one request to the Web App,
  // which both appends the row to your Google Sheet and emails staapitxd@gmail.com
  // with a verified JSON response.
  appsScriptWebAppUrl: "",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const form = document.getElementById("dataForm");
const submitBtn = document.getElementById("submitBtn");
const btnLabel = submitBtn.querySelector(".btn-label");
const spinner = submitBtn.querySelector(".spinner");
const formAlert = document.getElementById("formAlert");
const successView = document.getElementById("successView");
const successMessage = document.getElementById("successMessage");
const summaryList = document.getElementById("summaryList");
const emailNote = document.getElementById("emailNote");
const mailtoFallback = document.getElementById("mailtoFallback");
const resetBtn = document.getElementById("resetBtn");

function setFieldError(fieldKey, message) {
  const wrapper = document.getElementById(`field-${fieldKey}`);
  const errorEl = document.getElementById(`error-${fieldKey}`);
  if (!wrapper || !errorEl) return;

  errorEl.textContent = message;
  wrapper.classList.toggle("has-error", Boolean(message));
}

function clearFormAlert() {
  formAlert.textContent = "";
  formAlert.hidden = true;
}

function showFormAlert(message) {
  formAlert.textContent = message;
  formAlert.hidden = false;
}

function setSubmitting(isSubmitting) {
  submitBtn.disabled = isSubmitting;
  btnLabel.textContent = isSubmitting ? "Submitting..." : "Submit";
  spinner.hidden = !isSubmitting;
}

function readFormData() {
  const selectedGender = form.querySelector('input[name="gender"]:checked');
  return {
    name: document.getElementById("name").value.trim(),
    gender: selectedGender ? selectedGender.value : "",
    age: document.getElementById("age").value.trim(),
    email: document.getElementById("email").value.trim(),
  };
}

function validate(data) {
  let valid = true;

  if (!data.name) {
    setFieldError("name", "Please enter your name.");
    valid = false;
  } else if (data.name.length < 2) {
    setFieldError("name", "Name must be at least 2 characters.");
    valid = false;
  } else {
    setFieldError("name", "");
  }

  if (data.gender !== "Male" && data.gender !== "Female") {
    setFieldError("gender", "Please select a gender option.");
    valid = false;
  } else {
    setFieldError("gender", "");
  }

  const ageNumber = Number(data.age);
  if (!data.age) {
    setFieldError("age", "Please enter your age.");
    valid = false;
  } else if (!Number.isInteger(ageNumber) || ageNumber < 1 || ageNumber > 120) {
    setFieldError("age", "Enter a whole number between 1 and 120.");
    valid = false;
  } else {
    setFieldError("age", "");
  }

  if (!data.email) {
    setFieldError("email", "Please enter your Gmail address.");
    valid = false;
  } else if (!EMAIL_PATTERN.test(data.email)) {
    setFieldError("email", "Please enter a valid email address.");
    valid = false;
  } else {
    setFieldError("email", "");
  }

  return valid;
}

function buildMailtoHref(data) {
  const subject = `New Data Collection Submission: ${data.name}`;
  const bodyLines = [
    "New entry submitted via the Data Collection app:",
    "",
    `Name: ${data.name}`,
    `Gender: ${data.gender}`,
    `Age: ${data.age}`,
    `Gmail: ${data.email}`,
    `Submitted: ${new Date().toLocaleString()}`,
  ];

  const params = new URLSearchParams({
    subject,
    body: bodyLines.join("\n"),
  });

  return `mailto:${CONFIG.notificationEmail}?${params.toString().replace(/\+/g, "%20")}`;
}

async function submitToGoogleForm(data) {
  const payload = new URLSearchParams();
  payload.append(CONFIG.entryIds.name, data.name);
  payload.append(CONFIG.entryIds.gender, data.gender);
  payload.append(CONFIG.entryIds.age, data.age);
  payload.append(CONFIG.entryIds.email, data.email);
  payload.append("fvv", "1");
  payload.append("pageHistory", "0");

  // Google Forms does not send CORS headers, so no-cors dispatches the POST
  // directly to the formResponse endpoint without opening a new tab.
  await fetch(CONFIG.googleFormAction, {
    method: "POST",
    mode: "no-cors",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
    },
    body: payload.toString(),
  });

  return { mode: "google-form" };
}

async function submitToAppsScript(data) {
  const response = await fetch(CONFIG.appsScriptWebAppUrl, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error(`Apps Script returned HTTP ${response.status}`);
  }

  const result = await response.json();
  if (!result.ok) {
    throw new Error(result.error || "Apps Script rejected the submission.");
  }

  return { mode: "apps-script" };
}

function renderSummary(data) {
  summaryList.replaceChildren();
  const rows = [
    ["Name", data.name],
    ["Gender", data.gender],
    ["Age", data.age],
    ["Gmail", data.email],
  ];

  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.className = "summary-row";

    const dt = document.createElement("dt");
    dt.textContent = label;

    const dd = document.createElement("dd");
    dd.textContent = value;

    row.append(dt, dd);
    summaryList.append(row);
  }
}

function showSuccess(data, result) {
  renderSummary(data);
  mailtoFallback.href = buildMailtoHref(data);

  if (result.mode === "apps-script") {
    successMessage.textContent =
      "Your details have been saved to the Google Sheet and emailed to " +
      CONFIG.notificationEmail +
      ".";
    emailNote.textContent = "Verified by Google Apps Script.";
  } else {
    successMessage.textContent =
      "Your submission request was sent to the Google Form linked to the Google Sheet.";
    emailNote.textContent =
      `Automatic email delivery to ${CONFIG.notificationEmail} runs once the Apps Script trigger in google-apps-script.gs is enabled (see README.md). You can also send a manual copy below.`;
  }

  form.hidden = true;
  successView.hidden = false;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFormAlert();

  const data = readFormData();
  if (!validate(data)) {
    return;
  }

  setSubmitting(true);
  try {
    const result = CONFIG.appsScriptWebAppUrl
      ? await submitToAppsScript(data)
      : await submitToGoogleForm(data);
    showSuccess(data, result);
  } catch (error) {
    console.error("Submission error:", error);
    showFormAlert(
      "Could not submit right now. Please check your internet connection and try again."
    );
  } finally {
    setSubmitting(false);
  }
});

// Clear individual field errors as soon as the user updates the field
document.getElementById("name").addEventListener("input", () => setFieldError("name", ""));
document.getElementById("age").addEventListener("input", () => setFieldError("age", ""));
document.getElementById("email").addEventListener("input", () => setFieldError("email", ""));
form.querySelectorAll('input[name="gender"]').forEach((radio) => {
  radio.addEventListener("change", () => setFieldError("gender", ""));
});

resetBtn.addEventListener("click", () => {
  form.reset();
  clearFormAlert();
  ["name", "gender", "age", "email"].forEach((key) => setFieldError(key, ""));
  successView.hidden = true;
  form.hidden = false;
  document.getElementById("name").focus();
});
