import { requestJSON } from "@/api/client";
import type { UpdateChannel, UpdateCheck, UpdateStatus, UpdateHistory } from "@/contract/update";

export async function checkUpdate(channel: UpdateChannel): Promise<UpdateCheck> {
  return requestJSON<UpdateCheck>("POST", "/api/v2/update/check", { channel });
}

// Backends which report their recovery readiness but have no single
// confirmation refuse a maintenance operation without these. The person
// accepts all of them with the one prompt that precedes the request.
function legacyConsent(unprotected: boolean | undefined) {
  return unprotected === undefined ? {} : { confirmMaintenance: true, confirmManualRecovery: true, confirmNoRecoveryPoint: unprotected };
}

export async function applyUpdate(channel: UpdateChannel, targetTag: string, expectedSha256: string | undefined, unprotected: boolean | undefined, operationId?: string): Promise<void> {
  await requestJSON<Record<string, never>>("POST", "/api/v2/update/apply", { channel, targetTag, expectedSha256, ...legacyConsent(unprotected), operationId });
}

export async function getUpdateStatus(signal?: AbortSignal): Promise<UpdateStatus> {
  return requestJSON<UpdateStatus>("GET", "/api/v2/update/status", undefined, undefined, signal);
}

export async function getUpdateHistory(): Promise<UpdateHistory> {
  return requestJSON<UpdateHistory>("GET", "/api/v2/update/history");
}

export async function rollbackUpdate(id: string, unprotected: boolean | undefined, operationId?: string): Promise<void> {
  await requestJSON<Record<string, never>>("POST", "/api/v2/update/rollback", { id, ...legacyConsent(unprotected), operationId });
}

export async function cancelUpdate(id: string): Promise<void> {
  await requestJSON('POST', '/api/v2/update/cancel', { id, confirm: true });
}
