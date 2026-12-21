// Giới hạn theo BA (RBAC-05, RBAC-08).
export const LIMITS = {
  adminsPerWorkspace: 5,
  boardAdminsPerBoard: 5,
  permissionUpdateDays: 7,
  batchSize: 450,
} as const
