import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { canonicalUrl, isPublicPath } from "../../utils/seo/seo";

// Tells search engines which pages they may show: only the public ones (home, login,
// register). Every other page gets <meta name="robots" content="noindex">.
// Also writes the page title and description in the user's language, and the page's one
// address (canonical), so /home and / count as one page.
const PageMeta = () => {
  const { pathname } = useLocation();
  const { t, i18n } = useTranslation();

  useEffect(() => {
    document.title = t("seo.title");
    setMeta("description", t("seo.description"));
    const isPublic = isPublicPath(pathname);
    setMeta("robots", isPublic ? "index, follow" : "noindex, nofollow");
    setCanonical(isPublic ? canonicalUrl(pathname) : null);
  }, [pathname, t, i18n.language]);

  return null;
};

// one <meta name="..."> in <head>, made the first time
const setMeta = (name, content) => {
  let tag = document.head.querySelector(`meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute("name", name);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
};

// <link rel="canonical">; null removes it
const setCanonical = (href) => {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
};

export default PageMeta;