import { describe, expect, it } from 'vitest'
import {
  canChangeBoardRole,
  canChangeWorkspaceRole,
  canInviteBoard,
  canInviteWorkspace,
  canRemoveBoardMember,
  canRemoveWorkspaceMember,
  effectiveBoardRole,
} from './policy'

const ok = null
const code = (r: { code: string } | null) => r?.code ?? null

describe('Workspace: mời', () => {
  it('Owner mời Admin và Member', () => {
    expect(canInviteWorkspace('owner', 'admin', 0)).toBe(ok)
    expect(canInviteWorkspace('owner', 'member', 4)).toBe(ok)
  })
  it('Admin chỉ mời Member', () => {
    expect(canInviteWorkspace('admin', 'member', 1)).toBe(ok)
    expect(code(canInviteWorkspace('admin', 'admin', 1))).toBe('ERR_FORBIDDEN')
  })
  it('Member và người ngoài không mời được', () => {
    expect(code(canInviteWorkspace('member', 'member', 0))).toBe('ERR_FORBIDDEN')
    expect(code(canInviteWorkspace(null, 'member', 0))).toBe('ERR_FORBIDDEN')
  })
  it('Tối đa 5 Admin', () => {
    expect(code(canInviteWorkspace('owner', 'admin', 5))).toBe('ERR_ADMIN_LIMIT')
  })
})

describe('Workspace: đổi vai trò', () => {
  it('Owner nâng Member lên Admin, hạ Admin xuống Member', () => {
    expect(canChangeWorkspaceRole('owner', 'member', 'admin', 2, false)).toBe(ok)
    expect(canChangeWorkspaceRole('owner', 'admin', 'member', 5, false)).toBe(ok)
  })
  it('Không đổi vai trò Owner, không tự đổi', () => {
    expect(canChangeWorkspaceRole('owner', 'owner', 'admin', 0, false)?.message).toBe('Không thể thay đổi vai trò Owner')
    expect(code(canChangeWorkspaceRole('admin', 'admin', 'member', 1, true))).toBe('ERR_FORBIDDEN')
  })
  it('Admin và Member không đổi được vai trò', () => {
    expect(code(canChangeWorkspaceRole('admin', 'member', 'admin', 0, false))).toBe('ERR_FORBIDDEN')
    expect(canChangeWorkspaceRole('admin', 'admin', 'member', 1, false)?.message).toBe('Bạn không có quyền thay đổi vai trò này')
    expect(code(canChangeWorkspaceRole('member', 'member', 'admin', 0, false))).toBe('ERR_FORBIDDEN')
  })
  it('Nâng Admin thứ 6 bị chặn', () => {
    expect(code(canChangeWorkspaceRole('owner', 'member', 'admin', 5, false))).toBe('ERR_ADMIN_LIMIT')
  })
  it('Người không thuộc workspace', () => {
    expect(code(canChangeWorkspaceRole('owner', null, 'admin', 0, false))).toBe('ERR_NOT_FOUND')
  })
})

describe('Workspace: gỡ thành viên', () => {
  it('Owner gỡ Admin và Member', () => {
    expect(canRemoveWorkspaceMember('owner', 'admin', false)).toBe(ok)
    expect(canRemoveWorkspaceMember('owner', 'member', false)).toBe(ok)
  })
  it('Admin gỡ Member, không gỡ Admin khác', () => {
    expect(canRemoveWorkspaceMember('admin', 'member', false)).toBe(ok)
    expect(canRemoveWorkspaceMember('admin', 'admin', false)?.message).toBe('Admin không thể xóa Admin khác. Liên hệ Owner.')
  })
  it('Không ai gỡ được Owner, Owner không tự rời', () => {
    expect(canRemoveWorkspaceMember('admin', 'owner', false)?.message).toBe('Không thể xóa Owner. Chuyển quyền Owner trước.')
    expect(code(canRemoveWorkspaceMember('owner', 'owner', true))).toBe('ERR_FORBIDDEN')
  })
  it('Admin và Member tự rời được, Member không gỡ người khác', () => {
    expect(canRemoveWorkspaceMember('member', 'member', true)).toBe(ok)
    expect(canRemoveWorkspaceMember('admin', 'admin', true)).toBe(ok)
    expect(code(canRemoveWorkspaceMember('member', 'member', false))).toBe('ERR_FORBIDDEN')
  })
})

describe('Board: vai trò thực tế', () => {
  it('Owner/Admin workspace là Board Admin kể cả bảng riêng tư', () => {
    expect(effectiveBoardRole('owner', null, 'private')).toBe('board_admin')
    expect(effectiveBoardRole('admin', 'viewer', 'private')).toBe('board_admin')
  })
  it('Vai trò gán riêng được ưu tiên', () => {
    expect(effectiveBoardRole('member', 'viewer', 'workspace')).toBe('viewer')
    expect(effectiveBoardRole('member', 'board_admin', 'private')).toBe('board_admin')
  })
  it('Member workspace mặc định Board Member ở bảng workspace và public, không vào bảng riêng tư', () => {
    expect(effectiveBoardRole('member', null, 'workspace')).toBe('board_member')
    expect(effectiveBoardRole('member', null, 'public')).toBe('board_member')
    expect(effectiveBoardRole('member', null, 'private')).toBe(null)
  })
  it('Single-Board Guest tối đa Board Member', () => {
    expect(effectiveBoardRole(null, 'board_admin', 'private')).toBe('board_member')
    expect(effectiveBoardRole(null, 'viewer', 'private')).toBe('viewer')
  })
  it('Người ngoài không có vai trò, kể cả bảng public (chỉ đọc qua Rules)', () => {
    expect(effectiveBoardRole(null, null, 'public')).toBe(null)
  })
})

describe('Board: mời', () => {
  it('Board Admin mời thành viên workspace với mọi vai trò', () => {
    expect(canInviteBoard('board_admin', 'member', false, 'board_admin', 0)).toBe(ok)
    expect(canInviteBoard('board_admin', 'member', false, 'viewer', 0)).toBe(ok)
  })
  it('Người ngoài workspace thành Guest, chỉ Member hoặc Viewer', () => {
    expect(canInviteBoard('board_admin', null, false, 'board_member', 0)).toBe(ok)
    expect(code(canInviteBoard('board_admin', null, false, 'board_admin', 0))).toBe('ERR_FORBIDDEN')
  })
  it('Board Member và Viewer không mời được', () => {
    expect(code(canInviteBoard('board_member', 'member', false, 'viewer', 0))).toBe('ERR_FORBIDDEN')
    expect(code(canInviteBoard('viewer', 'member', false, 'viewer', 0))).toBe('ERR_FORBIDDEN')
  })
  it('Đã ở trong bảng hoặc là Owner/Admin workspace', () => {
    expect(code(canInviteBoard('board_admin', 'member', true, 'viewer', 0))).toBe('ERR_ALREADY_MEMBER')
    expect(code(canInviteBoard('board_admin', 'admin', false, 'viewer', 0))).toBe('ERR_ALREADY_MEMBER')
  })
  it('Tối đa 5 Board Admin', () => {
    expect(code(canInviteBoard('board_admin', 'member', false, 'board_admin', 5))).toBe('ERR_BOARD_ADMIN_LIMIT')
  })
})

describe('Board: đổi vai trò và gỡ', () => {
  it('Board Admin đổi vai trò thành viên', () => {
    expect(canChangeBoardRole('board_admin', 'member', 'viewer', 'board_member', 1)).toBe(ok)
  })
  it('Không đổi Owner/Admin workspace, không nâng Guest lên Admin', () => {
    expect(code(canChangeBoardRole('board_admin', 'owner', 'board_admin', 'viewer', 1))).toBe('ERR_FORBIDDEN')
    expect(code(canChangeBoardRole('board_admin', null, 'viewer', 'board_admin', 0))).toBe('ERR_FORBIDDEN')
  })
  it('Board Member không đổi được', () => {
    expect(code(canChangeBoardRole('board_member', 'member', 'viewer', 'board_member', 0))).toBe('ERR_FORBIDDEN')
  })
  it('Giới hạn 5 Board Admin khi nâng', () => {
    expect(code(canChangeBoardRole('board_admin', 'member', 'viewer', 'board_admin', 5))).toBe('ERR_BOARD_ADMIN_LIMIT')
    expect(canChangeBoardRole('board_admin', 'member', 'board_admin', 'board_admin', 5)).toBe(ok)
  })
  it('Gỡ thành viên: Board Admin gỡ được, tự rời được, không gỡ Owner/Admin workspace', () => {
    expect(canRemoveBoardMember('board_admin', 'member', 'viewer', false)).toBe(ok)
    expect(canRemoveBoardMember('viewer', null, 'viewer', true)).toBe(ok)
    expect(code(canRemoveBoardMember('board_member', 'member', 'viewer', false))).toBe('ERR_FORBIDDEN')
    expect(code(canRemoveBoardMember('board_admin', 'admin', 'board_admin', false))).toBe('ERR_FORBIDDEN')
  })
})
