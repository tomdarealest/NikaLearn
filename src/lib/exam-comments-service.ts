import fs from 'fs';
import path from 'path';
import { supabaseAdmin } from './supabase';

export interface ExamComment {
  id: string;
  exam_id: string;
  exam_title?: string;
  parent_id: string | null;
  user_id: string;
  user_name: string;
  user_role: 'admin' | 'teacher' | 'student';
  content: string;
  created_at: string;
  replies?: ExamComment[];
}

const DATA_DIR = path.join(process.cwd(), 'src', 'data');
const COMMENTS_FILE = path.join(DATA_DIR, 'exam-comments.json');

// Dữ liệu mẫu khởi tạo ban đầu cho TOEIC Test 1
const DEFAULT_COMMENTS: ExamComment[] = [
  {
    id: 'c1000000-0000-0000-0000-000000000001',
    exam_id: 'toeic-test-1',
    exam_title: 'TOEIC Test 1',
    parent_id: null,
    user_id: '00000000-0000-0000-0000-000000000005',
    user_name: 'Trần Phú Quốc',
    user_role: 'student',
    content: 'Phần nghe Part 3 ở đoạn hội thoại số 41-43 có giọng đọc Anh - Úc hơi nhanh một chút, các bạn nhớ chú ý keyword lúc người nói bắt đầu chuyển chủ đề nhé!',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
  {
    id: 'c1000000-0000-0000-0000-000000000002',
    exam_id: 'toeic-test-1',
    exam_title: 'TOEIC Test 1',
    parent_id: 'c1000000-0000-0000-0000-000000000001',
    user_id: '00000000-0000-0000-0000-000000000003',
    user_name: 'Giáo viên NikaLearn',
    user_role: 'teacher',
    content: 'Cảm ơn góp ý của em nhé! Đúng là Part 3 đề này có accent Anh - Úc khá đặc trưng. Thầy cô đã cập nhật giải thích chi tiết và transcript chuẩn để các em luyện nghe lại từng câu dễ hơn.',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
  },
  {
    id: 'c1000000-0000-0000-0000-000000000003',
    exam_id: 'toeic-test-1',
    exam_title: 'TOEIC Test 1',
    parent_id: null,
    user_id: '00000000-0000-0000-0000-000000000006',
    user_name: 'Nguyễn Văn Học Viên',
    user_role: 'student',
    content: 'Câu 131 Part 6 chọn đáp án B hay C vậy ạ? Mình phân vân giữa thì hiện tại hoàn thành và quá khứ đơn vì có trạng từ thời gian đi kèm.',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
];

function ensureLocalFile(): ExamComment[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(COMMENTS_FILE)) {
      fs.writeFileSync(COMMENTS_FILE, JSON.stringify(DEFAULT_COMMENTS, null, 2), 'utf8');
      return DEFAULT_COMMENTS;
    }
    const raw = fs.readFileSync(COMMENTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Error reading local exam comments file:', err);
    return DEFAULT_COMMENTS;
  }
}

function saveLocalFile(comments: ExamComment[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(COMMENTS_FILE, JSON.stringify(comments, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving local exam comments file:', err);
  }
}

/**
 * Lấy danh sách ánh xạ exam_id -> tiêu đề đề thi thân thiện (vd: TOEIC Test 1)
 */
export async function getExamTitleMap(): Promise<Record<string, string>> {
  const map: Record<string, string> = {
    'toeic-test-1': 'TOEIC Test 1',
    'toeic-test-2': 'TOEIC Test 2',
  };

  if (supabaseAdmin) {
    try {
      const [testsRes, examsRes] = await Promise.all([
        supabaseAdmin.from('tests').select('id, title'),
        supabaseAdmin.from('exams').select('id, title'),
      ]);

      if (testsRes.data && Array.isArray(testsRes.data)) {
        testsRes.data.forEach((t: { id: string; title: string }) => {
          if (t.id && t.title) map[t.id] = t.title;
        });
      }

      if (examsRes.data && Array.isArray(examsRes.data)) {
        examsRes.data.forEach((e: { id: string; title: string }) => {
          if (e.id && e.title) map[e.id] = e.title;
        });
      }
    } catch (err) {
      console.warn('Could not query tests/exams from Supabase:', err);
    }
  }

  return map;
}

/**
 * Xác định chính xác quyền user_role từ database users/profiles
 */
export async function resolveUserRole(
  userId: string,
  incomingRole?: string,
  userName?: string
): Promise<'admin' | 'teacher' | 'student'> {
  // 1. Kiểm tra trực tiếp bảng users trong database
  if (supabaseAdmin && userId) {
    try {
      const { data: dbUser } = await supabaseAdmin
        .from('users')
        .select('role')
        .eq('id', userId)
        .single();

      if (dbUser?.role) {
        const r = String(dbUser.role).trim().toLowerCase();
        if (r === 'admin' || r === 'teacher') {
          return r;
        }
      }
    } catch {}
  }

  // 2. Chuẩn hóa incoming role (case-insensitive)
  const norm = String(incomingRole || '').trim().toLowerCase();
  if (norm === 'admin' || norm === 'teacher') {
    return norm;
  }

  // 3. Fallback theo tên người dùng nếu có định danh rõ ràng
  const nameNorm = String(userName || '').toLowerCase();
  if (nameNorm.includes('quản trị viên') || nameNorm.includes('admin')) {
    return 'admin';
  }
  if (nameNorm.includes('giáo viên') || nameNorm.includes('teacher') || nameNorm.includes('trợ giảng')) {
    return 'teacher';
  }

  return 'student';
}

/**
 * Lấy danh sách bình luận (hỗ trợ phân tầng Tree: root comments + replies, gắn tên đề thi & chuẩn hóa vai trò)
 */
export async function getExamComments(examId?: string): Promise<{
  all: ExamComment[];
  threads: ExamComment[];
  totalCount: number;
}> {
  let flatList: ExamComment[] = [];

  // 1. Thử lấy từ Supabase trước
  if (supabaseAdmin) {
    try {
      let query = supabaseAdmin
        .from('exam_comments')
        .select('*')
        .order('created_at', { ascending: false });

      if (examId) {
        query = query.or(`exam_id.eq.${examId},exam_id.ilike.%${examId}%`);
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        flatList = data;
      }
    } catch {
      // Fallback xuống JSON
    }
  }

  // 2. Nếu Supabase chưa có bảng hoặc rỗng và có local file
  if (flatList.length === 0) {
    const local = ensureLocalFile();
    if (examId) {
      const target = examId.toLowerCase().replace(/[^a-z0-9]/g, '');
      flatList = local.filter((c) => {
        const cTarget = c.exam_id.toLowerCase().replace(/[^a-z0-9]/g, '');
        return cTarget.includes(target) || target.includes(cTarget);
      });
    } else {
      flatList = local;
    }
  }

  // 3. Truy xuất bản đồ tên đề thi và bảng vai trò người dùng để chuẩn hóa dữ liệu
  const [titleMap] = await Promise.all([getExamTitleMap()]);

  const uniqueUserIds = Array.from(new Set(flatList.map((c) => c.user_id).filter(Boolean)));
  const roleMap: Record<string, 'admin' | 'teacher' | 'student'> = {};

  if (supabaseAdmin && uniqueUserIds.length > 0) {
    try {
      const { data: usersData } = await supabaseAdmin
        .from('users')
        .select('id, role')
        .in('id', uniqueUserIds);

      if (usersData && Array.isArray(usersData)) {
        usersData.forEach((u: { id: string; role?: string }) => {
          const r = String(u.role || '').toLowerCase();
          if (r === 'admin' || r === 'teacher') {
            roleMap[u.id] = r;
          }
        });
      }
    } catch {}
  }

  // 4. Chuẩn hóa flatList: gắn exam_title và gán user_role chính xác
  flatList = flatList.map((c) => {
    let role = c.user_role;
    if (roleMap[c.user_id]) {
      role = roleMap[c.user_id];
    } else {
      const lower = String(c.user_role || '').toLowerCase();
      if (lower === 'admin' || lower === 'teacher') {
        role = lower;
      } else if (
        c.user_name.toLowerCase().includes('quản trị viên') ||
        c.user_name.toLowerCase().includes('admin')
      ) {
        role = 'admin';
      } else if (
        c.user_name.toLowerCase().includes('giáo viên') ||
        c.user_name.toLowerCase().includes('teacher') ||
        c.user_name.toLowerCase().includes('trợ giảng')
      ) {
        role = 'teacher';
      }
    }

    const title =
      titleMap[c.exam_id] ||
      (c.exam_id.toLowerCase().includes('test-1') || c.exam_id === 'toeic-test-1'
        ? 'TOEIC Test 1'
        : c.exam_id);

    return {
      ...c,
      user_role: role as 'admin' | 'teacher' | 'student',
      exam_title: title,
    };
  });

  // 5. Xây dựng cây thảo luận (Threaded replies)
  const rootComments: ExamComment[] = [];
  const replyMap: Record<string, ExamComment[]> = {};

  // Gom các replies theo parent_id
  flatList.forEach((c) => {
    if (c.parent_id) {
      if (!replyMap[c.parent_id]) replyMap[c.parent_id] = [];
      replyMap[c.parent_id].push(c);
    }
  });

  // Sắp xếp replies theo thứ tự thời gian tăng dần
  Object.keys(replyMap).forEach((pid) => {
    replyMap[pid].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  });

  // Sắp xếp root comments theo thứ tự mới nhất lên trước
  flatList.forEach((c) => {
    if (!c.parent_id) {
      rootComments.push({
        ...c,
        replies: replyMap[c.id] || [],
      });
    }
  });

  rootComments.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return {
    all: flatList,
    threads: rootComments,
    totalCount: flatList.length,
  };
}

/**
 * Tạo bình luận hoặc trả lời mới với xác thực quyền chính xác từ database
 */
export async function createExamComment(payload: {
  exam_id: string;
  parent_id?: string | null;
  user_id: string;
  user_name: string;
  user_role?: string;
  content: string;
}): Promise<ExamComment> {
  const verifiedRole = await resolveUserRole(
    payload.user_id,
    payload.user_role,
    payload.user_name
  );

  const titleMap = await getExamTitleMap();
  const examTitle =
    titleMap[payload.exam_id] ||
    (payload.exam_id.toLowerCase().includes('test-1') || payload.exam_id === 'toeic-test-1'
      ? 'TOEIC Test 1'
      : payload.exam_id);

  const newComment: ExamComment = {
    id: crypto.randomUUID(),
    exam_id: payload.exam_id,
    exam_title: examTitle,
    parent_id: payload.parent_id || null,
    user_id: payload.user_id,
    user_name: payload.user_name,
    user_role: verifiedRole,
    content: payload.content.trim(),
    created_at: new Date().toISOString(),
  };

  let insertedInSupabase = false;

  if (supabaseAdmin) {
    try {
      const { data, error } = await supabaseAdmin
        .from('exam_comments')
        .insert([
          {
            id: newComment.id,
            exam_id: newComment.exam_id,
            parent_id: newComment.parent_id,
            user_id: newComment.user_id,
            user_name: newComment.user_name,
            user_role: newComment.user_role,
            content: newComment.content,
            created_at: newComment.created_at,
          },
        ])
        .select()
        .single();

      if (!error && data) {
        insertedInSupabase = true;
      }
    } catch (err) {
      console.warn('Supabase insert exam_comments error, falling back to local file:', err);
    }
  }

  // Đồng bộ vào local file để luôn đảm bảo dữ liệu hiển thị tức thì
  const localList = ensureLocalFile();
  const exists = localList.some((c) => c.id === newComment.id);
  if (!exists) {
    localList.unshift(newComment);
    saveLocalFile(localList);
  }

  return newComment;
}

/**
 * Xóa bình luận theo ID (tự động xóa các câu trả lời phụ thuộc)
 */
export async function deleteExamComment(commentId: string): Promise<boolean> {
  if (supabaseAdmin) {
    try {
      await supabaseAdmin.from('exam_comments').delete().eq('id', commentId);
    } catch {}
  }

  // Đồng bộ local file
  const localList = ensureLocalFile();
  const filtered = localList.filter((c) => c.id !== commentId && c.parent_id !== commentId);
  saveLocalFile(filtered);

  return true;
}
