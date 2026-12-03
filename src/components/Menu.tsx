"use client";

import {
  Home,
  Sparkles,
  Brain,
  GraduationCap,
  SettingsIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";

interface MenuItem {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  href: string;
}

const publicMenuItems: MenuItem[] = [
  {
    id: "home",
    icon: Home,
    label: "Trang chủ",
    href: "/",
  },
  {
    id: "ai-tutor",
    icon: Sparkles,
    label: "Gia sư AI",
    href: "/ai-tutor",
  },
  {
    id: "review",
    icon: Brain,
    label: "Ôn tập",
    href: "/review",
  },
  {
    id: "exam",
    icon: GraduationCap,
    label: "Thi",
    href: "/exam",
  },
];

const adminMenuItem: MenuItem = {
  id: "admin",
  icon: SettingsIcon,
  label: "Admin",
  href: "/admin",
};

const teacherMenuItem: MenuItem = {
  id: "teacher",
  icon: GraduationCap,
  label: "Teacher",
  href: "/admin/exams",
};

export default function Menu() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Đồng bộ nguồn đọc vai trò với Header và RoleBadge
  const rawRole = user?.role || (user as any)?.user_metadata?.role || "";
  const userRole = String(rawRole).trim().toLowerCase();
  const isAdmin = userRole === "admin";
  const isTeacher = userRole === "teacher";

  let managementItem: MenuItem | null = null;
  if (isAdmin) {
    managementItem = adminMenuItem;
  } else if (isTeacher) {
    managementItem = teacherMenuItem;
  }

  const allMobileItems = managementItem
    ? [...publicMenuItems, managementItem]
    : publicMenuItems;

  const renderDesktopItem = (item: MenuItem, isManagement = false) => {
    const Icon = item.icon;
    const isActive =
      pathname === item.href ||
      (item.href !== "/" && pathname.startsWith(`${item.href}/`));

    return (
      <Link
        key={item.id}
        href={item.href}
        prefetch={true}
        onMouseEnter={() => {
          try {
            router.prefetch(item.href);
          } catch (e) {
            // ignore prefetch errors
          }
        }}
        className={`
          group flex flex-col items-center justify-center w-full py-2 px-1 rounded-xl
          transition-all duration-200 cursor-pointer pointer-events-auto
          ${
            isActive
              ? isManagement
                ? "bg-[#FF6B2C] text-white border-2 border-[#121212] shadow-[2.5px_2.5px_0_#121212]"
                : "bg-[#6B8045] text-white border-2 border-[#121212] shadow-[2.5px_2.5px_0_#121212]"
              : isManagement
              ? "text-muted-foreground hover:text-[#FF6B2C] hover:bg-[#FF6B2C]/10"
              : "text-stone-600 dark:text-stone-400 hover:text-foreground hover:bg-[#6B8045]/10"
          }
        `}
        title={item.label}
      >
        <Icon
          className={`
            h-5 w-5 mb-1 transition-colors duration-200 flex-shrink-0
            ${
              isActive
                ? "text-white"
                : isManagement
                ? "text-muted-foreground group-hover:text-[#FF6B2C]"
                : "text-stone-500 group-hover:text-foreground"
            }
          `}
        />
        <span
          className={`
            text-[11px] font-bold transition-colors duration-200 text-center leading-tight
            ${
              isActive
                ? "text-white"
                : isManagement
                ? "text-muted-foreground group-hover:text-[#FF6B2C]"
                : "text-stone-600 dark:text-stone-400 group-hover:text-foreground"
            }
          `}
        >
          {item.label}
        </span>
      </Link>
    );
  };

  return (
    <>
      {/* 1. DESKTOP SIDEBAR (Visible on md and up: >= 768px) */}
      <aside
        className="hidden md:flex fixed left-0 top-[64px] h-[calc(100vh-64px)] w-[88px] flex-col items-center justify-start py-3 px-2 border-r-2 border-[#121212]/15 dark:border-[#2F422B] bg-[#FFFDF9] dark:bg-[#151F14] transition-colors duration-300 shadow-sm z-30 pointer-events-auto select-none overflow-y-auto"
      >
        {/* Navigation Items */}
        <nav className="flex flex-col items-center space-y-1.5 w-full">
          {publicMenuItems.map((item) => renderDesktopItem(item, false))}

          {/* Role-based Management Item placed directly below the 4 main items with subtle divider */}
          {managementItem && (
            <div className="w-full pt-2 mt-1.5 border-t-2 border-[#121212]/10 dark:border-white/10 flex flex-col items-center">
              {renderDesktopItem(managementItem, true)}
            </div>
          )}
        </nav>
      </aside>

      {/* 2. MOBILE BOTTOM NAVIGATION BAR (Visible on mobile: < 768px) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFDF9]/95 dark:bg-[#151F14]/95 backdrop-blur-md border-t-2 border-[#121212]/15 dark:border-[#2F422B] px-2 py-1.5 flex items-center justify-around shadow-[0_-4px_16px_rgba(0,0,0,0.06)]"
      >
        {allMobileItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(`${item.href}/`));
          const isManagement = item.id === "admin" || item.id === "teacher";

          return (
            <Link
              key={item.id}
              href={item.href}
              prefetch={true}
              onTouchStart={() => {
                try {
                  router.prefetch(item.href);
                } catch (e) {}
              }}
              className={`flex flex-col items-center justify-center flex-1 py-1 rounded-xl transition-all ${
                isActive
                  ? isManagement
                    ? "text-[#FF6B2C] font-black"
                    : "text-[#6B8045] font-black"
                  : "text-slate-500 dark:text-slate-400 hover:text-[#121212] dark:hover:text-white"
              }`}
            >
              <div
                className={`p-1 rounded-lg transition-transform ${
                  isActive
                    ? isManagement
                      ? "bg-[#FF6B2C]/15 scale-110"
                      : "bg-[#6B8045]/15 scale-110"
                    : ""
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${
                    isActive
                      ? isManagement
                        ? "text-[#FF6B2C]"
                        : "text-[#6B8045]"
                      : ""
                  }`}
                />
              </div>
              <span className="text-[10px] font-bold mt-0.5 leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
