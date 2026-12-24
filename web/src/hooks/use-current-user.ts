"use client";

import { useEffect, useState } from "react";

import { auth, type CurrentUser, DEFAULT_EMOJI_AVATARS, PROFILE_UPDATED_EVENT } from "@/lib/auth";

const FALLBACK: CurrentUser = {
  id: "1",
  name: "KingEX",
  username: "kingex",
  email: "",
  avatar: DEFAULT_EMOJI_AVATARS[0].emoji,
  role: "operator",
};

export function useCurrentUser(): CurrentUser {
  const [user, setUser] = useState<CurrentUser>(FALLBACK);

  useEffect(() => {
    const sync = () => {
      const u = auth.getCurrentUser();
      if (u) setUser(u);
    };
    sync();
    window.addEventListener(PROFILE_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PROFILE_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return user;
}
