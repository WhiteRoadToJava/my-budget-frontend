// Runs before the page is drawn: puts the saved look (light by default) on <html>,
// so the app never flashes in the other one. The same rules as src/configuration/theme.js.
(function () {
  var choice = null;
  try {
    choice = localStorage.getItem("theme");
  } catch {
    choice = null; // private mode
  }
  if (choice !== "light" && choice !== "dark" && choice !== "auto") choice = "light";
  var dark =
    choice === "dark" ||
    (choice === "auto" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  var bar = document.querySelector('meta[name="theme-color"]');
  if (bar) bar.setAttribute("content", dark ? "#0b1020" : "#f3f5f9");
})();
