import Image from "next/image";

interface AvatarWithProBadgeProps {
  avatarUrl?: string | null;
  fullName?: string | null;
  isPro: boolean;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  className?: string;
}

const sizeMap = {
  xs: {
    container: "w-8 h-8",
    text: "text-xs",
    badge: "w-3 h-3 -top-0.5 -right-0.5",
    padding: "p-[2px]"
  },
  sm: {
    container: "w-10 h-10",
    text: "text-sm",
    badge: "w-3.5 h-3.5 -top-0.5 -right-0.5",
    padding: "p-[2px]"
  },
  md: {
    container: "w-12 h-12",
    text: "text-base",
    badge: "w-4 h-4 -top-1 -right-1",
    padding: "p-[2.5px]"
  },
  lg: {
    container: "w-16 h-16",
    text: "text-lg",
    badge: "w-5 h-5 -top-1 -right-1",
    padding: "p-[3px]"
  },
  xl: {
    container: "w-20 h-20",
    text: "text-xl",
    badge: "w-6 h-6 -top-1.5 -right-1.5",
    padding: "p-[3px]"
  },
  "2xl": {
    container: "w-32 h-32",
    text: "text-3xl",
    badge: "w-8 h-8 -top-2 -right-2",
    padding: "p-[4px]"
  }
};

export default function AvatarWithProBadge({
  avatarUrl,
  fullName,
  isPro,
  size = "md",
  className = ""
}: AvatarWithProBadgeProps) {
  const sizes = sizeMap[size];
  const initials = (fullName || "U")
    .split(" ")
    .map(n => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className={`relative inline-block ${className}`}>
      {/* Border Container */}
      <div
        className={`${sizes.container} rounded-full ${sizes.padding} bg-slate-200 dark:bg-white/10`}
      >
        {/* Avatar */}
        <div className="w-full h-full rounded-full overflow-hidden bg-white">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={fullName || "User"}
              width={128}
              height={128}
              unoptimized
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-orange-400 to-yellow-400 flex items-center justify-center">
              <span className={`${sizes.text} font-bold text-white`}>
                {initials}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Clean Avatar Container without PRO Badge */}
    </div>
  );
}

