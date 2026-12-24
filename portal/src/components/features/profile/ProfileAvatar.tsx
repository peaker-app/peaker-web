import Image from "next/image";
import { cn } from "@/lib/cn";
import { initialsOf } from "@/lib/profile/avatar";

const sizes = {
  xs: { pixels: 32, className: "size-8 text-xs" },
  sm: { pixels: 48, className: "size-12 text-base" },
  lg: { pixels: 96, className: "size-24 text-2xl" },
} as const;

export interface ProfileAvatarProps {
  displayName: string;
  avatarUrl: string | null;
  alt: string;
  size?: keyof typeof sizes;
}

export const ProfileAvatar = ({
  displayName,
  avatarUrl,
  alt,
  size = "lg",
}: ProfileAvatarProps) => {
  const { pixels, className } = sizes[size];

  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt={alt}
        width={pixels}
        height={pixels}
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-muted font-semibold",
        className,
      )}
    >
      {initialsOf(displayName)}
    </span>
  );
};
