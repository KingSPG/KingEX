"use client";

import { useEffect, useRef, useState } from "react";

import { Check, ImagePlus, Trash2, UserCircle2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UserAvatar } from "@/components/user-avatar";
import { useCurrentUser } from "@/hooks/use-current-user";
import { DEFAULT_EMOJI_AVATARS, isImageAvatar, saveUserProfileOverride } from "@/lib/auth";
import { cn } from "@/lib/utils";

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format."));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not process image."));
          return;
        }
        // Center-crop square so portraits frame cleanly in rounded avatars.
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileAvatarCard() {
  const user = useCurrentUser();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setName(user.name);
    setAvatar(user.avatar);
  }, [user.name, user.avatar]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file (PNG, JPG, or WebP).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image must be smaller than 8 MB.");
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setAvatar(dataUrl);
      saveUserProfileOverride(user.id, { avatar: dataUrl });
      toast.success("Profile photo updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload profile photo.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function handleSelectEmoji(emoji: string) {
    setAvatar(emoji);
    saveUserProfileOverride(user.id, { avatar: emoji });
    toast.success("Emoji avatar updated.");
  }

  function handleRemovePhoto() {
    const fallbackEmoji = DEFAULT_EMOJI_AVATARS[0].emoji;
    setAvatar(fallbackEmoji);
    saveUserProfileOverride(user.id, { avatar: fallbackEmoji });
    toast.success("Reverted to default emoji avatar.");
  }

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Display name cannot be empty.");
      return;
    }
    saveUserProfileOverride(user.id, { name: trimmed, avatar });
    toast.success("Profile saved.");
  }

  return (
    <Card className="mb-4 break-inside-avoid md:mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <UserCircle2 className="size-4 text-sky-400" />
          Profile &amp; Avatar
        </CardTitle>
        <CardDescription>
          Upload a custom profile photo or choose one of the default emoji avatars. Changes update instantly across your
          sidebar and header.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <UserAvatar
            name={name || user.name}
            avatar={avatar}
            className="size-20 rounded-2xl border border-sky-400/35 shadow-[0_0_24px_rgba(14,165,233,0.2)]"
            emojiClassName="text-4xl"
          />

          <div className="flex flex-1 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                className="sr-only"
              />
              <Button
                type="button"
                variant="outline"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <ImagePlus className="mr-1.5 size-4" />
                {uploading ? "Uploading…" : "Upload Photo"}
              </Button>
              {isImageAvatar(avatar) && (
                <Button type="button" variant="ghost" size="sm" onClick={handleRemovePhoto}>
                  <Trash2 className="mr-1.5 size-4" />
                  Remove Photo
                </Button>
              )}
            </div>
            <p className="text-muted-foreground text-xs">PNG, JPG, or WebP up to 8 MB (auto-cropped square).</p>
          </div>
        </div>

        <div className="space-y-2.5">
          <Label className="text-xs font-medium text-muted-foreground">Default Emoji Avatars</Label>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
            {DEFAULT_EMOJI_AVATARS.map((item) => {
              const selected = avatar === item.emoji;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={`Select ${item.label} avatar`}
                  onClick={() => handleSelectEmoji(item.emoji)}
                  className={cn(
                    "relative flex aspect-square items-center justify-center rounded-xl border bg-gradient-to-br text-xl transition-all hover:scale-105",
                    item.gradient,
                    selected
                      ? "border-sky-400 ring-2 ring-sky-400/60"
                      : "border-white/10 opacity-85 hover:border-sky-400/50 hover:opacity-100",
                  )}
                >
                  <span>{item.emoji}</span>
                  {selected && (
                    <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-sky-500 text-white">
                      <Check className="size-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="settings-display-name">Display name</Label>
            <Input
              id="settings-display-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
            />
          </div>
          <Button type="submit" className="sm:w-auto">
            Save Profile
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
