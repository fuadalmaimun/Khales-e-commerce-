"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "./api";
import { fallbackSettings } from "./data";
import type { Settings } from "./types";

// Live shop settings from admin dashboard (fallback to built-in values).
export function useSettings(): Settings {
  const [settings, setSettings] = useState<Settings>(fallbackSettings);
  useEffect(() => {
    apiFetch<{ settings: Settings }>("/settings")
      .then((d) => { if (d.settings) setSettings({ ...fallbackSettings, ...d.settings }); })
      .catch(() => { /* keep fallback */ });
  }, []);
  return settings;
}
