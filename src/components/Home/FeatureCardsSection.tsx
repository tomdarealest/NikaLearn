"use client";

import Link from "next/link";
import {
  Bot,
  Sparkles,
  BookOpen,
  Headphones,
  GraduationCap,
  ArrowRight,
} from "lucide-react";
import PageContainer from "@/components/PageContainer";
import FloatingSkyClouds from "./FloatingSkyClouds";

function PixelDinoMascot({ variant = 0 }: { variant?: number }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className="w-16 h-16 select-none drop-shadow-[2px_2px_0px_rgba(18,18,18,0.25)] transition-transform duration-200 group-hover:scale-105"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Mũ tốt nghiệp (Graduation cap) */}
      <rect x="9" y="3" width="14" height="2" fill="#1E293B" />
      <rect x="7" y="4" width="18" height="2" fill="#0F172A" />
      <rect x="11" y="6" width="10" height="3" fill="#1E293B" />
      {/* Tua mũ vàng */}
      <rect x="22" y="5" width="2" height="5" fill="#FACC15" />
      <rect x="22" y="10" width="2" height="2" fill="#EAB308" />

      {/* Đầu khủng long */}
      <rect x="10" y="9" width="13" height="2" fill="#121212" />
      <rect x="9" y="11" width="15" height="6" fill="#52B788" />
      <rect x="8" y="11" width="1" height="6" fill="#121212" />
      <rect x="24" y="11" width="1" height="5" fill="#121212" />
      <rect x="15" y="16" width="9" height="1" fill="#121212" />

      {/* Mắt & má hồng */}
      <rect x="18" y="12" width="2" height="2" fill="#121212" />
      <rect x="18" y="12" width="1" height="1" fill="#FFFFFF" />
      <rect x="15" y="14" width="2" height="1" fill="#FCA5A5" />

      {/* Biểu cảm nhỏ theo từng thẻ */}
      {variant === 0 && <rect x="20" y="15" width="3" height="1" fill="#FFFFFF" />}
      {variant === 1 && <rect x="21" y="15" width="2" height="1" fill="#121212" />}
      {variant === 2 && <rect x="19" y="15" width="3" height="1" fill="#FEF08A" />}

      {/* Gai lưng */}
      <rect x="6" y="13" width="2" height="2" fill="#2D6A4F" />
      <rect x="5" y="17" width="2" height="2" fill="#2D6A4F" />
      <rect x="5" y="21" width="2" height="2" fill="#2D6A4F" />

      {/* Thân & bụng */}
      <rect x="8" y="17" width="10" height="8" fill="#40916C" />
      <rect x="12" y="18" width="5" height="6" fill="#B7E4C7" />
      <rect x="7" y="17" width="1" height="8" fill="#121212" />
      <rect x="18" y="17" width="1" height="7" fill="#121212" />

      {/* Tay nhỏ */}
      <rect x="18" y="19" width="3" height="2" fill="#52B788" />
      <rect x="20" y="20" width="1" height="1" fill="#121212" />

      {/* Đuôi */}
      <rect x="5" y="23" width="3" height="3" fill="#40916C" />
      <rect x="4" y="24" width="1" height="2" fill="#121212" />

      {/* Chân */}
      <rect x="9" y="25" width="3" height="4" fill="#2D6A4F" />
      <rect x="14" y="25" width="3" height="4" fill="#2D6A4F" />
      <rect x="9" y="29" width="4" height="1" fill="#121212" />
      <rect x="14" y="29" width="4" height="1" fill="#121212" />
    </svg>
  );
}

interface FeatureCardItem {
  id: string;
  href: string;
  bgClass: string;
  tagNumber: string;
  tagLabel: string;
  title: string;
  description: string;
  ctaLabel: string;
  variant: number;
  renderWatermark: () => React.ReactNode;
}

const FEATURE_CARDS: FeatureCardItem[] = [
  {
    id: "ai-tutor",
    href: "/ai-tutor",
    bgClass: "bg-[#7C5CFC]",
    tagNumber: "24/7",
    tagLabel: "HỖ TRỢ THÔNG MINH",
    title: "GIA SƯ AI",
    description:
      "Giải đáp chi tiết từng câu hỏi TOEIC, phân tích lỗi sai ngữ pháp và cá nhân hóa lộ trình theo năng lực thực tế của bạn.",
    ctaLabel: "Hỏi Gia sư AI",
    variant: 0,
    renderWatermark: () => (
      <div className="relative flex items-center justify-center">
        <Bot className="w-36 h-36 text-white/25 -rotate-6 stroke-[1.75]" />
        <Sparkles className="w-14 h-14 text-white/30 absolute -top-2 -right-3 rotate-12 stroke-[2]" />
      </div>
    ),
  },
  {
    id: "review",
    href: "/review",
    bgClass: "bg-[#38B778]",
    tagNumber: "1000+",
    tagLabel: "TỪ VỰNG & NGỮ PHÁP",
    title: "ÔN TẬP",
    description:
      "Mở rộng vốn từ vựng TOEIC theo chủ đề, củng cố cấu trúc ngữ pháp trọng tâm và ghi nhớ lâu qua hệ thống Flashcard.",
    ctaLabel: "Bắt đầu ôn tập",
    variant: 1,
    renderWatermark: () => (
      <div className="relative flex items-center justify-center">
        <BookOpen className="w-36 h-36 text-white/25 -rotate-6 stroke-[1.75]" />
        <Sparkles className="w-10 h-10 text-white/30 absolute -top-1 -right-2 stroke-[2]" />
      </div>
    ),
  },
  {
    id: "exam",
    href: "/exam",
    bgClass: "bg-[#4C7CF3]",
    tagNumber: "PART 1–7",
    tagLabel: "ĐỀ THI CHUẨN ETS",
    title: "THI THỬ",
    description:
      "Luyện đề từng Part hoặc Full Test 200 câu với đồng hồ bấm giờ thực chiến, chấm điểm tự động theo thang chuẩn ETS.",
    ctaLabel: "Vào phòng thi",
    variant: 2,
    renderWatermark: () => (
      <div className="relative flex items-center justify-center">
        <Headphones className="w-36 h-36 text-white/25 -rotate-6 stroke-[1.75]" />
        <GraduationCap className="w-12 h-12 text-white/30 absolute -top-3 -right-2 rotate-12 stroke-[2]" />
      </div>
    ),
  },
];

export default function FeatureCardsSection() {
  return (
    <section
      id="features-section"
      className="relative py-20 bg-gradient-to-b from-[#64BAF8] via-[#B8E2FD] via-45% to-[#FFFDF9] dark:from-[#13283E] dark:via-[#172B26] dark:to-[#141C13] transition-colors duration-500 overflow-hidden"
    >
      <FloatingSkyClouds />

      <PageContainer size="lg" className="relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {FEATURE_CARDS.map((card) => (
            <Link
              key={card.id}
              href={card.href}
              prefetch={true}
              className={`group relative flex flex-col justify-between min-h-[400px] sm:min-h-[420px] ${card.bgClass} border-2 border-[#121212] shadow-[6px_6px_0px_#121212] hover:-translate-y-1 hover:shadow-[8px_8px_0px_#121212] active:translate-y-0 active:shadow-[4px_4px_0px_#121212] transition-all duration-200 overflow-hidden`}
            >
              {/* Các dải màu ngang tạo chiều sâu phong cách game pixel */}
              <div
                className="pointer-events-none absolute inset-x-0 top-[26%] h-[22%] bg-white/[0.07]"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-x-0 top-[48%] h-[24%] bg-black/[0.06]"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-x-0 top-[72%] h-[28%] bg-black/[0.12]"
                aria-hidden="true"
              />

              {/* Hình minh họa chìm phía dưới nền */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-14 flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
                aria-hidden="true"
              >
                {card.renderWatermark()}
              </div>

              {/* Nội dung chính phía trên */}
              <div className="relative z-10 p-6 flex-1 flex flex-col">
                {/* Nhãn phụ góc trên */}
                <div className="self-start mb-3">
                  <span className="text-[11px] font-black uppercase tracking-wider text-white/95 drop-shadow-[1px_1px_0px_rgba(18,18,18,0.65)]">
                    {card.tagLabel}
                  </span>
                </div>

                {/* Tiêu đề lớn */}
                <h2 className="text-3xl sm:text-[34px] font-black uppercase tracking-tight text-white leading-none mb-3 [text-shadow:2.5px_2.5px_0px_#121212]">
                  {card.title}
                </h2>

                {/* Mô tả */}
                <p className="text-sm font-semibold text-white/95 leading-relaxed drop-shadow-[0_1px_1px_rgba(18,18,18,0.35)]">
                  {card.description}
                </p>

                {/* CTA nhỏ góc dưới bên trái */}
                <div className="mt-auto pt-6 pb-8">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#121212] text-xs font-black uppercase tracking-wide border-2 border-[#121212] shadow-[2px_2px_0px_#121212] group-hover:bg-[#FFD23F] transition-colors">
                    <span>{card.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>

              {/* Dải nền pixel trắng dưới đáy + linh vật góc dưới bên phải */}
              <div
                className="pointer-events-none relative z-10 h-5 w-full bg-white border-t-2 border-white/90"
                aria-hidden="true"
              >
                {/* Răng cưa pixel trắng nhô lên */}
                <div className="absolute -top-1.5 left-4 w-4 h-1.5 bg-white" />
                <div className="absolute -top-1 left-12 w-6 h-1 bg-white" />
                <div className="absolute -top-1.5 left-28 w-5 h-1.5 bg-white" />
                <div className="absolute -top-1 right-24 w-6 h-1 bg-white" />
              </div>

              <div
                className="pointer-events-none absolute bottom-2 right-4 z-20"
                aria-hidden="true"
              >
                <PixelDinoMascot variant={card.variant} />
              </div>
            </Link>
          ))}
        </div>
      </PageContainer>
    </section>
  );
}
