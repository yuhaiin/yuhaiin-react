import type { Go } from "@/api/generated-contracts";

export type BackupOption = Go.backup.Option;

// Members this app does not know, such as the schedule of the configuration
// snapshots which earlier backends upload, are kept and saved unchanged.
export function normalizeBackupOption(value: Partial<BackupOption>): BackupOption {
  return {
    ...value,
    s3: {
      enabled: value.s3?.enabled ?? false,
      accessKey: value.s3?.accessKey ?? "",
      secretKey: value.s3?.secretKey ?? "",
      bucket: value.s3?.bucket ?? "",
      region: value.s3?.region ?? "",
      endpointUrl: value.s3?.endpointUrl ?? "",
      usePathStyle: value.s3?.usePathStyle ?? false,
      storageClass: value.s3?.storageClass ?? "",
    },
  };
}
