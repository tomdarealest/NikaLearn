'use client';

import React from 'react';

export interface RoleBadgeProps {
  role?: string | null;
  className?: string;
}

export default function RoleBadge({ role, className = '' }: RoleBadgeProps) {
  const normalized = (role || '').trim().toLowerCase();

  if (normalized === 'admin') {
    return (
      <span
        className={`inline-flex items-center text-[10px] font-bold uppercase px-2 py-0.5 rounded-full tracking-wide bg-amber-100 text-amber-800 border border-amber-300 ${className}`}
      >
        ADMIN
      </span>
    );
  }

  if (normalized === 'teacher') {
    return (
      <span
        className={`inline-flex items-center text-[10px] font-bold uppercase px-2 py-0.5 rounded-full tracking-wide bg-emerald-100 text-emerald-800 border border-emerald-300 ${className}`}
      >
        GIÁO VIÊN
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center text-[10px] font-bold uppercase px-2 py-0.5 rounded-full tracking-wide bg-slate-100 text-slate-700 border border-slate-300 ${className}`}
    >
      HỌC VIÊN
    </span>
  );
}
