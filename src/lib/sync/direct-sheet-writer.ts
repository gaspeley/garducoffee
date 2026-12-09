import {
  columnNumberToLetter,
  ensureSheetTabsExist,
  getGoogleSheetsContext,
  isGoogleSheetsConfigured,
} from "./google-sheets-client";
import {
  CANONICAL_TAB_NAMES,
  getMappingByTable,
  serializeEntityToSheetRow,
} from "./schema-mapper";
import { StructuralEntity } from "@/types/schema";

/**
 * Direct Record-to-Google-Sheet Writer
 * Used as an automatic bridge when `sheet_sync_queue` table in Postgres returns `42501`,
 * ensuring Admin edits still update the matching row in Google Sheets immediately.
 */
export async function syncSingleRecordDirectToSheet(options: {
  entity: StructuralEntity;
  recordId: string;
  operation: "INSERT" | "UPDATE" | "DELETE";
  record: Record<string, unknown> | null;
}): Promise<void> {
  if (!isGoogleSheetsConfigured()) return;

  const { entity, recordId, operation, record } = options;
  const mapping = getMappingByTable(entity);
  const { sheets, spreadsheetId } = await getGoogleSheetsContext();
  const tabMap = await ensureSheetTabsExist(
    sheets,
    spreadsheetId,
    CANONICAL_TAB_NAMES,
  );

  const endCol = columnNumberToLetter(mapping.headers.length);
  const gridRes = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${mapping.tabName}!A1:${endCol}1000`,
  });

  let rows = (gridRes.data.values as string[][] | undefined) ?? [];
  if (rows.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${mapping.tabName}!A1:${endCol}1`,
      valueInputOption: "RAW",
      requestBody: { values: [Array.from(mapping.headers)] },
    });
    rows = [Array.from(mapping.headers)];
  }

  const headerRow = rows[0].map((h) => String(h ?? "").trim());
  const normalizedHeaders = headerRow.map(
    (h) => mapping.headerAliases?.[h.toLowerCase()] ?? h.toLowerCase(),
  );
  const pkColIdx = Math.max(0, normalizedHeaders.indexOf(mapping.pkColumn));

  let matchedIdx = -1;
  for (let r = 1; r < rows.length; r++) {
    if (String(rows[r]?.[pkColIdx] ?? "").trim() === recordId.trim()) {
      matchedIdx = r;
      break;
    }
  }

  if (operation === "DELETE") {
    const sheetId = tabMap.get(mapping.tabName);
    if (matchedIdx >= 1 && typeof sheetId === "number") {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: [
            {
              deleteDimension: {
                range: {
                  sheetId,
                  dimension: "ROWS",
                  startIndex: matchedIdx,
                  endIndex: matchedIdx + 1,
                },
              },
            },
          ],
        },
      });
    }
    return;
  }

  if (!record) return;

  const serialized = serializeEntityToSheetRow(
    mapping,
    record,
    headerRow.length > 0 ? headerRow : mapping.headers,
  );
  const writeEndCol = columnNumberToLetter(serialized.length);

  if (matchedIdx >= 1) {
    const rowNum = matchedIdx + 1;
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${mapping.tabName}!A${rowNum}:${writeEndCol}${rowNum}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [serialized] },
    });
  } else {
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${mapping.tabName}!A:${writeEndCol}`,
      valueInputOption: "USER_ENTERED",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: [serialized] },
    });
  }
}
