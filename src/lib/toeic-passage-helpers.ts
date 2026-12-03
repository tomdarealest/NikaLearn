import passagesData from '@/data/toeic-passages-map.json';

export interface EnrichedQuestionItem {
  id: string;
  test_id: string;
  question_number: number;
  part_number: number;
  question_text: string;
  image_url: string | null;
  audio_url: string | null;
  options: any;
  correct_option: string;
  difficulty?: string;
  explanation?: string;
  transcript?: string;
  passage?: string | null;
  passage_html?: string | null;
  group_id?: string | null;
  group_images?: string[];
  group_audio?: string | null;
}

export interface QuestionGroup {
  groupId: string;
  partNumber: number;
  questionNumbers: number[];
  passageText: string;
  passageHtml: string;
  images: string[];
  audioUrl: string | null;
  questions: EnrichedQuestionItem[];
}

const typedPassagesData = passagesData as {
  groups: Array<{
    groupId: string;
    partNumber: number;
    groupIndex: number;
    questionNumbers: number[];
    passageText: string;
    passageHtml: string;
    images: string[];
    audioUrl: string | null;
  }>;
  questionMap: Record<string, {
    groupId: string;
    partNumber: number;
    passageText: string;
    passageHtml: string;
    images: string[];
    audioUrl: string | null;
  }>;
};

/**
 * Enriches a raw question from Supabase with group passage, audio, and image
 */
export function enrichQuestion(rawQ: any): EnrichedQuestionItem {
  const qNum = Number(rawQ.question_number);
  const partNum = Number(rawQ.part_number);
  const meta = typedPassagesData.questionMap[String(qNum)];

  const opts = rawQ.options || {};
  const isOptsObj = typeof opts === 'object' && opts !== null && !Array.isArray(opts);

  // 1. Passage text
  let passage = isOptsObj ? (opts.passage || opts.passage_text || null) : null;
  if (!passage && meta?.passageText) {
    passage = meta.passageText;
  }

  // 2. Passage HTML
  let passageHtml = isOptsObj ? (opts.passage_html || null) : null;
  if (!passageHtml && meta?.passageHtml) {
    passageHtml = meta.passageHtml;
  }

  // 3. Group ID
  let groupId = isOptsObj ? (opts.group_id || null) : null;
  if (!groupId && meta?.groupId) {
    groupId = meta.groupId;
  } else if (!groupId) {
    // Fallback group ID calculation by standard TOEIC ranges
    if (partNum === 3) {
      const gIdx = Math.floor((qNum - 32) / 3);
      groupId = `part-3-group-${gIdx}`;
    } else if (partNum === 4) {
      const gIdx = Math.floor((qNum - 71) / 3);
      groupId = `part-4-group-${gIdx}`;
    } else if (partNum === 6) {
      const gIdx = Math.floor((qNum - 131) / 4);
      groupId = `part-6-group-${gIdx}`;
    } else if (partNum === 7) {
      groupId = `part-7-q-${qNum}`;
    } else {
      groupId = `single-${qNum}`;
    }
  }

  // 4. Group Images
  let groupImages: string[] = [];
  if (meta?.images && meta.images.length > 0) {
    groupImages = meta.images;
  } else if (rawQ.image_url) {
    groupImages = [rawQ.image_url];
  }

  // 5. Audio URL
  let audioUrl = rawQ.audio_url || meta?.audioUrl || null;

  // 6. Image URL
  let imageUrl = rawQ.image_url || (meta?.images && meta.images.length > 0 ? meta.images[0] : null);

  // 7. Question Text fallback
  let questionText = (rawQ.question_text || '').trim();
  if (!questionText && partNum === 6) {
    questionText = `Chọn đáp án thích hợp nhất để điền vào vị trí --(${qNum})--:`;
  } else if (!questionText && partNum === 1) {
    questionText = `Xem hình ảnh và chọn đáp án mô tả đúng nhất hành động trong hình.`;
  } else if (!questionText && partNum === 2) {
    questionText = `Nghe câu hỏi hoặc câu phát biểu và chọn câu trả lời phù hợp nhất.`;
  }

  return {
    ...rawQ,
    question_number: qNum,
    part_number: partNum,
    question_text: questionText,
    image_url: imageUrl,
    audio_url: audioUrl,
    passage: passage || null,
    passage_html: passageHtml || null,
    group_id: groupId,
    group_images: groupImages,
    group_audio: audioUrl,
  };
}

/**
 * Groups enriched questions by their group_id for a given part
 */
export function groupQuestionsByContext(questions: EnrichedQuestionItem[], partNumber: number): QuestionGroup[] {
  const partQs = questions.filter((q) => q.part_number === partNumber);
  if (partQs.length === 0) return [];

  // Parts 1, 2, 5 are single questions, each question is its own group
  if ([1, 2, 5].includes(partNumber)) {
    return partQs.map((q) => ({
      groupId: q.group_id || `single-${q.question_number}`,
      partNumber,
      questionNumbers: [q.question_number],
      passageText: q.passage || '',
      passageHtml: q.passage_html || '',
      images: q.image_url ? [q.image_url] : (q.group_images || []),
      audioUrl: q.audio_url || null,
      questions: [q],
    }));
  }

  // Parts 3, 4, 6, 7 are multi-question groups
  const groupMap = new Map<string, QuestionGroup>();

  partQs.forEach((q) => {
    const gId = q.group_id || `group-${q.question_number}`;
    if (!groupMap.has(gId)) {
      groupMap.set(gId, {
        groupId: gId,
        partNumber,
        questionNumbers: [],
        passageText: q.passage || '',
        passageHtml: q.passage_html || '',
        images: q.group_images || (q.image_url ? [q.image_url] : []),
        audioUrl: q.audio_url || null,
        questions: [],
      });
    }

    const group = groupMap.get(gId)!;
    group.questionNumbers.push(q.question_number);
    group.questions.push(q);
    if (!group.passageText && q.passage) group.passageText = q.passage;
    if (!group.passageHtml && q.passage_html) group.passageHtml = q.passage_html;
    if ((!group.images || group.images.length === 0) && q.group_images && q.group_images.length > 0) {
      group.images = q.group_images;
    }
    if (!group.audioUrl && q.audio_url) group.audioUrl = q.audio_url;
  });

  return Array.from(groupMap.values());
}
