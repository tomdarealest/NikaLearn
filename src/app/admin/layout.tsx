'use client';

import { ToastProvider } from "@/contexts/ToastContext";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Loader,
  LayoutDashboard,
  Settings,
  LogOut,
  Home,
  Search,
  Bell,
  MessageSquare,
  Moon,
  ChevronRight,
  ChevronDown,
  Users,
  ClipboardList,
  Brain,
  GraduationCap,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import type { LucideIcon } from "lucide-react";

type NavLink = {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
};

type NavDropdown = {
  id: string;
  label: string;
  icon: LucideIcon;
  children: { id: string; label: string; href: string; icon: LucideIcon }[];
};

type NavItem = NavLink | NavDropdown;

function isDropdown(item: NavItem): item is NavDropdown {
  return "children" in item;
}

const navigationGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "TỔNG QUAN",
    items: [
      { id: "dashboard", label: "Bảng điều khiển", href: "/admin", icon: LayoutDashboard },
      { id: "users", label: "Quản lý người dùng", href: "/admin/users", icon: Users },
      { id: "exams", label: "Ngân hàng đề thi TOEIC", href: "/admin/exams", icon: ClipboardList },
      { id: "student-results", label: "Kết quả bài làm SV", href: "/admin/student-results", icon: GraduationCap },
      { id: "review", label: "Gia sư AI & Ôn tập", href: "/admin/review", icon: Brain },
      { id: "comments", label: "Bình luận & Góp ý", href: "/admin/comments", icon: MessageSquare },
    ],
  },
  {
    label: "HỆ THỐNG",
    items: [
      { id: "settings", label: "Cài đặt & Bảo mật", href: "/admin/settings", icon: Settings },
    ],
  },
];

function getBreadcrumb(pathname: string): { parent: string; current: string } {
  if (pathname === "/admin") return { parent: "Quản trị", current: "Bảng điều khiển" };
  if (pathname.startsWith("/admin/users")) return { parent: "Quản trị", current: "Người dùng & Sinh viên" };
  if (pathname.startsWith("/admin/exams")) return { parent: "Quản trị", current: "Ngân hàng đề thi" };
  if (pathname.startsWith("/admin/student-results")) return { parent: "Quản trị", current: "Kết quả bài làm SV" };
  if (pathname.startsWith("/admin/review")) return { parent: "Quản trị", current: "Gia sư AI" };
  if (pathname.startsWith("/admin/comments")) return { parent: "Quản trị", current: "Bình luận & Góp ý" };
  if (pathname.startsWith("/admin/settings")) return { parent: "Hệ thống", current: "Cài đặt bảo mật" };
  return { parent: "Quản trị", current: "Admin Hub" };
}

function getUserInitials(name?: string): string {
  if (!name) return "AD";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [contentMenuOpen, setContentMenuOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Tự động đóng Drawer trên mobile/tablet khi điều hướng sang trang mới
  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/auth/login");
    }
  }, [isLoading, isAuthenticated, router]);

  const userRole = user?.role?.toLowerCase();
  const isTeacher = userRole === "teacher";
  const hasAccess = userRole === "admin" || isTeacher;

  // Giới hạn quyền cho Giáo viên/Trợ giảng: chỉ được dùng Module Ngân hàng đề thi (/admin/exams), Kết quả SV (/admin/student-results) & Bình luận (/admin/comments)
  useEffect(() => {
    if (isTeacher && mounted && isAuthenticated) {
      const isAllowed =
        pathname.startsWith("/admin/exams") ||
        pathname.startsWith("/admin/student-results") ||
        pathname.startsWith("/admin/comments");
      if (!isAllowed) {
        router.replace("/admin/exams");
      }
    }
  }, [isTeacher, mounted, isAuthenticated, pathname, router]);

  // Menu điều hướng dành riêng cho Giáo viên / Trợ giảng (Hook phải được gọi trước mọi early return)
  const visibleNavigationGroups = useMemo(() => {
    if (!isTeacher) return navigationGroups;
    return [
      {
        label: "CHỨC NĂNG GIẢNG VIÊN",
        items: [
          {
            id: "exams",
            label: "Ngân hàng đề thi TOEIC",
            href: "/admin/exams",
            icon: ClipboardList,
          },
          {
            id: "student-results",
            label: "Kết quả bài làm SV",
            href: "/admin/student-results",
            icon: GraduationCap,
          },
          {
            id: "comments",
            label: "Bình luận & Góp ý",
            href: "/admin/comments",
            icon: MessageSquare,
          },
        ],
      },
    ];
  }, [isTeacher]);

  // Early returns bắt đầu từ đây (sau toàn bộ Hooks)
  if (!mounted || isLoading) {
    return (
      <div className="min-h-screen bg-[#FBF9F4] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#121212] border-t-[#6B8045] rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-700 text-sm font-bold">Đang kiểm tra quyền quản trị...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-[#FBF9F4] flex items-center justify-center p-4">
        <div className="text-center max-w-md bg-[#FFFDF9] rounded-3xl shadow-[6px_6px_0_#121212] border-2 border-[#121212] p-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-red-100 border-2 border-[#121212] rounded-2xl mb-5 shadow-[2px_2px_0_#121212]">
            <ShieldCheck className="w-7 h-7 text-red-600" />
          </div>
          <h2 className="text-xl font-black text-[#121212] mb-2">Quyền truy cập bị giới hạn</h2>
          <p className="text-slate-600 text-sm font-medium mb-6">
            Khu vực này chỉ dành riêng cho Quản trị viên (Admin) và Giảng viên (Teacher).
          </p>
          <button
            onClick={() => router.push("/")}
            className="px-6 py-2.5 bg-[#FFD23F] text-[#121212] font-black rounded-xl border-2 border-[#121212] shadow-[3px_3px_0_#121212] active:translate-y-0.5 transition-all text-xs uppercase tracking-wider cursor-pointer"
          >
            Về Trang chủ
          </button>
        </div>
      </div>
    );
  }

  // Chặn hiển thị màn hình nếu Giáo viên đang truy cập trang không được phép
  if (
    isTeacher &&
    !pathname.startsWith("/admin/exams") &&
    !pathname.startsWith("/admin/student-results") &&
    !pathname.startsWith("/admin/comments")
  ) {
    return (
      <div className="min-h-screen bg-[#FBF9F4] flex items-center justify-center p-4">
        <div className="text-center max-w-md bg-[#FFFDF9] rounded-3xl shadow-[6px_6px_0_#121212] border-2 border-[#121212] p-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-amber-100 border-2 border-[#121212] rounded-2xl mb-5 shadow-[2px_2px_0_#121212]">
            <ShieldCheck className="w-7 h-7 text-amber-600" />
          </div>
          <h2 className="text-xl font-black text-[#121212] mb-2">Đang chuyển hướng...</h2>
          <p className="text-slate-600 text-sm font-medium mb-6">
            Tài khoản Giáo viên / Trợ giảng chỉ được truy cập Ngân hàng đề thi, Kết quả bài làm SV và Bình luận & Góp ý.
          </p>
        </div>
      </div>
    );
  }

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  };

  const breadcrumb = getBreadcrumb(pathname);
  const initials = getUserInitials(user?.full_name);
  const displayName = user?.full_name || (isTeacher ? "Giáo viên / Trợ giảng" : "Quản trị viên");

  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#F7F4EB] text-[#121212] flex overflow-x-clip">
        {/* Backdrop tối mờ khi mở Sidebar Drawer trên Mobile & Tablet */}
        {mobileSidebarOpen && (
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px] z-40 lg:hidden"
            aria-hidden="true"
          />
        )}

        {/* Sidebar: Drawer trượt trên Mobile/Tablet (< 1024px), cố định trên Desktop (lg:) */}
        <aside
          className={`fixed inset-y-0 left-0 h-screen w-[265px] max-w-[85vw] bg-[#FFFDF9] border-r-2 border-[#121212] flex flex-col z-50 transition-transform duration-200 ease-out lg:z-40 lg:translate-x-0 lg:shadow-sm ${
            mobileSidebarOpen
              ? "translate-x-0 shadow-[6px_0_24px_rgba(0,0,0,0.2)]"
              : "-translate-x-full"
          }`}
        >
          {/* Brand */}
          <div className="px-5 pt-5 sm:pt-6 pb-4 border-b-2 border-[#121212]/10 flex items-center justify-between gap-2">
            <Link
              href="/admin"
              onClick={() => setMobileSidebarOpen(false)}
              className="flex items-center gap-3 min-w-0"
            >
              <BrandLogo href="" height={38} className="rounded-xl border border-[#121212] shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-black text-[#121212] leading-tight">NikaLearn</span>
                  <span className="bg-[#FFD23F] text-[#121212] border border-[#121212] text-[8px] font-black px-1.5 py-0.2 rounded shadow-[1px_1px_0_#121212] uppercase shrink-0">
                    {isTeacher ? "TEACHER" : "ADMIN"}
                  </span>
                </div>
                <p className="text-[11px] font-bold text-slate-500 truncate">
                  {isTeacher ? "Cổng Giáo Viên / Trợ Giảng" : "Cổng Quản Trị Hệ Thống"}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-xl border border-[#121212]/20 bg-white text-slate-600 hover:text-[#121212] hover:bg-slate-100 transition cursor-pointer shrink-0"
              aria-label="Đóng menu điều hướng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
            {visibleNavigationGroups.map((group) => (
              <div key={group.label}>
                <p className="px-3 mb-2 text-[10px] font-black tracking-widest text-slate-400 uppercase">
                  {group.label}
                </p>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    if (isDropdown(item)) {
                      const Icon = item.icon;
                      const isChildActive = item.children.some((child) =>
                        pathname === child.href || pathname.startsWith(`${child.href}/`)
                      );

                      return (
                        <div key={item.id}>
                          <button
                            type="button"
                            onClick={() => setContentMenuOpen((open) => !open)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                              isChildActive
                                ? "bg-[#6B8045] text-white border-2 border-[#121212] shadow-[2.5px_2.5px_0_#121212]"
                                : "text-slate-700 hover:bg-[#6B8045]/10 hover:text-[#121212] border-2 border-transparent"
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="flex-1 text-left">{item.label}</span>
                            <ChevronDown
                              className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                                contentMenuOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>

                          {contentMenuOpen && (
                            <div className="mt-1 ml-3 pl-3 border-l-2 border-[#121212]/20 space-y-1">
                              {item.children.map((child) => {
                                const ChildIcon = child.icon;
                                const childActive =
                                  pathname === child.href || pathname.startsWith(`${child.href}/`);

                                return (
                                  <Link
                                    key={child.id}
                                    href={child.href}
                                    prefetch={true}
                                    onClick={() => setMobileSidebarOpen(false)}
                                    onMouseEnter={() => {
                                      try {
                                        router.prefetch(child.href);
                                      } catch (e) {}
                                    }}
                                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                                      childActive
                                        ? "bg-[#FFD23F] text-[#121212] border border-[#121212] font-black shadow-[1.5px_1.5px_0_#121212]"
                                        : "text-slate-600 hover:bg-slate-100 hover:text-[#121212]"
                                    }`}
                                  >
                                    <ChildIcon className="w-3.5 h-3.5 shrink-0" />
                                    <span>{child.label}</span>
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    }

                    const Icon = item.icon;
                    const active = isActive(item.href);

                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        prefetch={true}
                        onClick={() => setMobileSidebarOpen(false)}
                        onMouseEnter={() => {
                          try {
                            router.prefetch(item.href);
                          } catch (e) {}
                        }}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-black transition-all ${
                          active
                            ? "bg-[#6B8045] text-white border-2 border-[#121212] shadow-[2.5px_2.5px_0_#121212]"
                            : "text-slate-700 hover:bg-[#6B8045]/10 hover:text-[#121212] border-2 border-transparent"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* User profile footer */}
          <div className="border-t-2 border-[#121212]/15 p-3 bg-white">
            <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-2xl border border-transparent hover:border-[#121212]/15 transition">
              <div className="w-10 h-10 bg-[#FFD23F] rounded-xl border-2 border-[#121212] flex items-center justify-center shrink-0 shadow-[2px_2px_0_#121212]">
                <span className="text-[#121212] text-xs font-black">{initials}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-black text-[#121212] truncate">{displayName}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="bg-[#FF6B2C] text-white text-[9px] font-black px-1.5 py-0.2 rounded border border-[#121212] uppercase leading-tight">
                    {user?.role || "ADMIN"}
                  </span>
                </div>
              </div>
              <button
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace: Full width (100%) on mobile/tablet, offset by 265px sidebar on desktop */}
        <main className="flex-1 w-full min-w-0 lg:ml-[265px] flex flex-col min-h-screen">
          {/* Top header */}
          <header className="sticky top-0 z-30 h-16 bg-[#FFFDF9]/95 backdrop-blur-md border-b-2 border-[#121212] flex items-center justify-between gap-2 px-3 sm:px-6 shrink-0">
            {/* Left: Mobile Drawer Button + Breadcrumb */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl border-2 border-[#121212] bg-white hover:bg-[#FFD23F]/40 text-[#121212] shadow-[2px_2px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer shrink-0"
                aria-label="Mở menu quản trị"
              >
                <Menu className="w-4 h-4 stroke-[2.5]" />
              </button>

              <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-bold text-slate-500 min-w-0">
                <span className="hidden sm:inline text-slate-400 uppercase tracking-wider shrink-0">
                  {breadcrumb.parent}
                </span>
                <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-[#121212] font-black px-2 py-0.5 bg-[#FFD23F]/30 rounded border border-[#121212]/20 truncate max-w-[165px] sm:max-w-none">
                  {breadcrumb.current}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div className="hidden md:flex items-center gap-2 bg-white border-2 border-[#121212]/20 focus-within:border-[#6B8045] rounded-xl px-3 py-1.5 w-52 lg:w-60 shadow-[1.5px_1.5px_0_rgba(18,18,18,0.06)] transition-all">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Tìm kiếm người dùng, đề..."
                  className="bg-transparent text-xs text-[#121212] placeholder:text-slate-400 outline-none flex-1 w-full font-semibold"
                />
              </div>

              <button
                type="button"
                onClick={() => router.push("/")}
                className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 bg-[#FFD23F] hover:bg-[#FFE066] text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2px_2px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all cursor-pointer"
                title="Về Trang chủ"
              >
                <Home className="w-3.5 h-3.5 stroke-[3]" />
                <span className="hidden sm:inline">Về Trang chủ</span>
              </button>

              <div className="w-9 h-9 bg-[#6B8045] text-white rounded-xl border-2 border-[#121212] flex items-center justify-center font-black text-xs shadow-[2px_2px_0_#121212] shrink-0">
                {initials}
              </div>
            </div>
          </header>

          {/* Page content */}
          <div className="flex-1 w-full min-w-0 overflow-x-clip">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto w-full min-w-0"
            >
              {children}
            </motion.div>
          </div>
        </main>
      </div>
    </ToastProvider>
  );
}
