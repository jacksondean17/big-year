export type ThemePref = "light" | "dark" | "system";

/** localStorage key for an explicit light/dark choice; absent = follow the OS. */
export const THEME_STORAGE_KEY = "theme";

/** Page background per theme; used for <meta name="theme-color">. */
export const THEME_COLORS = { light: "#f6efe4", dark: "#15110d" } as const;

/**
 * Inline <head> script: applies the theme before first paint and exposes
 * window.__applyTheme so the toggle can re-run the same logic. It also syncs
 * <meta name="theme-color"> (mobile browser chrome) to the *chosen* theme,
 * which the media-query metas alone can't do. Re-runs on DOMContentLoaded in
 * case those metas are emitted after this script. Admin pages always stay
 * light (their charts use hard-coded light palettes).
 */
export const THEME_SCRIPT = `(function(){try{var m=window.matchMedia("(prefers-color-scheme: dark)");function a(){var t=null;try{t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}var d=(t==="dark"||(t!=="light"&&m.matches))&&!location.pathname.startsWith("/admin");document.documentElement.classList.toggle("dark",d);var c=d?${JSON.stringify(THEME_COLORS.dark)}:${JSON.stringify(THEME_COLORS.light)};var ms=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<ms.length;i++)ms[i].setAttribute("content",c)}window.__applyTheme=a;a();m.addEventListener("change",a);document.addEventListener("DOMContentLoaded",a)}catch(e){}})();`;
