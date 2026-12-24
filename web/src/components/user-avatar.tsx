"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getEmojiAvatarGradient, isImageAvatar } from "@/lib/auth";
import { cn, getInitials } from "@/lib/utils";

export function UserAvatar({
  name,
  avatar,
  className,
  fallbackClassName,
  emojiClassName,
}: {
  readonly name: string;
  readonly avatar?: string;
  readonly className?: string;
  readonly fallbackClassName?: string;
  readonly emojiClassName?: string;
}) {
  const isImage = isImageAvatar(avatar);
  const hasEmoji = Boolean(avatar && !isImage);

  if (hasEmoji && avatar) {
    return (
      <div
        role="img"
        aria-label={name}
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/25 bg-gradient-to-br text-base leading-none select-none",
          getEmojiAvatarGradient(avatar),
          className,
          emojiClassName,
        )}
      >
        <span>{avatar}</span>
      </div>
    );
  }

  return (
    <Avatar className={cn("size-8 shrink-0 rounded-lg", className)}>
      <AvatarImage src={isImage ? avatar : undefined} alt={name} className="object-cover" />
      <AvatarFallback className={cn("rounded-lg", fallbackClassName)}>{getInitials(name)}</AvatarFallback>
    </Avatar>
  );
}
