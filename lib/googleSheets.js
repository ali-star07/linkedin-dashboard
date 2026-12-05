const SHEET_ID = "1zqWKqLvfe2shCc49C3NYLtLlr6GzOrp8fsLSwaCrGOU";
const SHEET_NAME = "Profiles";

const EXPECTED_COLUMNS = [
  "id", "name", "linkedinUrl", "photoUrl", "location", "headline", "status",
  "standardizedCompany", "standardizedCollege", "employeeSummary",
  "estMonthlySalaryINR", "estMonthlyExpenseINR", "employeeTicketSizeINR",
  "companyReality", "ceoName", "ceoBackground", "ceoTicketSizeINR", "networkTree",
];

function normalizeHeader(value) {
  return String(value ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9]/g, "")
    .toLowerCase();
}

function unwrapGvizResponse(rawText) {
  const text = String(rawText ?? "").trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start < 0 || end <= start) {
    throw new Error("Google Sheets returned an unrecognized response.");
  }

  const jsonText = text.slice(start, end + 1);
  let payload;

  try {
    payload = JSON.parse(jsonText);
  } catch {
    throw new Error("Could not parse the Google Sheets response.");
  }

  if (payload.status === "error") {
    const message = payload.errors?.map((item) => item.detailed_message || item.message).filter(Boolean).join("; ");
    throw new Error(message || "Google Sheets reported a query error.");
  }

  if (!payload.table || !Array.isArray(payload.table.cols) || !Array.isArray(payload.table.rows)) {
    throw new Error("Google Sheets response is missing its table data.");
  }

  return payload.table;
}

function cellValue(cell) {
  if (cell == null) return "";
  const value = cell.v !== undefined && cell.v !== null ? cell.v : cell.f;
  if (value === undefined || value === null) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value).trim();
}

export function parseGoogleVisualizationResponse(rawText) {
  const table = unwrapGvizResponse(rawText);
  const labels = table.cols.map((column) => column.label || column.id || "");
  const normalizedLabels = labels.map(normalizeHeader);

  // Prefer the sheet's real header labels. Fall back to the documented 18-column schema.
  const hasUsefulHeaders = normalizedLabels.some((label) =>
    EXPECTED_COLUMNS.some((expected) => normalizeHeader(expected) === label)
  );
  const headers = hasUsefulHeaders ? normalizedLabels : EXPECTED_COLUMNS.map(normalizeHeader);

  const rows = table.rows.map((row, rowIndex) => {
    const cells = Array.isArray(row.c) ? row.c : [];
    const profile = {};

    EXPECTED_COLUMNS.forEach((column, columnIndex) => {
      const headerIndex = headers.indexOf(normalizeHeader(column));
      const index = headerIndex >= 0 ? headerIndex : columnIndex;
      profile[column] = cellValue(cells[index]);
    });

    // If GViz exposed the first row as data rather than column labels, skip it when it is a header row.
    if (rowIndex === 0 && normalizeHeader(profile.id) === "id" && normalizeHeader(profile.name) === "name") {
      return null;
    }

    const hasData = Object.values(profile).some((value) => value !== "");
    if (!hasData) return null;

    if (!profile.id) {
      profile.id = profile.linkedinUrl
        ? profile.linkedinUrl.replace(/\/$/, "").split("/").pop()
        : `profile-${rowIndex + 1}`;
    }

    return profile;
  }).filter(Boolean);

  return rows;
}

export function getGoogleSheetUrl() {
  const params = new URLSearchParams({
    sheet: SHEET_NAME,
    tqx: "out:json",
    headers: "1",
  });

  return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?${params.toString()}`;
}
