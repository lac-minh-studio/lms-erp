// Lớp đọc ghi Firestore của Phase 1. Chỉ được tải động qua services/remote.ts.
export { createWorkspaceDoc, updateWorkspaceDoc, deleteWorkspaceDoc, listMyWorkspaces, listWorkspaceMembers } from './workspaces'
export { createBoardDoc, updateBoardDoc, setBoardStatusDoc, deleteBoardDoc, listBoards, listActiveBoards } from './boards'
export { loadRemoteData } from './load'
export {
  inviteWorkspaceMemberFn,
  updateWorkspaceMemberRoleFn,
  removeWorkspaceMemberFn,
  inviteBoardMemberFn,
  updateBoardMemberRoleFn,
  removeBoardMemberFn,
  claimInvitesFn,
  watchPermissionUpdates,
} from './members'
