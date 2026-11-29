export type ThemePref = "light" | "dark" | "system";

/** localStorage key for an explicit light/dark choice; absent = follow the OS. */
export const THEME_STORAGE_KEY = "theme";

/**
 * Inline <head> script: applies the theme before first paint and exposes
 * window.__applyTheme so the toggle can re-run the same logic.
 * Admin pages always stay light (their charts use hard-coded light palettes).
 */
export const THEME_SCRIPT = `(function(){try{var m=window.matchMedia("(prefers-color-scheme: dark)");function a(){var t=null;try{t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}var d=t==="dark"||(t!=="light"&&m.matches);document.documentElement.classList.toggle("dark",d&&!location.pathname.startsWith("/admin"))}window.__applyTheme=a;a();m.addEventListener("change",a)}catch(e){}})();`;
