'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Search,
  Loader,
  AlertCircle,
  Shield,
  UserCheck,
  UserX,
  Mail,
  Plus,
  X,
  Eye,
  EyeOff,
  Trash2,
  Pencil,
  User,
  BookOpen,
  AtSign,
  Lock,
  ShieldCheck,
  GraduationCap,
  UserPlus,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useAdminAccess } from '@/lib/hooks/useAdminAccess';
import { useAuth } from '@/contexts/AuthContext';

interface AdminUser {
  id: string;
  email: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  role: string | null;
  membership_type: string;
  is_active: boolean;
  is_verified: boolean;
  last_login: string | null;
  created_at: string;
}

interface UserStats {
  total: number;
  active: number;
  verified: number;
  admin: number;
  teacher?: number;
  student: number;
}

const emptyForm = {
  full_name: '',
  username: '',
  email: '',
  password: '',
  role: 'student' as 'admin' | 'teacher' | 'student',
};

function getInitials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function formatDate(value: string | null): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function roleLabel(role: string | null): string {
  const r = (role || 'student').toLowerCase();
  if (r === 'admin') return 'Admin';
  if (r === 'teacher') return 'Giáo viên / Trợ giảng';
  return 'Học viên';
}

function roleBadgeClass(role: string | null): string {
  const r = (role || 'student').toLowerCase();
  if (r === 'admin') return 'bg-violet-50 text-violet-700 border-violet-100';
  if (r === 'teacher') return 'bg-amber-50 text-amber-800 border-amber-200 font-bold';
  return 'bg-slate-50 text-slate-600 border-slate-200';
}

export default function AdminUsersPage() {
  const { loading: authLoading, hasAccess } = useAdminAccess();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [stats, setStats] = useState<UserStats>({
    total: 0,
    active: 0,
    verified: 0,
    admin: 0,
    student: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [editForm, setEditForm] = useState({
    full_name: '',
    username: '',
    email: '',
    password: '',
    role: 'student' as 'admin' | 'teacher' | 'student',
    is_active: true,
  });
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);

  useEffect(() => {
    if (!authLoading && hasAccess) {
      fetchUsers();
    }
  }, [authLoading, hasAccess, roleFilter]);

  const fetchUsers = async (search = searchQuery) => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter) params.set('role', roleFilter);

      const response = await fetch(`/api/admin/users?${params.toString()}`);
      if (!response.ok) throw new Error('Không tải được danh sách người dùng');

      const data = await response.json();
      if (!data.success) throw new Error(data.message || 'Lỗi không xác định');

      setUsers(data.data.users || []);
      setStats(data.data.stats || stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi không xác định');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers(searchQuery);
  };

  const openCreateModal = () => {
    setForm(emptyForm);
    setFormError(null);
    setFormSuccess(null);
    setShowPassword(false);
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    if (creating) return;
    setShowCreateModal(false);
  };

  const openEditModal = (user: AdminUser) => {
    setEditingUser(user);
    const rawRole = (user.role || 'student').toLowerCase();
    const resolvedRole: 'admin' | 'teacher' | 'student' =
      rawRole === 'admin' ? 'admin' : rawRole === 'teacher' ? 'teacher' : 'student';

    setEditForm({
      full_name: user.full_name || '',
      username: user.username || '',
      email: user.email || '',
      password: '',
      role: resolvedRole,
      is_active: user.is_active,
    });
    setEditError(null);
    setEditSuccess(null);
    setShowEditPassword(false);
  };

  const closeEditModal = () => {
    if (saving || deleting) return;
    setEditingUser(null);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setEditError(null);
    setEditSuccess(null);

    if (!editForm.full_name.trim() || !editForm.username.trim() || !editForm.email.trim()) {
      setEditError('Vui lòng điền họ tên, tên đăng nhập và email');
      return;
    }

    try {
      setSaving(true);
      const payload: Record<string, any> = {
        full_name: editForm.full_name.trim(),
        username: editForm.username.trim(),
        email: editForm.email.trim().toLowerCase(),
        role: editForm.role,
        is_active: editForm.is_active,
      };
      if (editForm.password.trim()) {
        payload.password = editForm.password;
      }

      const response = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Không thể cập nhật người dùng');
      }

      setEditSuccess(
        editForm.password.trim()
          ? 'Đã cập nhật thông tin và mật khẩu!'
          : 'Cập nhật thông tin thành công!'
      );
      setEditForm((f) => ({ ...f, password: '' }));
      setEditingUser((prev) =>
        prev
          ? {
              ...prev,
              full_name: payload.full_name,
              username: payload.username,
              email: payload.email,
              role: payload.role,
              is_active: payload.is_active,
            }
          : null
      );
      await fetchUsers();

      setTimeout(() => {
        setEditingUser(null);
        setEditSuccess(null);
      }, 800);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Không thể cập nhật người dùng');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (user?: AdminUser | null) => {
    const target = user || editingUser;
    if (!target) return;

    if (currentUser?.id === target.id) {
      setEditError('Bạn không thể tự xóa tài khoản đang đăng nhập');
      return;
    }

    const ok = window.confirm(
      `Xóa người dùng "${target.full_name || target.username}"?\nThao tác này không thể hoàn tác.`
    );
    if (!ok) return;

    try {
      setDeleting(true);
      setEditError(null);
      const response = await fetch(`/api/admin/users/${target.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Không thể xóa người dùng');
      }

      setEditingUser(null);
      await fetchUsers();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Không thể xóa người dùng';
      if (editingUser) setEditError(message);
      else setError(message);
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!form.full_name.trim() || !form.username.trim() || !form.email.trim() || !form.password) {
      setFormError('Vui lòng điền đầy đủ thông tin');
      return;
    }

    try {
      setCreating(true);
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          username: form.username.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          role: form.role,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Không thể tạo người dùng');
      }

      setFormSuccess('Tạo người dùng thành công!');
      setForm(emptyForm);
      await fetchUsers();

      setTimeout(() => {
        setShowCreateModal(false);
        setFormSuccess(null);
      }, 800);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Không thể tạo người dùng');
    } finally {
      setCreating(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!hasAccess) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800 mb-1.5 sm:mb-2">Quản lý người dùng</h1>
        <p className="text-slate-500 text-xs sm:text-sm">
          Danh sách tài khoản đã đăng ký trong hệ thống (bảng users)
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm">Tổng người dùng</p>
              <p className="text-3xl font-bold text-slate-800 mt-1">{stats.total}</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-xl">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm">Đang hoạt động</p>
              <p className="text-3xl font-bold text-slate-800 mt-1">{stats.active}</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl">
              <UserCheck className="w-5 h-5 text-emerald-600" />
            </div>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm">Đã xác thực</p>
              <p className="text-3xl font-bold text-slate-800 mt-1">{stats.verified}</p>
            </div>
            <div className="p-3 bg-sky-50 rounded-xl">
              <Mail className="w-5 h-5 text-sky-600" />
            </div>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-500 text-sm">Admin / GV / Học viên</p>
              <p className="text-2xl font-bold text-slate-800 mt-1">
                {stats.admin}
                <span className="text-base text-slate-400 font-medium"> / {stats.teacher ?? 0} / {stats.student}</span>
              </p>
            </div>
            <div className="p-3 bg-violet-50 rounded-xl">
              <Shield className="w-5 h-5 text-violet-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <form onSubmit={handleSearch} className="relative w-full sm:w-64 md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
          />
        </form>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="w-full sm:w-auto px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
        >
          <option value="">Tất cả vai trò</option>
          <option value="admin">Admin</option>
          <option value="teacher">Giáo viên / Trợ giảng</option>
          <option value="student">Học viên</option>
        </select>
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FFD23F] hover:bg-[#FFE066] text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2.5px_2.5px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            Thêm user
          </button>
          <button
            type="button"
            onClick={() => fetchUsers()}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2.5px_2.5px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
          >
            Làm mới
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-red-700 text-sm font-medium">{error}</p>
          </div>
          <button
            onClick={() => fetchUsers()}
            className="text-sm text-red-600 hover:text-red-700 font-medium"
          >
            Thử lại
          </button>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-16">
            <UserX className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-600 font-medium">Không có người dùng nào</p>
            <p className="text-slate-400 text-sm mt-1">
              Bấm &quot;Thêm user&quot; để tạo tài khoản mới
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[780px] text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-left text-slate-500">
                  <th className="px-5 py-3 font-medium">Người dùng</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Vai trò</th>
                  <th className="px-5 py-3 font-medium">Trạng thái</th>
                  <th className="px-5 py-3 font-medium">Ngày đăng ký</th>
                  <th className="px-5 py-3 font-medium">Đăng nhập cuối</th>
                  <th className="px-5 py-3 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr
                    key={user.id}
                    onClick={() => openEditModal(user)}
                    className="hover:bg-blue-50/50 transition cursor-pointer"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3 min-w-[180px]">
                        {user.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt={user.full_name}
                            className="w-9 h-9 rounded-full object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                            <span className="text-white text-xs font-semibold">
                              {getInitials(user.full_name || user.username)}
                            </span>
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">
                            {user.full_name || '—'}
                          </p>
                          <p className="text-xs text-slate-400 truncate">@{user.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{user.email}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex text-xs font-medium px-2.5 py-1 rounded-full border ${roleBadgeClass(user.role)}`}
                      >
                        {roleLabel(user.role)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col gap-1">
                        <span
                          className={`inline-flex w-fit text-xs font-medium px-2 py-0.5 rounded-full ${
                            user.is_active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-600'
                          }`}
                        >
                          {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                        {!user.is_verified && (
                          <span className="text-[11px] text-slate-400">Chưa xác thực</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                      {formatDate(user.created_at)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                      {formatDate(user.last_login)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div
                        className="flex items-center justify-end gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Sửa"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(user)}
                          disabled={deleting || currentUser?.id === user.id}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed"
                          title="Xóa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeCreateModal}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 15 }}
              transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }}
              className="relative w-full max-w-lg bg-[#FFFDF9] dark:bg-[#1A2616] rounded-[28px] border-2 border-[#121212] shadow-[6px_6px_0_#121212] overflow-hidden my-auto z-10"
            >
              {/* Header: Forest Moss Banner */}
              <div className="bg-[#1A2616] px-6 py-4 flex items-center justify-between border-b-2 border-[#121212]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FFD23F] border-2 border-[#121212] flex items-center justify-center shadow-[2px_2px_0_#121212] shrink-0">
                    <UserPlus className="w-5 h-5 text-[#121212] stroke-[2.5]" />
                  </div>
                  <div>
                    <h2 className="text-white font-black text-base tracking-tight leading-none">
                      Thêm người dùng mới
                    </h2>
                    <p className="text-[#FFD23F] text-xs font-bold mt-1 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-[#FFD23F] rounded-full inline-block animate-pulse" />
                      Tạo tài khoản trong hệ thống NikaLearn
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeCreateModal}
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center justify-center transition-all cursor-pointer"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleCreateUser} className="p-6 space-y-4 max-h-[calc(88vh-80px)] overflow-y-auto">
                {formError && (
                  <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border-2 border-red-500 rounded-xl text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}
                {formSuccess && (
                  <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-500 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{formSuccess}</span>
                  </div>
                )}

                {/* Họ tên */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-1">
                    <User className="w-3.5 h-3.5 text-[#6B8045]" />
                    <span>Họ và tên</span>
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative group">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-[#6B8045] dark:group-focus-within:text-[#FFD23F] transition-colors" />
                    <input
                      type="text"
                      value={form.full_name}
                      onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                      placeholder="Nguyễn Văn A"
                      className="w-full pl-10 pr-4 py-2.5 bg-[#F7F4EB] dark:bg-white/5 border-2 border-[#121212]/15 focus:border-[#6B8045] dark:focus:border-[#FFD23F] focus:bg-white dark:focus:bg-[#131B12] rounded-xl outline-none transition-all text-sm font-semibold text-[#121212] dark:text-white placeholder:text-slate-400 shadow-2xs"
                      required
                    />
                  </div>
                </div>

                {/* Tên đăng nhập */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-1">
                    <AtSign className="w-3.5 h-3.5 text-[#6B8045]" />
                    <span>Tên đăng nhập</span>
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative group">
                    <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-[#6B8045] dark:group-focus-within:text-[#FFD23F] transition-colors" />
                    <input
                      type="text"
                      value={form.username}
                      onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                      placeholder="nguyenvana"
                      className="w-full pl-10 pr-4 py-2.5 bg-[#F7F4EB] dark:bg-white/5 border-2 border-[#121212]/15 focus:border-[#6B8045] dark:focus:border-[#FFD23F] focus:bg-white dark:focus:bg-[#131B12] rounded-xl outline-none transition-all text-sm font-semibold text-[#121212] dark:text-white placeholder:text-slate-400 shadow-2xs"
                      required
                    />
                  </div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pl-1">
                    Chỉ chữ cái, số và dấu gạch dưới (_)
                  </p>
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-1">
                    <Mail className="w-3.5 h-3.5 text-[#6B8045]" />
                    <span>Địa chỉ Email</span>
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative group">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-[#6B8045] dark:group-focus-within:text-[#FFD23F] transition-colors" />
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                      placeholder="email@example.com"
                      className="w-full pl-10 pr-4 py-2.5 bg-[#F7F4EB] dark:bg-white/5 border-2 border-[#121212]/15 focus:border-[#6B8045] dark:focus:border-[#FFD23F] focus:bg-white dark:focus:bg-[#131B12] rounded-xl outline-none transition-all text-sm font-semibold text-[#121212] dark:text-white placeholder:text-slate-400 shadow-2xs"
                      required
                    />
                  </div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pl-1">
                    Dùng email này để đăng nhập và nhận thông báo hệ thống
                  </p>
                </div>

                {/* Mật khẩu */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-1">
                    <Lock className="w-3.5 h-3.5 text-[#6B8045]" />
                    <span>Mật khẩu ban đầu</span>
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative group">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-[#6B8045] dark:group-focus-within:text-[#FFD23F] transition-colors" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                      placeholder="Tối thiểu 6 ký tự"
                      className="w-full pl-10 pr-11 py-2.5 bg-[#F7F4EB] dark:bg-white/5 border-2 border-[#121212]/15 focus:border-[#6B8045] dark:focus:border-[#FFD23F] focus:bg-white dark:focus:bg-[#131B12] rounded-xl outline-none transition-all text-sm font-semibold text-[#121212] dark:text-white placeholder:text-slate-400 shadow-2xs"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer p-1"
                      title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Vai trò */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#6B8045]" />
                    <span>Vai trò tài khoản</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Option 1: Student */}
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, role: 'student' }))}
                      className={`flex items-center gap-2.5 p-3 rounded-xl border-2 transition-all cursor-pointer text-left ${
                        form.role === 'student'
                          ? 'bg-[#FFD23F]/25 border-[#121212] shadow-[2px_2px_0_#121212] text-[#121212] dark:text-white font-bold'
                          : 'bg-[#F7F4EB] dark:bg-white/5 border-transparent hover:border-[#121212]/20 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          form.role === 'student'
                            ? 'bg-[#FFD23F] text-[#121212] border border-[#121212]'
                            : 'bg-slate-200 dark:bg-white/10 text-slate-500'
                        }`}
                      >
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black leading-tight">Học viên</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          Luyện thi & làm bài
                        </p>
                      </div>
                    </button>

                    {/* Option 2: Teacher / Teaching Assistant */}
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, role: 'teacher' }))}
                      className={`flex items-center gap-2.5 p-3 rounded-xl border-2 transition-all cursor-pointer text-left ${
                        form.role === 'teacher'
                          ? 'bg-[#6B8045]/25 border-[#121212] shadow-[2px_2px_0_#121212] text-[#121212] dark:text-white font-bold'
                          : 'bg-[#F7F4EB] dark:bg-white/5 border-transparent hover:border-[#121212]/20 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          form.role === 'teacher'
                            ? 'bg-[#6B8045] text-white border border-[#121212]'
                            : 'bg-slate-200 dark:bg-white/10 text-slate-500'
                        }`}
                      >
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black leading-tight">Giáo viên / Trợ giảng</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          Soạn đề & Góp ý bài thi
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex items-center gap-3 pt-3 border-t-2 border-[#121212]/10">
                  <button
                    type="button"
                    onClick={closeCreateModal}
                    disabled={creating}
                    className="flex-1 px-4 py-2.5 bg-white hover:bg-slate-100 text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2px_2px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer disabled:opacity-50 text-center"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="flex-1 px-5 py-2.5 bg-[#FFD23F] hover:bg-[#FFE066] text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[3px_3px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {creating ? (
                      <>
                        <Loader className="w-4 h-4 animate-spin" />
                        <span>Đang tạo...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 stroke-[3]" />
                        <span>Tạo user</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
<AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeEditModal}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 15 }}
              transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }}
              className="relative w-full max-w-lg bg-[#FFFDF9] dark:bg-[#1A2616] rounded-[28px] border-2 border-[#121212] shadow-[6px_6px_0_#121212] overflow-hidden my-auto z-10"
            >
              {/* Header */}
              <div className="bg-[#1A2616] px-6 py-4 flex items-center justify-between border-b-2 border-[#121212]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FFD23F] border-2 border-[#121212] flex items-center justify-center shadow-[2px_2px_0_#121212] shrink-0">
                    <Pencil className="w-4 h-4 text-[#121212] stroke-[2.5]" />
                  </div>
                  <div>
                    <h2 className="text-white font-black text-base tracking-tight leading-none">
                      Chi tiết người dùng
                    </h2>
                    <p className="text-[#FFD23F] text-xs font-bold mt-1">
                      @{editingUser.username} · {roleLabel(editingUser.role)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center justify-center transition-all cursor-pointer"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleUpdateUser} className="p-6 space-y-4 max-h-[calc(88vh-80px)] overflow-y-auto">
                {editError && (
                  <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border-2 border-red-500 rounded-xl text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{editError}</span>
                  </div>
                )}
                {editSuccess && (
                  <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-500 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{editSuccess}</span>
                  </div>
                )}

                {/* Họ tên */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-1">
                    <User className="w-3.5 h-3.5 text-[#6B8045]" />
                    <span>Họ và tên</span>
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative group">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-[#6B8045] dark:group-focus-within:text-[#FFD23F] transition-colors" />
                    <input
                      type="text"
                      value={editForm.full_name}
                      onChange={(e) => setEditForm((f) => ({ ...f, full_name: e.target.value }))}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#F7F4EB] dark:bg-white/5 border-2 border-[#121212]/15 focus:border-[#6B8045] dark:focus:border-[#FFD23F] focus:bg-white dark:focus:bg-[#131B12] rounded-xl outline-none transition-all text-sm font-semibold text-[#121212] dark:text-white placeholder:text-slate-400 shadow-2xs"
                      required
                    />
                  </div>
                </div>

                {/* Tên đăng nhập */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-1">
                    <AtSign className="w-3.5 h-3.5 text-[#6B8045]" />
                    <span>Tên đăng nhập</span>
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative group">
                    <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-[#6B8045] dark:group-focus-within:text-[#FFD23F] transition-colors" />
                    <input
                      type="text"
                      value={editForm.username}
                      onChange={(e) => setEditForm((f) => ({ ...f, username: e.target.value }))}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#F7F4EB] dark:bg-white/5 border-2 border-[#121212]/15 focus:border-[#6B8045] dark:focus:border-[#FFD23F] focus:bg-white dark:focus:bg-[#131B12] rounded-xl outline-none transition-all text-sm font-semibold text-[#121212] dark:text-white placeholder:text-slate-400 shadow-2xs"
                      required
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-1">
                    <Mail className="w-3.5 h-3.5 text-[#6B8045]" />
                    <span>Địa chỉ Email</span>
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative group">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-[#6B8045] dark:group-focus-within:text-[#FFD23F] transition-colors" />
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#F7F4EB] dark:bg-white/5 border-2 border-[#121212]/15 focus:border-[#6B8045] dark:focus:border-[#FFD23F] focus:bg-white dark:focus:bg-[#131B12] rounded-xl outline-none transition-all text-sm font-semibold text-[#121212] dark:text-white placeholder:text-slate-400 shadow-2xs"
                      required
                    />
                  </div>
                </div>

                {/* Đổi mật khẩu */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-1">
                    <Lock className="w-3.5 h-3.5 text-[#6B8045]" />
                    <span>Đổi mật khẩu mới</span>
                  </label>
                  <div className="relative group">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-[#6B8045] dark:group-focus-within:text-[#FFD23F] transition-colors" />
                    <input
                      type={showEditPassword ? 'text' : 'password'}
                      value={editForm.password}
                      onChange={(e) => setEditForm((f) => ({ ...f, password: e.target.value }))}
                      placeholder="Để trống nếu không đổi mật khẩu"
                      className="w-full pl-10 pr-11 py-2.5 bg-[#F7F4EB] dark:bg-white/5 border-2 border-[#121212]/15 focus:border-[#6B8045] dark:focus:border-[#FFD23F] focus:bg-white dark:focus:bg-[#131B12] rounded-xl outline-none transition-all text-sm font-semibold text-[#121212] dark:text-white placeholder:text-slate-400 shadow-2xs"
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditPassword((v) => !v)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer p-1"
                      title={showEditPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showEditPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pl-1">
                    Chỉ điền nếu muốn đổi mật khẩu mới (tối thiểu 6 ký tự)
                  </p>
                </div>

                {/* Vai trò & Trạng thái */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#6B8045]" />
                      <span>Vai trò</span>
                    </label>
                    <select
                      value={editForm.role}
                      onChange={(e) =>
                        setEditForm((f) => ({
                          ...f,
                          role: e.target.value as 'admin' | 'teacher' | 'student',
                        }))
                      }
                      className="w-full px-3.5 py-2.5 bg-[#F7F4EB] dark:bg-white/5 border-2 border-[#121212]/15 focus:border-[#6B8045] dark:focus:border-[#FFD23F] focus:bg-white dark:focus:bg-[#131B12] rounded-xl text-xs font-bold text-[#121212] dark:text-white outline-none cursor-pointer"
                    >
                      <option value="student">Học viên</option>
                      <option value="teacher">Giáo viên / Trợ giảng</option>
                      <option value="admin">Quản trị viên (Admin)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 pl-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#6B8045]" />
                      <span>Trạng thái</span>
                    </label>
                    <select
                      value={editForm.is_active ? '1' : '0'}
                      onChange={(e) =>
                        setEditForm((f) => ({ ...f, is_active: e.target.value === '1' }))
                      }
                      className="w-full px-3.5 py-2.5 bg-[#F7F4EB] dark:bg-white/5 border-2 border-[#121212]/15 focus:border-[#6B8045] dark:focus:border-[#FFD23F] focus:bg-white dark:focus:bg-[#131B12] rounded-xl text-xs font-bold text-[#121212] dark:text-white outline-none cursor-pointer"
                    >
                      <option value="1">Active (Đang hoạt động)</option>
                      <option value="0">Inactive (Vô hiệu hóa)</option>
                    </select>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="flex items-center gap-2.5 pt-3 border-t-2 border-[#121212]/10">
                  <button
                    type="button"
                    onClick={() => handleDeleteUser(editingUser)}
                    disabled={saving || deleting || currentUser?.id === editingUser.id}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 border-2 border-red-200 rounded-xl text-xs font-black uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {deleting ? <Loader className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    <span>Xóa</span>
                  </button>
                  <button
                    type="button"
                    onClick={closeEditModal}
                    disabled={saving || deleting}
                    className="flex-1 px-4 py-2.5 bg-white hover:bg-slate-100 text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2px_2px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer disabled:opacity-50 text-center"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={saving || deleting}
                    className="flex-1 px-4 py-2.5 bg-[#FFD23F] hover:bg-[#FFE066] text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[3px_3px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    {saving ? (
                      <>
                        <Loader className="w-4 h-4 animate-spin" />
                        <span>Đang lưu...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                        <span>Lưu thay đổi</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}