export type ThemePref = "light" | "dark" | "system";

/** localStorage key for an explicit light/dark choice; absent = follow the OS. */
export const THEME_STORAGE_KEY = "theme";

/** Page background per theme; used for <meta name="theme-color">. */
export const THEME_COLORS = { light: "#f6efe4", dark: "#15110d" } as const;

/**
 * Inline <head> script: applies the theme before first paint and exposes
 * window.__applyTheme so the toggle can re-run the same logic.
 *
 * - Syncs <meta name="theme-color"> (mobile browser chrome) to the *chosen*
 *   theme, which the media-query metas alone can't do; re-runs on
 *   DOMContentLoaded in case those metas are emitted after this script.
 * - When the theme actually flips, transitions are suppressed for one frame.
 *   Otherwise every element with a color transition animates at once (15k+
 *   on the home page), which took ~1s on desktop and 6–10s on phones.
 * - Admin pages always stay light (their charts use hard-coded light palettes).
 */
export const THEME_SCRIPT = `(function(){try{var m=window.matchMedia("(prefers-color-scheme: dark)"),r=document.documentElement;function a(){var t=null;try{t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}var d=(t==="dark"||(t!=="light"&&m.matches))&&!location.pathname.startsWith("/admin");if(r.classList.contains("dark")!==d){var s=document.createElement("style");s.textContent="*,*::before,*::after{transition:none!important}";document.head.appendChild(s);r.classList.toggle("dark",d);window.getComputedStyle(r).color;requestAnimationFrame(function(){requestAnimationFrame(function(){s.remove()})})}var c=d?${JSON.stringify(THEME_COLORS.dark)}:${JSON.stringify(THEME_COLORS.light)};var ms=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<ms.length;i++)ms[i].setAttribute("content",c)}window.__applyTheme=a;a();m.addEventListener("change",a);document.addEventListener("DOMContentLoaded",a)}catch(e){}})();`;
