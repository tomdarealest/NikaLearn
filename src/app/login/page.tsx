'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Eye, EyeOff, Lock, User, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { supabase } from '@/lib/supabase';
import BrandLogo from '@/components/BrandLogo';
import ForgotPasswordModal from '@/components/ForgotPasswordModal';

function resolveSafeCallbackUrl(raw: string | null): string {
  if (!raw || typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/';
  }
  return trimmed;
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isAuthenticated, isLoading } = useAuth();
  const toast = useToast();

  const callbackUrl = resolveSafeCallbackUrl(
    searchParams.get('callbackUrl') || searchParams.get('redirect')
  );

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(callbackUrl);
    }
  }, [isLoading, isAuthenticated, callbackUrl, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      toast.error('Vui lòng nhập đầy đủ tài khoản và mật khẩu');
      return;
    }

    try {
      setSubmitting(true);
      await login(identifier.trim(), password, rememberMe);
      toast.success('Đăng nhập thành công!');
      router.replace(callbackUrl);
    } catch (err: any) {
      toast.error(err?.message || 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!supabase) {
      toast.error('Hệ thống đăng nhập Google chưa sẵn sàng');
      return;
    }
    try {
      setGoogleLoading(true);
      if (typeof window !== 'undefined') {
        document.cookie = 'google_auth_intent=login; path=/; max-age=300';
        if (callbackUrl && callbackUrl !== '/') {
          sessionStorage.setItem('auth_callback_url', callbackUrl);
        }
      }
      const redirectTo = `${window.location.origin}/auth/callback?intent=login&provider=google`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) throw error;
    } catch (err: any) {
      toast.error(err?.message || 'Không thể kết nối Google');
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4EB] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FFFDF9] border-2 border-[#121212] rounded-3xl shadow-[6px_6px_0_#121212] overflow-hidden">
        <div className="bg-[#1A2616] px-6 py-5 border-b-2 border-[#121212] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo href="/" height={36} className="rounded-xl border border-[#121212]" />
            <div>
              <h1 className="text-lg font-black text-white leading-tight">Đăng nhập NikaLearn</h1>
              <p className="text-xs font-medium text-white/75">
                Nền tảng luyện thi TOEIC thông minh
              </p>
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-[#FFD23F] border border-[#121212] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-[#121212]" />
          </div>
        </div>

        <div className="p-6 space-y-5">
          {callbackUrl !== '/' && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900">
              Vui lòng đăng nhập đúng tài khoản của bạn để xem nội dung đã yêu cầu.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                Email / Tên đăng nhập / Số điện thoại
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com hoặc username"
                  className="w-full pl-10 pr-4 py-2.5 bg-white border-2 border-[#121212]/20 focus:border-[#6B8045] rounded-xl text-sm font-semibold text-[#121212] outline-none transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700 mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  className="w-full pl-10 pr-11 py-2.5 bg-white border-2 border-[#121212]/20 focus:border-[#6B8045] rounded-xl text-sm font-semibold text-[#121212] outline-none transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 accent-[#6B8045]"
                />
                Ghi nhớ đăng nhập
              </label>
              <button
                type="button"
                onClick={() => setIsForgotOpen(true)}
                className="font-bold text-[#6B8045] hover:underline cursor-pointer"
              >
                Quên mật khẩu?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting || isLoading}
              className="w-full py-3 bg-[#FFD23F] hover:bg-[#FFE066] text-[#121212] font-black text-sm uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[3px_3px_0_#121212] active:translate-y-0.5 active:shadow-none transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-[11px] font-bold text-slate-400 uppercase">Hoặc</span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading}
            className="w-full py-2.5 bg-white hover:bg-slate-50 text-[#121212] font-bold text-sm rounded-xl border-2 border-[#121212] shadow-[2px_2px_0_#121212] transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>{googleLoading ? 'Đang chuyển hướng...' : 'Tiếp tục với Google'}</span>
          </button>

          <div className="text-center pt-1">
            <Link href="/" className="text-xs font-bold text-slate-500 hover:text-[#121212] underline">
              Quay về Trang chủ
            </Link>
          </div>
        </div>
      </div>

      <ForgotPasswordModal
        isOpen={isForgotOpen}
        onClose={() => setIsForgotOpen(false)}
      />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F7F4EB]">
          <div className="w-10 h-10 border-4 border-[#121212] border-t-[#6B8045] rounded-full animate-spin" />
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
