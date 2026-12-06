'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Volume2,
  Send,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  Bookmark,
  Maximize,
  Minimize,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
} from 'lucide-react';
import PageContainer from '@/components/PageContainer';
import PageShell from '@/components/PageShell';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import {
  enrichQuestion,
  groupQuestionsByContext,
  EnrichedQuestionItem,
  QuestionGroup,
} from '@/lib/toeic-passage-helpers';

export default function ExamPracticeRoomPage() {
  const { user } = useAuth();
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const testId = (params?.id as string) || '';
  const [resolvedTestId, setResolvedTestId] = useState<string>(testId);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Đọc params
  const rawParts = searchParams.get('parts') || '1,2,3,4,5,6,7';
  const rawTimeLimit = searchParams.get('time_limit') || '';
  const rawMode = searchParams.get('mode') || '';

  // Chế độ thi Full Test (Proctor nhẹ) - CHỈ kích hoạt khi rawMode === 'full_test'
  const isFullTest = rawMode === 'full_test';

  const selectedPartsArray = useMemo(() => {
    const list = rawParts
      .split(',')
      .map((p) => parseInt(p.trim(), 10))
      .filter((n) => !isNaN(n) && n >= 1 && n <= 7);
    return list.length > 0 ? list : [1, 2, 3, 4, 5, 6, 7];
  }, [rawParts]);

  const [testTitle, setTestTitle] = useState('Đề thi TOEIC');
  const [questions, setQuestions] = useState<EnrichedQuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Active Part tab
  const [activePart, setActivePart] = useState<number>(selectedPartsArray[0] || 1);

  // User state làm bài
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [highlightedQNum, setHighlightedQNum] = useState<number | null>(null);

  // 1. Fullscreen Mode State & Hook
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    handleFsChange();
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.warn('Fullscreen request error:', err);
    }
  };

  // 2. Light Proctor: Lắng nghe và đếm số lần rời Tab (CHỈ chạy khi isFullTest)
  const [tabSwitchCount, setTabSwitchCount] = useState<number>(0);
  const [showTabWarningModal, setShowTabWarningModal] = useState<boolean>(false);
  const hasLeftRef = useRef<boolean>(false);
  const lastLeftTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!isFullTest) return;

    const handleUserLeft = () => {
      if (!hasLeftRef.current) {
        hasLeftRef.current = true;
        lastLeftTimeRef.current = Date.now();
      }
    };

    const handleUserReturned = () => {
      if (hasLeftRef.current) {
        hasLeftRef.current = false;
        // Kiểm tra rời khỏi quá 400ms để tránh các event giật nhẹ
        if (Date.now() - lastLeftTimeRef.current > 400) {
          setTabSwitchCount((prev) => {
            const nextVal = prev + 1;
            setShowTabWarningModal(true);
            return nextVal;
          });
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleUserLeft();
      } else {
        handleUserReturned();
      }
    };

    const handleBlur = () => {
      handleUserLeft();
    };

    const handleFocus = () => {
      handleUserReturned();
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('copy', handleCopy);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('copy', handleCopy);
    };
  }, [isFullTest]);

  // Đồng hồ đếm ngược (nếu có time_limit)
  const initialSeconds = useMemo(() => {
    const mins = parseInt(rawTimeLimit, 10);
    return !isNaN(mins) && mins > 0 ? mins * 60 : null;
  }, [rawTimeLimit]);

  const [timeLeft, setTimeLeft] = useState<number | null>(initialSeconds);

  // Đồng bộ activePart nếu selectedParts thay đổi
  useEffect(() => {
    if (selectedPartsArray.length > 0 && !selectedPartsArray.includes(activePart)) {
      setActivePart(selectedPartsArray[0]);
    }
  }, [selectedPartsArray, activePart]);

  // 3. Fetch đề thi và câu hỏi đã lọc theo Part từ Supabase + Enrich với Passage / Audio / Image
  useEffect(() => {
    const loadPracticeData = async () => {
      try {
        setLoading(true);
        setError(null);

        if (!testId) {
          setError('Không tìm thấy mã đề thi.');
          return;
        }

        if (!supabase) {
          setError('Không thể kết nối Supabase client.');
          return;
        }

        const isUUID = (str: string) =>
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
        let actualId = testId;

        if (!isUUID(testId)) {
          const { data: firstPublished } = await supabase
            .from('tests')
            .select('id, title')
            .eq('status', 'published')
            .limit(1)
            .single();

          if (firstPublished?.id) {
            actualId = firstPublished.id;
            setTestTitle(firstPublished.title || 'Đề thi TOEIC Full Test');
          }
        } else {
          const { data: testData } = await supabase
            .from('tests')
            .select('title')
            .eq('id', actualId)
            .single();

          if (testData?.title) {
            setTestTitle(testData.title);
          }
        }

        setResolvedTestId(actualId);

        // Query bảng questions
        const { data: qList, error: qError } = await supabase
          .from('questions')
          .select('*')
          .eq('test_id', actualId)
          .in('part_number', selectedPartsArray)
          .order('question_number', { ascending: true });

        if (qError) {
          console.error('Supabase questions query error:', qError);
          throw new Error('Lỗi truy vấn câu hỏi từ hệ thống.');
        }

        if (!qList || qList.length === 0) {
          setError(`Không có câu hỏi nào trong các phần đã chọn (Part ${selectedPartsArray.join(', ')}).`);
          return;
        }

        // Tự động làm giàu dữ liệu câu hỏi với đoạn văn đọc hiểu, file nghe, ảnh minh họa
        let enriched = qList.map(enrichQuestion);

        // Yêu cầu bảo mật Proctor nhẹ: Tuyệt đối KHÔNG gửi đáp án đúng, transcript và lời giải xuống browser trong lúc thi Full Test
        if (isFullTest) {
          enriched = enriched.map((q) => ({
            ...q,
            correct_option: '', // Che giấu đáp án đúng
            explanation: undefined, // Không gửi lời giải
            transcript: undefined, // Không gửi transcript bài nghe
          }));
        }

        setQuestions(enriched);
      } catch (err: any) {
        setError(err.message || 'Lỗi không xác định khi tải câu hỏi.');
      } finally {
        setLoading(false);
      }
    };

    loadPracticeData();
  }, [testId, selectedPartsArray, isFullTest]);

  // 4. Timer đếm ngược
  useEffect(() => {
    if (timeLeft === null) return;
    if (timeLeft <= 0) {
      alert('Đã hết thời gian làm bài!');
      handleSubmitExam();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleSelectOption = (qNumber: number, optionLetter: string) => {
    setUserAnswers((prev) => ({
      ...prev,
      [qNumber]: optionLetter,
    }));
  };

  // Di chuyển đến câu hỏi bất kỳ và highlight
  const handleJumpToQuestion = (qNumber: number, partNumber: number) => {
    if (activePart !== partNumber) {
      setActivePart(partNumber);
    }
    setHighlightedQNum(qNumber);

    setTimeout(() => {
      const el = document.getElementById(`question-${qNumber}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);

    setTimeout(() => {
      setHighlightedQNum(null);
    }, 2200);
  };

  // Helper chuẩn hóa các lựa chọn A, B, C, D
  const getQuestionOptions = (q: EnrichedQuestionItem) => {
    let rawOpts = q.options || (q as any)?.choices;
    if (typeof rawOpts === 'string') {
      try {
        rawOpts = JSON.parse(rawOpts);
      } catch {}
    }

    // Part 2 TOEIC chỉ có 3 đáp án: A, B, C (ẩn đáp án D)
    const isPart2 = Number(q.part_number) === 2;
    const targetLetters = isPart2 ? ['A', 'B', 'C'] : ['A', 'B', 'C', 'D'];

    return targetLetters.map((letter, idx) => {
      let rawText = '';
      if (rawOpts && typeof rawOpts === 'object' && !Array.isArray(rawOpts)) {
        rawText = rawOpts[letter] || rawOpts[letter.toLowerCase()] || '';
      } else if (Array.isArray(rawOpts)) {
        rawText = rawOpts[idx] || '';
      }

      if (typeof rawText !== 'string') {
        rawText = (rawText as any)?.content || (rawText as any)?.text || (rawText ? String(rawText) : '');
      }

      // Loại bỏ tiền tố "A. ", "B. ", "A) "
      const cleanText = rawText.replace(/^[A-D][.:)\s-]\s*/i, '').trim();
      const content = cleanText || (rawText && !/^[A-D][.:)\s-]*$/i.test(rawText.trim()) ? rawText.trim() : '');

      return {
        letter,
        content,
      };
    });
  };

  // Gom nhóm các câu hỏi của Part hiện tại theo ngữ cảnh (chuẩn Study4 2 cột)
  const currentPartGroups = useMemo(() => {
    return groupQuestionsByContext(questions, activePart);
  }, [questions, activePart]);

  // Nộp bài và lưu vào Supabase + localStorage
  const handleSubmitExam = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const targetTestId = resolvedTestId || testId;
      const examMode = rawMode || (selectedPartsArray.length === 7 ? 'full_test' : 'practice');

      // Nếu là Full Test và correct_option đã bị che giấu trước đó, fetch bảng đáp án đúng để chấm điểm
      let answerKeyMap: Record<number, string> = {};
      if (isFullTest && supabase) {
        try {
          const { data: keyRows } = await supabase
            .from('questions')
            .select('question_number, correct_option')
            .eq('test_id', targetTestId);

          if (keyRows && keyRows.length > 0) {
            keyRows.forEach((r: any) => {
              answerKeyMap[Number(r.question_number)] = String(r.correct_option || 'A').trim().toUpperCase();
            });
          }
        } catch (keyErr) {
          console.warn('Lỗi lấy bảng đáp án đúng:', keyErr);
        }
      }

      let correctCount = 0;
      let wrongCount = 0;
      let skippedCount = 0;
      let listeningCorrect = 0;
      let readingCorrect = 0;

      questions.forEach((q) => {
        const userAns = (userAnswers[q.question_number] || '').trim().toUpperCase();
        const correctAns = (answerKeyMap[q.question_number] || q.correct_option || 'A').trim().toUpperCase();
        if (!userAns) {
          skippedCount++;
        } else if (userAns === correctAns) {
          correctCount++;
          if (q.part_number >= 1 && q.part_number <= 4) {
            listeningCorrect++;
          } else if (q.part_number >= 5 && q.part_number <= 7) {
            readingCorrect++;
          }
        } else {
          wrongCount++;
        }
      });

      const totalSpentSecs = initialSeconds ? Math.max(0, initialSeconds - (timeLeft || 0)) : 120;
      const hours = Math.floor(totalSpentSecs / 3600);
      const spentMin = Math.floor((totalSpentSecs % 3600) / 60);
      const spentSec = totalSpentSecs % 60;
      const timeSpentFormatted = `${hours}:${spentMin.toString().padStart(2, '0')}:${spentSec.toString().padStart(2, '0')}`;

      const targetSwitchCount = isFullTest ? tabSwitchCount : 0;

      const answersWithMeta = {
        ...userAnswers,
        _meta: {
          mode: examMode,
          duration_seconds: totalSpentSecs,
          selected_parts: selectedPartsArray,
          total_questions: questions.length,
          tab_switch_count: targetSwitchCount,
        },
      };

      if (user?.id) {
        let attemptId = `res-${Date.now()}`;
        let savedViaApi = false;

        try {
          const submitRes = await fetch('/api/exams/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
              testId: targetTestId,
              routeExamId: testId,
              testTitle,
              userAnswers: answersWithMeta,
              selectedParts: selectedPartsArray,
              totalQuestions: questions.length,
              correctCount,
              wrongCount,
              skippedCount,
              timeTakenSeconds: totalSpentSecs,
              mode: examMode,
              tabSwitchCount: targetSwitchCount,
              listeningCorrect,
              readingCorrect,
            }),
          });
          const submitJson = await submitRes.json();
          if (submitRes.ok && submitJson?.success && submitJson?.data?.attemptId) {
            attemptId = submitJson.data.attemptId;
            savedViaApi = true;
          }
        } catch (apiErr) {
          console.warn('API /api/exams/submit fallback:', apiErr);
        }

        if (!savedViaApi && supabase) {
          try {
            const { data: attemptRow, error: attemptErr } = await supabase
              .from('test_attempts')
              .insert({
                user_id: user.id,
                test_id: targetTestId,
                user_answers: answersWithMeta,
                selected_parts: selectedPartsArray,
                total_questions: questions.length,
                correct_count: correctCount,
                wrong_count: wrongCount,
                skipped_count: skippedCount,
                score: correctCount,
                time_taken_seconds: totalSpentSecs,
              })
              .select('id')
              .single();

            if (attemptRow?.id) {
              attemptId = attemptRow.id;
            } else if (attemptErr) {
              console.error('Lỗi khi insert test_attempts lên Supabase:', attemptErr);
            }
          } catch (dbErr) {
            console.error('DB Insert error:', dbErr);
          }
        }

        const attemptPayload = {
          id: attemptId,
          user_id: user.id,
          test_id: targetTestId,
          mode: examMode,
          user_answers: answersWithMeta,
          selected_parts: selectedPartsArray,
          total_questions: questions.length,
          correct_count: correctCount,
          wrong_count: wrongCount,
          skipped_count: skippedCount,
          score: correctCount,
          time_taken_seconds: totalSpentSecs,
          tab_switch_count: targetSwitchCount,
          created_at: new Date().toISOString(),
        };

        localStorage.setItem(`toeic_attempt_${user.id}_${testId}`, JSON.stringify(attemptPayload));
        localStorage.setItem(`toeic_attempt_${user.id}_${attemptId}`, JSON.stringify(attemptPayload));
        if (targetTestId !== testId) {
          localStorage.setItem(`toeic_attempt_${user.id}_${targetTestId}`, JSON.stringify(attemptPayload));
        }

        const histKey = `exam_history_${user.id}_${testId}`;
        const existingHist = JSON.parse(localStorage.getItem(histKey) || '[]');
        const newEntry = {
          id: attemptId,
          date: new Date().toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          }),
          mode: examMode,
          parts: selectedPartsArray,
          score: `${correctCount}/${questions.length}`,
          timeSpent: timeSpentFormatted,
          correctCount,
          totalQuestions: questions.length,
          timeTakenSeconds: totalSpentSecs,
          tabSwitchCount: targetSwitchCount,
        };
        localStorage.setItem(histKey, JSON.stringify([newEntry, ...existingHist]));

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('storage'));
        }

        const partsParam = `&parts=${selectedPartsArray.join(',')}`;
        const modeParam = `&mode=${examMode}`;
        const switchesParam = isFullTest ? `&tab_switches=${targetSwitchCount}` : '';
        router.push(`/exam/${testId}/result?attempt_id=${attemptId}${partsParam}${modeParam}${switchesParam}`);
      } else {
        const guestAttemptId = `guest-${Date.now()}`;
        const guestAttempt = {
          id: guestAttemptId,
          test_id: targetTestId,
          mode: examMode,
          user_answers: answersWithMeta,
          selected_parts: selectedPartsArray,
          total_questions: questions.length,
          correct_count: correctCount,
          wrong_count: wrongCount,
          skipped_count: skippedCount,
          score: correctCount,
          time_taken_seconds: totalSpentSecs,
          tab_switch_count: targetSwitchCount,
          created_at: new Date().toISOString(),
        };

        localStorage.setItem(`toeic_attempt_guest_${testId}`, JSON.stringify(guestAttempt));
        localStorage.setItem(`toeic_attempt_guest_${guestAttemptId}`, JSON.stringify(guestAttempt));
        const partsParam = `&parts=${selectedPartsArray.join(',')}`;
        const modeParam = `&mode=${examMode}`;
        const switchesParam = isFullTest ? `&tab_switches=${targetSwitchCount}` : '';
        router.push(`/exam/${testId}/result?attempt_id=${guestAttemptId}&guest=true${partsParam}${modeParam}${switchesParam}`);
      }
    } catch (e) {
      console.warn('Lỗi khi nộp bài:', e);
      setIsSubmitting(false);
      router.push(`/exam/${testId}/result`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f9fa] dark:bg-[#121212]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#2b4c7e] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-600 dark:text-slate-300 font-semibold text-sm">
            Đang tải dữ liệu bài thi Part {selectedPartsArray.join(', ')}...
          </p>
        </div>
      </div>
    );
  }

  if (error || questions.length === 0) {
    return (
      <PageShell className="pb-16 bg-background min-h-screen">
        <PageContainer className="py-16 max-w-xl text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto" />
          <h2 className="text-xl font-bold text-foreground">Không thể vào phòng thi</h2>
          <p className="text-sm text-muted-foreground">{error}</p>
          <div className="pt-2">
            <Link
              href={`/exam/${testId}`}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#2b4c7e] text-white rounded-lg text-sm font-semibold hover:bg-[#1e3a63] transition"
            >
              <ChevronLeft className="w-4 h-4" /> Quay lại chọn Part
            </Link>
          </div>
        </PageContainer>
      </PageShell>
    );
  }

  const answeredCount = Object.keys(userAnswers).length;

  // Tính Part kế tiếp
  const currentPartIdx = selectedPartsArray.indexOf(activePart);
  const nextPartNumber =
    currentPartIdx !== -1 && currentPartIdx < selectedPartsArray.length - 1
      ? selectedPartsArray[currentPartIdx + 1]
      : null;

  const isReadingPart = activePart === 6 || activePart === 7;

  return (
    <PageShell
      className={`pb-16 bg-[#f8f9fa] dark:bg-[#121212] min-h-screen ${isFullTest ? 'select-none' : ''}`}
    >
      {/* Light Proctor Tab Switch Alert Modal */}
      {showTabWarningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#1E261D] border border-amber-300 dark:border-amber-700/60 rounded-2xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-white">
                  Cảnh báo phòng thi
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Phát hiện rời khỏi màn hình làm bài
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-xl text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
              Bạn vừa rời khỏi màn hình làm bài <strong className="font-bold underline">(Lần {tabSwitchCount})</strong>. Hành vi này đã được ghi nhận vào chỉ số trung thực của bài thi!
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Vui lòng tập trung hoàn thành bài thi và không chuyển đổi ứng dụng hoặc tab trình duyệt.
            </p>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowTabWarningModal(false);
                  if (!document.fullscreenElement && typeof document !== 'undefined') {
                    document.documentElement.requestFullscreen().catch(() => {});
                  }
                }}
                className="w-full sm:w-auto px-5 py-2.5 bg-[#2b4c7e] hover:bg-[#1e3a63] text-white font-bold rounded-xl text-xs sm:text-sm shadow-xs transition cursor-pointer"
              >
                Đã hiểu và Tiếp tục làm bài
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-white dark:bg-[#1E261D] border-b border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href={`/exam/${testId}`}
              onClick={(e) => {
                if (answeredCount > 0 && !confirm('Bạn đang làm bài thi. Bạn có chắc muốn thoát ra ngoài?')) {
                  e.preventDefault();
                }
              }}
              className="p-1.5 hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg text-slate-500 transition"
              title="Thoát phòng thi"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-slate-800 dark:text-white line-clamp-1">
                  {testTitle}
                </h1>
                {isFullTest ? (
                  <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded text-[11px] font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-indigo-600" /> Giám sát nhẹ
                  </span>
                ) : (
                  <span className="px-2 py-0.5 bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 rounded text-[11px] font-semibold">
                    Luyện tập tự do
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Phạm vi: Part {selectedPartsArray.join(', ')} • {questions.length} câu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Fullscreen Toggle Button (CHỈ hiện khi isFullTest) */}
            {isFullTest && (
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-white/5 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-50 dark:hover:bg-white/10 transition cursor-pointer"
                title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
              >
                {isFullscreen ? <Minimize className="w-3.5 h-3.5 text-blue-600" /> : <Maximize className="w-3.5 h-3.5 text-blue-600" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
              </button>
            )}

            {/* Timer */}
            {timeLeft !== null && (
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono font-bold text-xs sm:text-sm ${
                  timeLeft <= 300
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 animate-pulse'
                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-700 dark:text-amber-300'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" />
                <span>{formatTimer(timeLeft)}</span>
              </div>
            )}

            {/* Top Submit Button */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                if (confirm(`Bạn đã trả lời ${answeredCount}/${questions.length} câu. Bạn có chắc chắn muốn nộp bài?`)) {
                  handleSubmitExam();
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2b4c7e] hover:bg-[#1e3a63] text-white rounded-lg text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" /> {isSubmitting ? 'Đang nộp...' : 'Nộp bài'}
            </button>
          </div>
        </div>

        {/* Study4 Part Navigation Tabs */}
        <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-white/[0.02]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto scrollbar-none py-1">
            {selectedPartsArray.map((pNum) => {
              const partQuestions = questions.filter((q) => q.part_number === pNum);
              const partAnswered = partQuestions.filter((q) => Boolean(userAnswers[q.question_number])).length;
              const isActive = activePart === pNum;
              const isCompleted = partQuestions.length > 0 && partAnswered === partQuestions.length;

              return (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => {
                    setActivePart(pNum);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  <span>Part {pNum}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded-full font-medium ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : isCompleted
                        ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-500'
                    }`}
                  >
                    {partAnswered}/{partQuestions.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
        {/* Fullscreen reminder banner (CHỈ hiện khi isFullTest và người dùng thoát fullscreen) */}
        {isFullTest && !isFullscreen && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl p-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Phòng thi yêu cầu chế độ toàn màn hình để đảm bảo tính nghiêm túc của bài thi.</span>
            </div>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs shrink-0 cursor-pointer transition"
            >
              Bật toàn màn hình
            </button>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* CỘT CHÍNH: Chiếm toàn bộ diện tích còn lại */}
          <main className="flex-1 min-w-0 space-y-6">
            {/* Header info of active Part */}
            <div className="bg-white dark:bg-[#1E261D] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Phần thi hiện tại
                </span>
                <h2 className="text-lg font-bold text-slate-800 dark:text-white">
                  Part {activePart}: {getPartTitle(activePart)}
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {currentPartGroups.reduce((acc, g) => acc + g.questions.length, 0)} câu hỏi
              </span>
            </div>

            {/* Render Groups of Current Part */}
            {currentPartGroups.map((group, gIdx) => {
              const isMultiGroup = [3, 4, 6, 7].includes(activePart);
              const minQ = Math.min(...group.questionNumbers);
              const maxQ = Math.max(...group.questionNumbers);
              const rangeLabel = group.questionNumbers.length > 1 ? `Câu ${minQ} - ${maxQ}` : `Câu ${minQ}`;

              // 1. Dạng câu hỏi đơn (Part 1, 2, 5)
              if (!isMultiGroup) {
                const singleQ = group.questions[0];
                if (!singleQ) return null;
                const opts = getQuestionOptions(singleQ);
                const isHighlighted = highlightedQNum === singleQ.question_number;

                return (
                  <div
                    key={group.groupId}
                    id={`question-${singleQ.question_number}`}
                    className={`bg-white dark:bg-[#1E261D] border rounded-2xl p-6 shadow-xs space-y-5 transition-all duration-300 ${
                      isHighlighted
                        ? 'border-blue-500 ring-4 ring-blue-500/20'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 rounded-md font-bold text-xs">
                          Part {singleQ.part_number}
                        </span>
                        <span className="text-sm font-bold text-slate-800 dark:text-white">
                          Câu {singleQ.question_number}
                        </span>
                      </div>
                      {userAnswers[singleQ.question_number] ? (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Đã trả lời ({userAnswers[singleQ.question_number]})
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Chưa làm</span>
                      )}
                    </div>

                    {/* Part 1: Hình ảnh */}
                    {singleQ.image_url && (
                      <div className="flex justify-center py-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={singleQ.image_url}
                          alt={`Ảnh minh họa câu ${singleQ.question_number}`}
                          className="max-h-80 object-contain rounded-xl border border-slate-200 dark:border-white/10 shadow-xs"
                        />
                      </div>
                    )}

                    {/* Part 1, 2: Audio Player */}
                    {singleQ.audio_url && (
                      <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
                          <Volume2 className="w-4 h-4 shrink-0" /> File nghe Audio
                        </div>
                        <audio controls className="w-full h-9" src={singleQ.audio_url}>
                          Trình duyệt không hỗ trợ thẻ audio.
                        </audio>
                      </div>
                    )}

                    {/* Question Text (Part 5 điền vào câu) */}
                    {singleQ.question_text && (
                      <div className="text-sm sm:text-base text-slate-800 dark:text-slate-100 font-medium leading-relaxed">
                        {singleQ.question_text}
                      </div>
                    )}

                    {/* Options */}
                    <div className="space-y-2.5 pt-1">
                      {opts.map((opt) => {
                        const isSelected = userAnswers[singleQ.question_number] === opt.letter;
                        return (
                          <div
                            key={opt.letter}
                            onClick={() => handleSelectOption(singleQ.question_number, opt.letter)}
                            className={`flex items-start gap-3 py-2.5 px-3.5 rounded-xl border transition cursor-pointer ${
                              isSelected
                                ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 ring-1 ring-blue-500'
                                : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 bg-white dark:bg-white/5'
                            }`}
                          >
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 transition ${
                                isSelected
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {opt.letter}
                            </span>
                            <span className="text-sm text-slate-800 dark:text-slate-200 leading-snug pt-0.5">
                              {opt.content}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              // 2. Dạng nhóm câu hỏi có ngữ cảnh (Part 3, 4, 6, 7)
              const leftColSpan = isReadingPart ? 'lg:col-span-7' : 'lg:col-span-5';
              const rightColSpan = isReadingPart ? 'lg:col-span-5' : 'lg:col-span-7';

              return (
                <div
                  key={group.groupId}
                  className="bg-white dark:bg-[#1E261D] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4"
                >
                  {/* Group Header Badge */}
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/10 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-md font-bold text-xs">
                        Part {activePart}
                      </span>
                      <span className="text-sm font-bold text-slate-800 dark:text-white">
                        {rangeLabel}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      Cụm {gIdx + 1} ({group.questions.length} câu)
                    </span>
                  </div>

                  {/* 2-Column Split Layout */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* CỘT TRÁI: Đoạn văn đọc hiểu hoặc Audio */}
                    <div
                      className={`${leftColSpan} lg:sticky lg:top-20 self-start space-y-4 max-h-[calc(100vh-7rem)] overflow-y-auto pr-1`}
                    >
                      {/* Audio Player cho Part 3 & 4 */}
                      {group.audioUrl && (
                        <div className="p-3.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 space-y-2">
                          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
                            <Volume2 className="w-4 h-4 shrink-0" /> File nghe Audio đoạn hội thoại
                          </div>
                          <audio controls className="w-full h-9" src={group.audioUrl} preload="auto">
                            Trình duyệt không hỗ trợ thẻ audio.
                          </audio>
                        </div>
                      )}

                      {/* Hình ảnh/biểu đồ nếu có */}
                      {group.images && group.images.length > 0 && (
                        <div className="space-y-2">
                          {group.images.map((imgSrc, imgIdx) => (
                            <div key={imgIdx} className="flex justify-center">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={imgSrc}
                                alt={`Tài liệu đính kèm ${imgIdx + 1}`}
                                className="max-h-72 object-contain rounded-xl border border-slate-200 dark:border-white/10"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Khối đoạn văn đọc hiểu (Part 6 & 7) */}
                      {(group.passageHtml || group.passageText) && (
                        <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/10 rounded-xl space-y-3">
                          <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-white/10">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                              Đoạn văn đọc hiểu ({rangeLabel})
                            </span>
                          </div>

                          {/* Render Passage Content with text-[15px] leading-7 */}
                          {group.passageHtml && !group.passageHtml.includes('plyr') ? (
                            <div
                              className="text-[15px] leading-7 text-slate-800 dark:text-slate-200 font-sans space-y-3 [&_p]:mb-3 [&_b]:font-bold [&_strong]:font-bold"
                              dangerouslySetInnerHTML={{ __html: group.passageHtml }}
                            />
                          ) : (
                            <div className="text-[15px] leading-7 text-slate-800 dark:text-slate-200 whitespace-pre-line font-sans">
                              {group.passageText}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* CỘT PHẢI: Danh sách các câu hỏi trong cụm */}
                    <div className={`${rightColSpan} space-y-4`}>
                      {group.questions.map((q) => {
                        const opts = getQuestionOptions(q);
                        const isHighlighted = highlightedQNum === q.question_number;
                        const isAnswered = Boolean(userAnswers[q.question_number]);

                        return (
                          <div
                            key={q.question_number}
                            id={`question-${q.question_number}`}
                            className={`p-4 rounded-xl border transition-all duration-300 space-y-3 ${
                              isHighlighted
                                ? 'border-blue-500 ring-4 ring-blue-500/20 bg-blue-50/20 dark:bg-blue-950/20'
                                : 'border-slate-200/80 dark:border-white/10 bg-white dark:bg-white/[0.02]'
                            }`}
                          >
                            {/* Question Title & State */}
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-sm text-slate-800 dark:text-white">
                                Câu {q.question_number}
                              </span>
                              {isAnswered ? (
                                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Đã chọn ({userAnswers[q.question_number]})
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">Chưa làm</span>
                              )}
                            </div>

                            {/* Question Text */}
                            {q.question_text && (
                              <p className="text-sm text-slate-800 dark:text-slate-100 font-medium leading-relaxed">
                                {q.question_text}
                              </p>
                            )}

                            {/* Options */}
                            <div className="space-y-2 pt-0.5">
                              {opts.map((opt) => {
                                const isSelected = userAnswers[q.question_number] === opt.letter;
                                return (
                                  <div
                                    key={opt.letter}
                                    onClick={() => handleSelectOption(q.question_number, opt.letter)}
                                    className={`flex items-start gap-2.5 py-2 px-3 rounded-lg border transition cursor-pointer ${
                                      isSelected
                                        ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 ring-1 ring-blue-500'
                                        : 'border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 hover:bg-slate-50/50 dark:hover:bg-white/5 bg-white dark:bg-transparent'
                                    }`}
                                  >
                                    <span
                                      className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 transition ${
                                        isSelected
                                          ? 'bg-blue-600 text-white'
                                          : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                                      }`}
                                    >
                                      {opt.letter}
                                    </span>
                                    <span className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-snug pt-0.5">
                                      {opt.content}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Bottom Part Navigation Footer */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
              {currentPartIdx > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    const prevPart = selectedPartsArray[currentPartIdx - 1];
                    setActivePart(prevPart);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs sm:text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Quay lại Part {selectedPartsArray[currentPartIdx - 1]}
                </button>
              ) : <div />}

              {nextPartNumber ? (
                <button
                  type="button"
                  onClick={() => {
                    setActivePart(nextPartNumber);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
                >
                  Tiếp theo: Sang Part {nextPartNumber} <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    if (confirm(`Bạn đã trả lời ${answeredCount}/${questions.length} câu. Bạn có chắc chắn muốn nộp bài?`)) {
                      handleSubmitExam();
                    }
                  }}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#2b4c7e] hover:bg-[#1e3a63] text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Hoàn thành & Nộp bài
                </button>
              )}
            </div>
          </main>

          {/* CỘT PHẢI: Bảng điều hướng câu hỏi */}
          <aside className="w-full lg:w-60 shrink-0 sticky top-20 self-start max-h-[calc(100vh-6rem)] flex flex-col">
            <div className="bg-white dark:bg-[#1E261D] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-4 flex flex-col max-h-[calc(100vh-6rem)]">
              {/* Header Navigator */}
              <div className="shrink-0 space-y-2 border-b border-slate-100 dark:border-white/10 pb-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 dark:text-white text-sm">Danh sách câu hỏi</h3>
                  <span className="text-xs text-blue-600 dark:text-blue-400 font-bold">
                    {answeredCount}/{questions.length}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-100 dark:bg-white/10 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${questions.length > 0 ? (answeredCount / questions.length) * 100 : 0}%` }}
                  />
                </div>
              </div>

              {/* Questions List grouped by Part (Scrollable) */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {selectedPartsArray.map((pNum) => {
                  const partQs = questions.filter((q) => q.part_number === pNum);
                  if (partQs.length === 0) return null;

                  return (
                    <div key={pNum} className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span>Part {pNum}</span>
                        <span className="text-[11px] text-slate-400 font-normal">
                          {partQs.filter((q) => Boolean(userAnswers[q.question_number])).length}/{partQs.length}
                        </span>
                      </div>

                      {/* Number Grid: 5 columns */}
                      <div className="grid grid-cols-5 gap-1.5">
                        {partQs.map((q) => {
                          const isAnswered = Boolean(userAnswers[q.question_number]);
                          const isHighlighted = highlightedQNum === q.question_number;

                          return (
                            <button
                              key={q.question_number}
                              type="button"
                              onClick={() => handleJumpToQuestion(q.question_number, pNum)}
                              className={`h-8 rounded-lg font-bold text-xs transition cursor-pointer flex items-center justify-center ${
                                isHighlighted
                                  ? 'ring-2 ring-amber-500 scale-105'
                                  : ''
                              } ${
                                isAnswered
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200/60 dark:border-white/5'
                              }`}
                            >
                              {q.question_number}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sidebar Footer & Submit */}
              <div className="shrink-0 pt-3 border-t border-slate-100 dark:border-white/10 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-blue-600 inline-block" />
                    <span>Đã chọn</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-xs bg-slate-100 dark:bg-white/5 border border-slate-300 dark:border-slate-700 inline-block" />
                    <span>Chưa làm</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    if (confirm(`Bạn đã trả lời ${answeredCount}/${questions.length} câu. Bạn có chắc chắn muốn nộp bài?`)) {
                      handleSubmitExam();
                    }
                  }}
                  className="w-full py-2.5 bg-[#2b4c7e] hover:bg-[#1e3a63] text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> {isSubmitting ? 'Đang nộp bài...' : 'Nộp bài thi'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </PageShell>
  );
}

function getPartTitle(part: number): string {
  switch (part) {
    case 1:
      return 'Mô tả tranh (Photographs)';
    case 2:
      return 'Hỏi - Đáp (Question - Response)';
    case 3:
      return 'Đoạn hội thoại (Conversations)';
    case 4:
      return 'Bài nói ngắn (Short Talks)';
    case 5:
      return 'Hoàn thành câu (Incomplete Sentences)';
    case 6:
      return 'Hoàn thành đoạn văn (Text Completion)';
    case 7:
      return 'Đọc hiểu đoạn văn (Reading Comprehension)';
    default:
      return '';
  }
}
