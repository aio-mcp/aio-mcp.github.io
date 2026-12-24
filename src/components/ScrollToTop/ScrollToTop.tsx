import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Resets scroll position on route changes and scrolls to in-page anchors
 * (used by documentation headings) after navigation renders.
 */
export function ScrollToTop() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const targetId = decodeURIComponent(location.hash.slice(1));
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({ block: "start" });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  return null;
}
