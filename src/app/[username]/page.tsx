"use client";

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { UserProfile, ActivityData, ProfileTab } from '@/types/profile';
import ActivityHeatmap from '@/components/ActivityHeatmap';
import ExamAccuracyChart from '@/components/ExamAccuracyChart';

import PageContainer from '@/components/PageContainer';
import AvatarWithProBadge from '@/components/AvatarWithProBadge';
import { Calendar, Award, Clock, BookOpen, FileText, Globe, Linkedin, Github, Twitter, Facebook, Eye, Heart, MessageCircle, ArrowRight, Settings as SettingsIcon, Bookmark, UserX } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import CertificateModal from '@/components/CertificateModal';
import RoleBadge from '@/components/RoleBadge';
import { useAuth } from '@/contexts/AuthContext';

// Custom hook for drag-to-scroll functionality with carousel-like behavior
function useDragToScroll() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const hasMovedRef = useRef(false);
  const startYRef = useRef(0);
  const lastXRef = useRef(0);
  const velocityRef = useRef(0);
  const lastTimeRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);
  const clickBlockedRef = useRef(false);

  // Smooth momentum scrolling animation
  const animateScroll = useCallback(() => {
    if (!scrollContainerRef.current || Math.abs(velocityRef.current) < 0.5) {
      velocityRef.current = 0;
      animationFrameRef.current = null;
      return;
    }

    scrollContainerRef.current.scrollLeft -= velocityRef.current;
    velocityRef.current *= 0.95; // Friction factor for smooth deceleration

    animationFrameRef.current = requestAnimationFrame(animateScroll);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!scrollContainerRef.current) return;
    
    // Cancel any ongoing momentum scroll
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    
    // Allow drag from anywhere, including cards/links
    isDraggingRef.current = true;
    hasMovedRef.current = false;
    clickBlockedRef.current = false;
    startXRef.current = e.pageX;
    startYRef.current = e.pageY;
    lastXRef.current = e.pageX;
    scrollLeftRef.current = scrollContainerRef.current.scrollLeft;
    velocityRef.current = 0;
    lastTimeRef.current = Date.now();
    
    // Change cursor
    if (scrollContainerRef.current) {
      scrollContainerRef.current.style.cursor = 'grabbing';
      scrollContainerRef.current.style.scrollBehavior = 'auto'; // Disable smooth scroll during drag
    }
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !scrollContainerRef.current) return;
    
    const currentTime = Date.now();
    const deltaTime = currentTime - lastTimeRef.current;
    const walkX = e.pageX - startXRef.current;
    const walkY = Math.abs(e.pageY - startYRef.current);
    const deltaX = e.pageX - lastXRef.current;
    
    // Only start scrolling if moved horizontally more than vertically
    // and moved more than 3px (threshold to distinguish click from drag)
    if (Math.abs(walkX) > 3 && Math.abs(walkX) > walkY) {
      if (!hasMovedRef.current) {
        hasMovedRef.current = true;
        clickBlockedRef.current = true;
      }
      
      e.preventDefault();
      e.stopPropagation();
      
      // Prevent text selection while dragging
      if (scrollContainerRef.current) {
        scrollContainerRef.current.style.userSelect = 'none';
        // Disable pointer events on links only
        const links = scrollContainerRef.current.querySelectorAll('a');
        links.forEach(link => {
          (link as HTMLElement).style.pointerEvents = 'none';
        });
      }
      
      // Calculate velocity for momentum scrolling
      if (deltaTime > 0) {
        velocityRef.current = (deltaX / deltaTime) * 16; // Normalize to 60fps
      }
      
      // Update scroll position smoothly
      scrollContainerRef.current.scrollLeft = scrollLeftRef.current - walkX;
      
      lastXRef.current = e.pageX;
      lastTimeRef.current = currentTime;
    }
  }, []);

  const handleMouseUp = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!scrollContainerRef.current) return;
    
    const wasDragging = hasMovedRef.current;
    
    isDraggingRef.current = false;
    
    // Restore styles
    if (scrollContainerRef.current) {
      scrollContainerRef.current.style.cursor = 'grab';
      scrollContainerRef.current.style.userSelect = '';
      scrollContainerRef.current.style.scrollBehavior = 'smooth';
      // Restore pointer events on links
      const links = scrollContainerRef.current.querySelectorAll('a');
      links.forEach(link => {
        (link as HTMLElement).style.pointerEvents = '';
      });
    }
    
    // If we dragged, prevent click on links and start momentum scroll
    if (wasDragging) {
      e.preventDefault();
      e.stopPropagation();
      
      // Start momentum scrolling if velocity is significant
      if (Math.abs(velocityRef.current) > 1) {
        animationFrameRef.current = requestAnimationFrame(animateScroll);
      }
      
      // Block clicks temporarily
      setTimeout(() => {
        clickBlockedRef.current = false;
        hasMovedRef.current = false;
      }, 100);
    } else {
      // Reset immediately if no drag occurred
      hasMovedRef.current = false;
      clickBlockedRef.current = false;
    }
  }, [animateScroll]);

  const handleMouseLeave = useCallback(() => {
    if (!scrollContainerRef.current) return;
    
    const wasDragging = hasMovedRef.current;
    
    isDraggingRef.current = false;
    
    // Restore styles
    if (scrollContainerRef.current) {
      scrollContainerRef.current.style.cursor = 'grab';
      scrollContainerRef.current.style.userSelect = '';
      scrollContainerRef.current.style.scrollBehavior = 'smooth';
      // Restore pointer events on links
      const links = scrollContainerRef.current.querySelectorAll('a');
      links.forEach(link => {
        (link as HTMLElement).style.pointerEvents = '';
      });
    }
    
    // Start momentum scrolling if we were dragging
    if (wasDragging && Math.abs(velocityRef.current) > 1) {
      animationFrameRef.current = requestAnimationFrame(animateScroll);
    }
    
    // Reset after a delay
    setTimeout(() => {
      hasMovedRef.current = false;
      clickBlockedRef.current = false;
    }, 100);
  }, [animateScroll]);

  // Handle click on links - prevent if we dragged
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleClick = (e: MouseEvent) => {
      if (clickBlockedRef.current || hasMovedRef.current) {
        const target = e.target as HTMLElement;
        const link = target.closest('a');
        if (link) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };

    container.addEventListener('click', handleClick, true);
    return () => {
      container.removeEventListener('click', handleClick, true);
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return {
    scrollContainerRef,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleMouseLeave,
  };
}

export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const rawParamUsername = (params?.username as string) || '';
  const paramUsername = decodeURIComponent(rawParamUsername).replace(/^@/, '').trim().toLowerCase();
  const username = rawParamUsername;
  const { user: currentUser, isAuthenticated, isLoading: authLoading } = useAuth();

  const userRole = (currentUser?.role || (currentUser as any)?.user_metadata?.role || '').trim().toLowerCase();
  const currentUsername = (currentUser?.username || '').trim().toLowerCase();

  // Rào quyền truy cập: Chỉ cho phép tài khoản Học viên (student) xem trang tiến độ của chính mình
  const isAuthorized =
    !authLoading &&
    isAuthenticated &&
    !!currentUser &&
    userRole !== 'admin' &&
    userRole !== 'teacher' &&
    currentUsername === paramUsername;

  // Điều hướng bảo vệ route theo vai trò và quyền sở hữu
  useEffect(() => {
    if (authLoading) return;

    // 1. Chưa đăng nhập: Chuyển hướng về trang đăng nhập
    if (!isAuthenticated || !currentUser) {
      router.replace('/auth/login');
      return;
    }

    // 2. Nếu là Admin: Điều hướng về /admin
    if (userRole === 'admin') {
      router.replace('/admin');
      return;
    }

    // 3. Nếu là Teacher: Điều hướng về /admin/exams
    if (userRole === 'teacher') {
      router.replace('/admin/exams');
      return;
    }

    // 4. Nếu là Student nhưng username trên URL không trùng khớp với tài khoản hiện tại:
    // Chặn xem tiến độ người khác và chuyển hướng về trang cá nhân của chính mình
    if (currentUsername && paramUsername !== currentUsername) {
      router.replace(`/${currentUser.username}`);
      return;
    }
  }, [authLoading, isAuthenticated, currentUser, userRole, currentUsername, paramUsername, router]);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activityData, setActivityData] = useState<ActivityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('enrolled');
  const [articles, setArticles] = useState<any[]>([]);
  const [articlesLoading, setArticlesLoading] = useState(false);
  const [enrolledCourses, setEnrolledCourses] = useState<any[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [completedCourses, setCompletedCourses] = useState<any[]>([]);
  const [completedCoursesLoading, setCompletedCoursesLoading] = useState(false);
  const [savedArticles, setSavedArticles] = useState<any[]>([]);
  const [savedArticlesLoading, setSavedArticlesLoading] = useState(false);
  const [selectedCertificate, setSelectedCertificate] = useState<any>(null);

  // Drag-to-scroll hooks for courses and articles
  const coursesDragScroll = useDragToScroll();
  const articlesDragScroll = useDragToScroll();
  const completedCoursesDragScroll = useDragToScroll();
  const savedArticlesDragScroll = useDragToScroll();

  const tabs: ProfileTab[] = [
    { id: 'enrolled', label: 'Khoá học đã đăng ký', count: profile?.total_courses_enrolled },
    { id: 'completed', label: 'Khóa học đã hoàn thành', count: profile?.total_courses_completed },
    { id: 'certificates', label: 'Chứng chỉ', count: profile?.total_courses_completed },
    { id: 'articles', label: 'Bài viết', count: profile?.total_articles_published },
    { id: 'saved', label: 'Bài viết đã lưu' },
  ];

  useEffect(() => {
    // Chỉ tải dữ liệu khi đã xác thực đúng chính chủ học viên
    if (!isAuthorized || !currentUser?.username) return;

    const fetchProfileData = async () => {
      setLoading(true);
      
      // 1. Fetch Profile (Critical)
      fetch(`/api/users/${encodeURIComponent(currentUser.username)}`)
        .then(res => res.json())
        .then(data => {
          if (!data.success) {
            throw new Error(data.message);
          }
          setProfile(data.data);
        })
        .catch(err => {
          setError(err.message || 'Không thể tải thông tin người dùng');
        })
        .finally(() => {
          setLoading(false);
        });

      // 2. Fetch Activities (Non-critical, load in background)
      fetch(`/api/users/${encodeURIComponent(currentUser.username)}/activities`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setActivityData(data.data);
          }
        })
        .catch(console.error);
    };

    fetchProfileData();
  }, [isAuthorized, currentUser?.username]);

  // Fetch articles when articles tab is selected
  useEffect(() => {
    const fetchArticles = async () => {
      if (!isAuthorized || activeTab !== 'articles' || !profile) return;
      
      try {
        setArticlesLoading(true);
        const res = await fetch(`/api/blog/posts?userId=${profile.id}&status=published&limit=12&offset=0`);
        const data = await res.json();
        
        if (data.success && data.data?.posts) {
          setArticles(data.data.posts);
        }
      } catch (err) {
        console.error('Failed to fetch articles:', err);
      } finally {
        setArticlesLoading(false);
      }
    };

    fetchArticles();
  }, [isAuthorized, activeTab, profile]);

  // Fetch enrolled courses when enrolled tab is selected
  useEffect(() => {
    const fetchEnrolledCourses = async () => {
      if (!isAuthorized || activeTab !== 'enrolled' || !currentUser?.username) return;
      
      try {
        setCoursesLoading(true);
        const res = await fetch(`/api/users/${encodeURIComponent(currentUser.username)}/courses`);
        const data = await res.json();
        
        if (data.success && data.data?.courses) {
          setEnrolledCourses(data.data.courses);
        }
      } catch (err) {
        console.error('Failed to fetch enrolled courses:', err);
      } finally {
        setCoursesLoading(false);
      }
    };

    fetchEnrolledCourses();
  }, [isAuthorized, activeTab, currentUser?.username]);

  // Fetch completed courses when completed tab is selected
  useEffect(() => {
    const fetchCompletedCourses = async () => {
      if (!isAuthorized || activeTab !== 'completed' || !currentUser?.username) return;
      
      try {
        setCompletedCoursesLoading(true);
        const res = await fetch(`/api/users/${encodeURIComponent(currentUser.username)}/courses?completed=true`);
        const data = await res.json();
        
        if (data.success && data.data?.courses) {
          setCompletedCourses(data.data.courses);
        }
      } catch (err) {
        console.error('Failed to fetch completed courses:', err);
      } finally {
        setCompletedCoursesLoading(false);
      }
    };

    fetchCompletedCourses();
  }, [isAuthorized, activeTab, currentUser?.username]);

  // Fetch saved articles when saved tab is selected
  useEffect(() => {
    const fetchSavedArticles = async () => {
      if (!isAuthorized || activeTab !== 'saved' || !currentUser?.username) return;
      
      try {
        setSavedArticlesLoading(true);
        const res = await fetch(`/api/users/${encodeURIComponent(currentUser.username)}/saved?limit=12&offset=0`);
        const data = await res.json();
        
        if (data.success && data.data?.posts) {
          setSavedArticles(data.data.posts);
        }
      } catch (err) {
        console.error('Failed to fetch saved articles:', err);
      } finally {
        setSavedArticlesLoading(false);
      }
    };

    fetchSavedArticles();
  }, [isAuthorized, activeTab, currentUser?.username]);

  // Màn hình xác thực quyền truy cập hoặc đang chờ chuyển hướng
  if (authLoading || !isAuthorized) {
    return (
      <PageContainer>
        <div className="max-w-7xl mx-auto py-16 px-4 flex flex-col items-center justify-center min-h-[60vh]">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-4"></div>
          <p className="text-sm font-bold text-muted-foreground">
            Đang xác thực quyền truy cập trang cá nhân...
          </p>
        </div>
      </PageContainer>
    );
  }

  if (loading) {
    return (
      <PageContainer>
        <div className="max-w-7xl mx-auto py-8 px-4">
          {/* Profile Header Skeleton */}
          <div className="bg-white dark:bg-[#1B261A] rounded-2xl border-2 border-[#121212]/15 shadow-[4px_4px_0_#121212]/10 overflow-hidden mb-6 animate-pulse">
            <div className="h-32 sm:h-40 bg-stone-200 dark:bg-stone-800"></div>
            <div className="p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="-mt-16 sm:-mt-20 w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-stone-300 dark:bg-stone-700 border-4 border-white dark:border-[#1B261A]"></div>
                <div className="flex-1 space-y-3 w-full">
                  <div className="h-8 bg-stone-200 dark:bg-stone-700 rounded-lg w-56"></div>
                  <div className="h-5 bg-stone-100 dark:bg-stone-800 rounded-lg w-32"></div>
                  <div className="h-4 bg-stone-100 dark:bg-stone-800 rounded-lg w-full max-w-md"></div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Grid Skeleton */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white dark:bg-[#1B261A] rounded-2xl border-2 border-[#121212]/15 shadow-[3px_3px_0_#121212]/10 p-4 animate-pulse"
              >
                <div className="h-10 w-10 bg-stone-200 dark:bg-stone-700 rounded-xl mb-3"></div>
                <div className="h-7 bg-stone-200 dark:bg-stone-700 rounded-lg w-16 mb-2"></div>
                <div className="h-3 bg-stone-100 dark:bg-stone-800 rounded-lg w-20"></div>
              </div>
            ))}
          </div>

          {/* Activity Heatmap Skeleton */}
          <div className="bg-white dark:bg-[#1B261A] rounded-2xl border-2 border-[#121212]/15 shadow-[4px_4px_0_#121212]/10 p-6 mb-6 animate-pulse">
            <div className="h-6 bg-stone-200 dark:bg-stone-700 rounded-lg w-52 mb-4"></div>
            <div className="h-28 bg-stone-100 dark:bg-stone-800 rounded-xl w-full"></div>
          </div>
        </div>
      </PageContainer>
    );
  }

  if (error || !profile) {
    return (
      <PageContainer>
        <div className="flex items-center justify-center min-h-[60vh] px-4">
          <div className="bg-white dark:bg-[#1B261A] rounded-2xl border-2 border-[#121212] dark:border-[#2F422B] shadow-[5px_5px_0_#121212] p-8 max-w-md w-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#FFD23F] border-2 border-[#121212] shadow-[3px_3px_0_#121212] flex items-center justify-center text-3xl mx-auto mb-4">
              <UserX className="w-8 h-8 text-[#121212]" />
            </div>
            <h1 className="text-2xl font-black text-[#121212] dark:text-white mb-2 tracking-tight">
              Không tìm thấy người dùng
            </h1>
            <p className="text-stone-600 dark:text-stone-400 font-semibold text-sm mb-6">
              {error || 'Người dùng không tồn tại hoặc đã bị xóa'}
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-full border-2 border-[#121212] bg-[#6B8045] hover:bg-[#556834] text-white font-black text-sm shadow-[3px_3px_0_#121212] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#121212] transition-all"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </PageContainer>
    );
  }

  const joinDate = new Date(profile.created_at).toLocaleDateString('vi-VN', {
    year: 'numeric',
    month: 'long',
  });

  return (
    <PageContainer>
      <div className="max-w-7xl mx-auto py-8 px-4">
        {/* Profile Header */}
        <div className="bg-white dark:bg-[#1B261A] rounded-2xl border-2 border-[#121212] dark:border-[#2F422B] shadow-[5px_5px_0_#121212] dark:shadow-[5px_5px_0_#0D150C] mb-6 overflow-hidden">
          {/* Decorative Cover Banner */}
          <div className="h-28 sm:h-36 bg-gradient-to-r from-[#6B8045] via-[#556834] to-[#FFD23F] relative border-b-2 border-[#121212] dark:border-[#2F422B] overflow-hidden">
            {/* Geometric accents in banner */}
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#121212_1.5px,transparent_1.5px)] [background-size:16px_16px]"></div>
            <div className="absolute right-4 top-4 hidden sm:flex items-center gap-2">
              <RoleBadge
                role={profile.role}
                className="text-xs px-3 py-1 border-2 border-[#121212] shadow-[2px_2px_0_#121212]"
              />
            </div>
          </div>

          {/* Profile Card Body */}
          <div className="px-5 sm:px-8 pb-7 pt-0 relative">
            <div className="flex flex-col sm:flex-row gap-5 sm:gap-8 items-start">
              {/* Avatar overlapping banner */}
              <div className="-mt-14 sm:-mt-16 flex-shrink-0 relative z-10">
                <div className="p-1 bg-white dark:bg-[#1B261A] rounded-full border-[3.5px] border-[#121212] shadow-[4px_4px_0_#121212] inline-block">
                  <AvatarWithProBadge
                    avatarUrl={profile.avatar_url}
                    fullName={profile.full_name}
                    isPro={profile.membership_type === 'PRO'}
                    size="2xl"
                  />
                </div>
              </div>

              {/* Profile Info & Actions */}
              <div className="flex-1 min-w-0 pt-2 sm:pt-4 w-full">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-2.5">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h1 className="text-2xl sm:text-3xl font-black text-[#121212] dark:text-white tracking-tight">
                        {profile.full_name}
                      </h1>
                      {/* Mobile Badge */}
                      <div className="sm:hidden">
                        <RoleBadge role={profile.role} />
                      </div>
                    </div>
                    <p className="text-sm sm:text-base font-extrabold text-[#6B8045] dark:text-[#A7D170] mt-0.5">
                      @{profile.username}
                    </p>
                  </div>

                  {/* Actions (Settings button if viewing own profile) */}
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {currentUser?.username === profile.username && (
                      <Link
                        href="/settings"
                        className="px-4 py-2 rounded-full border-2 border-[#121212] bg-[#FFD23F] hover:bg-[#FFE072] text-[#121212] font-black text-xs sm:text-sm shadow-[2.5px_2.5px_0_#121212] hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#121212] active:translate-y-0 active:shadow-[1px_1px_0_#121212] transition-all flex items-center gap-1.5"
                      >
                        <SettingsIcon className="w-3.5 h-3.5" />
                        <span>Cài đặt tài khoản</span>
                      </Link>
                    )}
                  </div>
                </div>

                {profile.bio && (
                  <p className="text-stone-700 dark:text-stone-300 font-medium text-sm sm:text-base mb-3 max-w-3xl leading-relaxed">
                    {profile.bio}
                  </p>
                )}

                {/* Academic & Target score highlights if present */}
                {(profile.university || profile.major || profile.target_score) && (
                  <div className="flex flex-wrap gap-2 mb-3.5">
                    {profile.target_score && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF3CD] dark:bg-[#3D2C00] border-2 border-[#121212] text-xs font-black text-[#856404] dark:text-[#FFD23F] shadow-[1.5px_1.5px_0_#121212]">
                        Mục tiêu TOEIC: {profile.target_score}
                      </span>
                    )}
                    {profile.university && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-800 border-2 border-[#121212] dark:border-[#2F422B] text-xs font-black text-stone-800 dark:text-stone-200 shadow-[1.5px_1.5px_0_#121212]">
                        {profile.university}
                      </span>
                    )}
                    {profile.major && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F2FE] dark:bg-[#082F49] border-2 border-[#121212] text-xs font-black text-[#0369A1] dark:text-[#38BDF8] shadow-[1.5px_1.5px_0_#121212]">
                        {profile.major}
                      </span>
                    )}
                  </div>
                )}

                {/* Social Links */}
                {(profile.website || profile.linkedin || profile.github || profile.twitter || profile.facebook) && (
                  <div className="flex flex-wrap gap-2.5 mb-3.5">
                    {profile.website && (
                      <a
                        href={profile.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1 bg-white dark:bg-[#1B261A] border-2 border-[#121212] rounded-full text-xs font-black text-[#121212] dark:text-white shadow-[2px_2px_0_#121212] hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#121212] transition-all"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Website</span>
                      </a>
                    )}
                    {profile.github && (
                      <a
                        href={profile.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1 bg-[#121212] text-white border-2 border-[#121212] rounded-full text-xs font-black shadow-[2px_2px_0_#6B8045] hover:-translate-y-0.5 transition-all"
                      >
                        <Github className="w-3.5 h-3.5" />
                        <span>GitHub</span>
                      </a>
                    )}
                    {profile.linkedin && (
                      <a
                        href={profile.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1 bg-[#0284C7] text-white border-2 border-[#121212] rounded-full text-xs font-black shadow-[2px_2px_0_#121212] hover:-translate-y-0.5 transition-all"
                      >
                        <Linkedin className="w-3.5 h-3.5" />
                        <span>LinkedIn</span>
                      </a>
                    )}
                    {profile.facebook && (
                      <a
                        href={profile.facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1 bg-[#2563EB] text-white border-2 border-[#121212] rounded-full text-xs font-black shadow-[2px_2px_0_#121212] hover:-translate-y-0.5 transition-all"
                      >
                        <Facebook className="w-3.5 h-3.5" />
                        <span>Facebook</span>
                      </a>
                    )}
                  </div>
                )}

                {/* Key metadata pills */}
                <div className="flex flex-wrap gap-2.5 text-xs font-extrabold text-stone-700 dark:text-stone-300 pt-3 border-t-2 border-stone-200 dark:border-stone-800">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 dark:bg-stone-800 border border-stone-300 dark:border-stone-700">
                    <Calendar className="w-3.5 h-3.5 text-stone-500" />
                    <span>Tham gia từ {joinDate}</span>
                  </div>
                  {profile.learning_streak > 0 && (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF3CD] dark:bg-[#3D2C00] border-2 border-[#121212] text-[#856404] dark:text-[#FFD23F] shadow-[1.5px_1.5px_0_#121212]">
                      <Award className="w-3.5 h-3.5" />
                      <span>{profile.learning_streak} ngày streak</span>
                    </div>
                  )}
                  {profile.total_study_time > 0 && (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E0F2FE] dark:bg-[#082F49] border-2 border-[#121212] text-[#0369A1] dark:text-[#38BDF8] shadow-[1.5px_1.5px_0_#121212]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{Math.floor(profile.total_study_time / 60)}h {profile.total_study_time % 60}m học tập</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>



        {/* Activity Heatmap - Always show, even if no data */}
        <div className="mb-6">
          <ActivityHeatmap
            activities={activityData?.activities || []}
            totalCount={activityData?.total_count || 0}
            currentStreak={activityData?.current_streak || 0}
          />
        </div>

        {/* Exam Accuracy Chart */}
        <div className="mb-6">
          <ExamAccuracyChart username={currentUser?.username || username} />
        </div>
      </div>
      {/* Certificate Modal */}
      {selectedCertificate && (
        <CertificateModal
          isOpen={!!selectedCertificate}
          onClose={() => setSelectedCertificate(null)}
          data={selectedCertificate}
          disableCelebration={true}
        />
      )}
    </PageContainer>
  );
}
