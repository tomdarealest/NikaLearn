import fs from 'fs';
import path from 'path';
import { supabaseAdmin } from './supabase';
import { getExamTitleMap } from './exam-comments-service';

export interface StudentAttemptItem {
  id: string;
  user_id: string;
  student_name: string;
  student_email?: string;
  student_avatar?: string | null;
  test_id: string;
  test_title: string;
  mode: string;
  selected_parts: number[];
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  score: number;
  time_taken_seconds: number;
  tab_switch_count: number;
  created_at: string;
  is_shared_with_teacher: boolean;
  teacher_feedback?: string | null;
  teacher_id?: string | null;
  teacher_name?: string | null;
  feedback_at?: string | null;
}

const DATA_DIR = path.join(process.cwd(), 'src', 'data');
const ATTEMPTS_FILE = path.join(DATA_DIR, 'student-attempts.json');

// Dữ liệu mẫu ban đầu để Giáo viên kiểm thử chức năng nhận xét
const DEFAULT_ATTEMPTS: StudentAttemptItem[] = [
  {
    id: 'att-10000000-0000-0000-0000-000000000001',
    user_id: '00000000-0000-0000-0000-000000000005',
    student_name: 'Trần Phú Quốc',
    student_email: 'phuquoc.student@nikalearn.edu.vn',
    student_avatar: null,
    test_id: '9c9d5c03-4a2a-48cd-9c51-debe6d76522a',
    test_title: 'TOEIC Test 1',
    mode: 'full_test',
    selected_parts: [1, 2, 3, 4, 5, 6, 7],
    total_questions: 200,
    correct_count: 148,
    wrong_count: 48,
    skipped_count: 4,
    score: 148,
    time_taken_seconds: 7080, // 1 giờ 58 phút
    tab_switch_count: 0,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(), // 6 tiếng trước
    is_shared_with_teacher: true,
    teacher_feedback: 'Bài thi rất nghiêm túc, không rời tab lần nào. Em cần rà soát lại thì quá khứ hoàn thành và liên từ trong Part 5 & 6.',
    teacher_id: '00000000-0000-0000-0000-000000000003',
    teacher_name: 'Giáo viên NikaLearn',
    feedback_at: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    id: 'att-10000000-0000-0000-0000-000000000002',
    user_id: '5aabad4d-572f-47b6-b303-ff6d229a5e70',
    student_name: 'Nguyễn Văn Học Viên',
    student_email: 'hocvien.test@nikalearn.edu.vn',
    student_avatar: null,
    test_id: '9c9d5c03-4a2a-48cd-9c51-debe6d76522a',
    test_title: 'TOEIC Test 1',
    mode: 'full_test',
    selected_parts: [1, 2, 3, 4, 5, 6, 7],
    total_questions: 200,
    correct_count: 122,
    wrong_count: 70,
    skipped_count: 8,
    score: 122,
    time_taken_seconds: 6840,
    tab_switch_count: 1,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
    is_shared_with_teacher: true,
    teacher_feedback: null,
    teacher_id: null,
    teacher_name: null,
    feedback_at: null,
  },
  {
    id: 'att-10000000-0000-0000-0000-000000000003',
    user_id: '4f1b1af1-cf41-4f38-8d60-13b6b3251b93',
    student_name: 'Cao Đình Minh Trí',
    student_email: 'minhtricaodinh29@gmail.com',
    student_avatar: null,
    test_id: 'c2df7a7d-e20e-4d41-bace-7da631f50160',
    test_title: 'TOEIC Listening & Reading Test 2',
    mode: 'practice',
    selected_parts: [5, 6, 7],
    total_questions: 100,
    correct_count: 82,
    wrong_count: 18,
    skipped_count: 0,
    score: 82,
    time_taken_seconds: 4120,
    tab_switch_count: 0,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    is_shared_with_teacher: true,
    teacher_feedback: 'Kỹ năng đọc lướt (skimming) của em rất vững. Chú ý các câu hỏi bẫy về đại từ chỉ định trong đoạn văn kép Part 7 nhé.',
    teacher_id: '00000000-0000-0000-0000-000000000003',
    teacher_name: 'Giáo viên NikaLearn',
    feedback_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

function ensureLocalFile(): StudentAttemptItem[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(ATTEMPTS_FILE)) {
      fs.writeFileSync(ATTEMPTS_FILE, JSON.stringify(DEFAULT_ATTEMPTS, null, 2), 'utf8');
      return DEFAULT_ATTEMPTS;
    }
    const raw = fs.readFileSync(ATTEMPTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Error reading local student attempts file:', err);
    return DEFAULT_ATTEMPTS;
  }
}

function saveLocalFile(items: StudentAttemptItem[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(ATTEMPTS_FILE, JSON.stringify(items, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving local student attempts file:', err);
  }
}

/**
 * Lấy danh sách bài làm sinh viên chia sẻ với Giáo viên (chỉ lấy is_shared_with_teacher = true)
 */
export async function getSharedStudentAttempts(filters?: {
  test_id?: string;
  has_feedback?: boolean;
  search?: string;
}): Promise<StudentAttemptItem[]> {
  let list: StudentAttemptItem[] = [];

  // 1. Thử lấy từ Supabase test_attempts
  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from('test_attempts')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        const titleMap = await getExamTitleMap();

        // Lấy thông tin sinh viên từ bảng users
        const userIds = Array.from(new Set(data.map((d) => d.user_id).filter(Boolean)));
        const userMap = new Map<string, { full_name: string; email: string; avatar_url: string | null }>();

        if (userIds.length > 0) {
          const { data: usersData } = await supabaseAdmin
            .from('users')
            .select('id, full_name, username, email, avatar_url')
            .in('id', userIds);

          if (usersData) {
            usersData.forEach((u) => {
              userMap.set(u.id, {
                full_name: u.full_name || u.username || 'Học viên',
                email: u.email || '',
                avatar_url: u.avatar_url,
              });
            });
          }
        }

        list = data.map((d) => {
          const userInfo = userMap.get(d.user_id);
          const meta = d.user_answers?.meta || {};
          const isShared = d.is_shared_with_teacher ?? meta.is_shared_with_teacher ?? true;

          const title =
            titleMap[d.test_id] ||
            (d.test_id.toLowerCase().includes('test-1') || d.test_id === 'toeic-test-1'
              ? 'TOEIC Test 1'
              : d.test_id);

          return {
            id: d.id,
            user_id: d.user_id,
            student_name: userInfo?.full_name || 'Học viên NikaLearn',
            student_email: userInfo?.email || '',
            student_avatar: userInfo?.avatar_url || null,
            test_id: d.test_id,
            test_title: title,
            mode: d.user_answers?.mode || meta.mode || (d.total_questions === 200 ? 'full_test' : 'practice'),
            selected_parts: d.selected_parts || [1, 2, 3, 4, 5, 6, 7],
            total_questions: d.total_questions || 200,
            correct_count: d.correct_count ?? 0,
            wrong_count: d.wrong_count ?? 0,
            skipped_count: d.skipped_count ?? 0,
            score: d.score ?? d.correct_count ?? 0,
            time_taken_seconds: d.time_taken_seconds ?? 0,
            tab_switch_count: d.tab_switch_count ?? meta.tab_switch_count ?? 0,
            created_at: d.created_at,
            is_shared_with_teacher: Boolean(isShared),
            teacher_feedback: d.teacher_feedback || meta.teacher_feedback || null,
            teacher_id: d.teacher_id || meta.teacher_id || null,
            teacher_name: d.teacher_name || meta.teacher_name || null,
            feedback_at: d.feedback_at || meta.feedback_at || null,
          };
        });
      }
    } catch (err) {
      console.warn('Supabase fetch test_attempts error, fallback to local:', err);
    }
  }

  // 2. Fallback local file nếu Supabase chưa có dữ liệu bài làm
  if (list.length === 0) {
    list = ensureLocalFile();
  }

  // Lọc chỉ lấy bài làm sinh viên chia sẻ (is_shared_with_teacher !== false)
  let filtered = list.filter((item) => item.is_shared_with_teacher !== false);

  if (filters?.test_id && filters.test_id !== 'all') {
    filtered = filtered.filter((i) => i.test_id === filters.test_id);
  }

  if (filters?.has_feedback === true) {
    filtered = filtered.filter((i) => Boolean(i.teacher_feedback && i.teacher_feedback.trim()));
  } else if (filters?.has_feedback === false) {
    filtered = filtered.filter((i) => !i.teacher_feedback || !i.teacher_feedback.trim());
  }

  if (filters?.search && filters.search.trim()) {
    const q = filters.search.toLowerCase().trim();
    filtered = filtered.filter(
      (i) =>
        i.student_name.toLowerCase().includes(q) ||
        (i.student_email && i.student_email.toLowerCase().includes(q)) ||
        i.test_title.toLowerCase().includes(q)
    );
  }

  return filtered;
}

/**
 * Giáo viên để lại nhận xét / góp ý cho bài làm của sinh viên
 */
export async function saveTeacherFeedback(payload: {
  attempt_id: string;
  teacher_id: string;
  teacher_name: string;
  feedback: string;
}): Promise<boolean> {
  const feedbackTrimmed = payload.feedback.trim();
  const now = new Date().toISOString();

  // 1. Thử cập nhật Supabase
  if (supabaseAdmin) {
    try {
      await supabaseAdmin
        .from('test_attempts')
        .update({
          teacher_feedback: feedbackTrimmed,
          teacher_id: payload.teacher_id,
          teacher_name: payload.teacher_name,
          feedback_at: now,
        })
        .eq('id', payload.attempt_id);
    } catch (err) {
      console.warn('Supabase update feedback error:', err);
    }
  }

  // 2. Đồng bộ local file
  const localList = ensureLocalFile();
  const idx = localList.findIndex((item) => item.id === payload.attempt_id);
  if (idx !== -1) {
    localList[idx].teacher_feedback = feedbackTrimmed;
    localList[idx].teacher_id = payload.teacher_id;
    localList[idx].teacher_name = payload.teacher_name;
    localList[idx].feedback_at = now;
    saveLocalFile(localList);
  }

  return true;
}
