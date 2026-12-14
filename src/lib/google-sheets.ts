import { google } from "googleapis";
import fs from "fs";
import path from "path";

export type Employee = {
  nip: string;
  fullName: string;
  rankGroup: string;
  position: string;
};

let cache: { data: Employee[]; ts: number } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function getAuth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (email && privateKey) {
    return new google.auth.JWT({
      email,
      key: privateKey,
      scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
    });
  }
  // Fallback to google.json file (dev)
  const jsonPath = path.join(process.cwd(), "google.json");
  if (fs.existsSync(jsonPath)) {
    const raw = fs.readFileSync(jsonPath, "utf-8");
    const json = JSON.parse(raw);
    return new google.auth.JWT({
      email: json.client_email,
      key: json.private_key,
      scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
    });
  }
  throw new Error("Google Sheets credentials not configured");
}

export async function fetchEmployeesFromSheet(): Promise<Employee[]> {
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;
  const range = process.env.GOOGLE_SHEETS_RANGE || "master_pegawai!A2:D";
  if (!spreadsheetId) throw new Error("GOOGLE_SHEETS_SPREADSHEET_ID not set");

  const auth = getAuth();
  const sheets = google.sheets({ version: "v4", auth });
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range,
    valueRenderOption: "FORMATTED_VALUE",
  });
  const rows = res.data.values || [];
  const employees: Employee[] = rows
    .filter((r) => r[0] || r[1])
    .map((r) => ({
      nip: String(r[0] ?? "").trim(),
      fullName: String(r[1] ?? "").trim(),
      rankGroup: String(r[2] ?? "").trim(),
      position: String(r[3] ?? "").trim(),
    }))
    .filter((e) => e.nip && e.fullName);
  return employees;
}

export async function getEmployeesCached(opts?: { forceRefresh?: boolean }): Promise<{ employees: Employee[]; stale: boolean; cachedAt: number | null }> {
  if (!opts?.forceRefresh && cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return { employees: cache.data, stale: false, cachedAt: cache.ts };
  }
  try {
    const data = await fetchEmployeesFromSheet();
    cache = { data, ts: Date.now() };
    return { employees: data, stale: false, cachedAt: cache.ts };
  } catch (e) {
    if (cache) {
      return { employees: cache.data, stale: true, cachedAt: cache.ts };
    }
    throw e;
  }
}

export async function refreshEmployees(): Promise<Employee[]> {
  const { employees } = await getEmployeesCached({ forceRefresh: true });
  return employees;
}
