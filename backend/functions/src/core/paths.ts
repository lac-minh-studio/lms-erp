import { db } from './firebase'

export const col = {
  users: () => db.collection('users'),
  user: (uid: string) => db.doc(`users/${uid}`),
  workspace: (wsId: string) => db.doc(`workspaces/${wsId}`),
  wsMembers: (wsId: string) => db.collection(`workspaces/${wsId}/members`),
  wsMember: (wsId: string, uid: string) => db.doc(`workspaces/${wsId}/members/${uid}`),
  wsInvites: (wsId: string) => db.collection(`workspaces/${wsId}/invites`),
  boards: () => db.collection('boards'),
  board: (boardId: string) => db.doc(`boards/${boardId}`),
  boardMember: (boardId: string, uid: string) => db.doc(`boards/${boardId}/members/${uid}`),
  boardInvites: (boardId: string) => db.collection(`boards/${boardId}/invites`),
  permissionUpdates: () => db.collection('permissionUpdates'),
  auditLogs: () => db.collection('auditLogs'),
}
