import { AppRole, StructuralEntity } from "@/types/schema";
import { pushPendingQueueToSheet } from "./push-to-sheet";

export interface SilentSyncNotification {
  entity: StructuralEntity;
  recordId: string;
  actorRole: AppRole;
  timestamp?: string;
}

/**
 * Activated Phase 3 Server-Side Silent Sync Worker
 *
 * Triggered non-blockingly after `PATCH /api/admin/content` or `/api/dev/structure`.
 * Safely flushes `pending` items in `public.sheet_sync_queue` to Google Sheets inside
 * a try/catch block. If Google Sheets API is unreachable or slow, the database edit
 * remains 100% saved and any error is recorded silently in `sheet_sync_queue.error_message`
 * without ever exposing Spreadsheet errors or metadata to Admin UI.
 */
export async function triggerSilentSheetSync(
  event: SilentSyncNotification,
): Promise<void> {
  if (typeof window !== "undefined") {
    return;
  }

  try {
    const result = await pushPendingQueueToSheet({
      includeFailed: false,
      limit: 25,
    });

    if (process.env.NODE_ENV === "development") {
      console.info(
        `[SilentSheetSync] entity=${event.entity} record=${event.recordId} role=${event.actorRole} -> synced=${result.synced}, failed=${result.failed}`,
      );
    }
  } catch (err) {
    console.error(
      `[SilentSheetSync] Background sync caught safely (DB edit unaffected):`,
      err instanceof Error ? err.message : err,
    );
  }
}
