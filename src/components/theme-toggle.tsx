"use client";
import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
const subscribe = (callback: () => void) => {
  window.addEventListener("theme-change", callback);
  return () => window.removeEventListener("theme-change", callback);
};
export default function ThemeToggle() {
  const light = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme === "light", () => false);
  return <button className="theme-toggle" aria-label={light ? "Switch to dark theme" : "Switch to light theme"} onClick={() => {
    const theme = light ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("idea-machine-theme", theme); } catch {}
    window.dispatchEvent(new Event("theme-change"));
  }}><Sun className="theme-sun" size={20} aria-hidden="true" /><Moon className="theme-moon" size={20} aria-hidden="true" /></button>;
}
