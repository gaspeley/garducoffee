import { google, type sheets_v4 } from "googleapis";

function assertServerSide() {
  if (typeof window !== "undefined") {
    throw new Error(
      "Google Sheets sync client is strictly restricted to server execution.",
    );
  }
}

/**
 * Extracts a clean Google Spreadsheet ID even if GOOGLE_SHEET_ID in `.env.local`
 * was pasted as a full or partial `docs.google.com/spreadsheets/d/<ID>/edit` URL.
 */
export function getGoogleSheetId(): string {
  assertServerSide();
  const raw = (process.env.GOOGLE_SHEET_ID ?? "")
    .trim()
    .replace(/^['"]|['"]$/g, "");
  if (!raw) return "";

  const urlMatch = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch?.[1]) {
    return urlMatch[1];
  }
  return raw.split(/[/?#]/)[0] ?? raw;
}

export function getGoogleServiceAccountEmail(): string {
  assertServerSide();
  return (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ?? "")
    .trim()
    .replace(/^['"]|['"]$/g, "");
}

export function getGooglePrivateKey(): string {
  assertServerSide();
  const raw = (process.env.GOOGLE_PRIVATE_KEY ?? "")
    .trim()
    .replace(/^['"]|['"]$/g, "");
  return raw.replace(/\\n/g, "\n");
}

export function isGoogleSheetsConfigured(): boolean {
  assertServerSide();
  return Boolean(
    getGoogleSheetId() &&
    getGoogleServiceAccountEmail() &&
    getGooglePrivateKey(),
  );
}

export async function getGoogleSheetsContext(): Promise<{
  sheets: sheets_v4.Sheets;
  spreadsheetId: string;
}> {
  assertServerSide();

  const spreadsheetId = getGoogleSheetId();
  const clientEmail = getGoogleServiceAccountEmail();
  const privateKey = getGooglePrivateKey();

  if (!spreadsheetId || !clientEmail || !privateKey) {
    throw new Error(
      "Konfigurasi Google Sheets belum lengkap (GOOGLE_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY).",
    );
  }

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  const sheets = google.sheets({ version: "v4", auth });
  return { sheets, spreadsheetId };
}

/**
 * Converts 1-based column count into Excel/Sheets A1 column letter (`1 -> A`, `19 -> S`, `27 -> AA`)
 */
export function columnNumberToLetter(colNum: number): string {
  let temp = colNum;
  let letter = "";
  while (temp > 0) {
    const mod = (temp - 1) % 26;
    letter = String.fromCharCode(65 + mod) + letter;
    temp = Math.floor((temp - mod) / 26);
  }
  return letter || "A";
}

/**
 * Ensures all required tab names exist in the target Google Spreadsheet,
 * automatically creating any missing tabs and returning a map of `tabTitle -> sheetId`.
 */
export async function ensureSheetTabsExist(
  sheets: sheets_v4.Sheets,
  spreadsheetId: string,
  requiredTabs: readonly string[],
): Promise<Map<string, number>> {
  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "sheets.properties(sheetId,title)",
  });

  const tabMap = new Map<string, number>();
  for (const s of meta.data.sheets ?? []) {
    const title = s.properties?.title;
    const id = s.properties?.sheetId;
    if (title && typeof id === "number") {
      tabMap.set(title, id);
    }
  }

  const missingTabs = requiredTabs.filter((tab) => !tabMap.has(tab));
  if (missingTabs.length > 0) {
    const batchRes = await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: missingTabs.map((title) => ({
          addSheet: {
            properties: { title },
          },
        })),
      },
    });

    for (const reply of batchRes.data.replies ?? []) {
      const added = reply.addSheet?.properties;
      if (added?.title && typeof added.sheetId === "number") {
        tabMap.set(added.title, added.sheetId);
      }
    }
  }

  return tabMap;
}
