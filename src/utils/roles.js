// roles.js: which page is "home" for each role, and where to go after login.
// Used by Login, ProtectedRoute, the layouts and the not-found page.

export function getRoleHome(role) {
  if (role === "CITIZEN") return "/applications";
  if (role === "ADMIN") return "/admin";
  if (role === "AGENT") return "/agent/deliveries";
  return "/";
}

// True when path is exactly start, or starts with start + "/".
function isUnder(path, start) {
  return path === start || path.startsWith(start + "/");
}

// After login we may go back to the page in "?from=". We only allow safe pages
// inside this site that the user's role is allowed to open. Otherwise: the role home.
export function getRedirectAfterLogin(from, role) {
  const home = getRoleHome(role);
  if (!from || !from.startsWith("/")) return home;
  // "//other-site.com" or backslashes could send the user to another site
  if (from.startsWith("//") || from.includes("\\")) return home;

  const path = from.split("?")[0].split("#")[0];
  const authPages = ["/login", "/register", "/forgot-password", "/reset-password"];
  for (const authPage of authPages) {
    if (isUnder(path, authPage)) return home;
  }

  if (isUnder(path, "/admin")) return role === "ADMIN" ? from : home;
  if (isUnder(path, "/agent")) return role === "AGENT" ? from : home;
  const citizenPages = ["/applications", "/apply", "/credentials"];
  for (const citizenPage of citizenPages) {
    if (isUnder(path, citizenPage)) return role === "CITIZEN" ? from : home;
  }

  const sharedPages = ["/services", "/verify", "/profile", "/change-password", "/notifications"];
  if (path === "/") return from;
  for (const sharedPage of sharedPages) {
    if (isUnder(path, sharedPage)) return from;
  }
  return home;
}

// Where a notification should take the user when clicked.
export function getNotificationLink(notification) {
  const entity = notification.entity;
  if (!entity) return "";
  if (entity.type === "APPLICATION") return "/applications/" + entity.id;
  if (entity.type === "DELIVERY") return "/agent/deliveries/" + entity.id;
  return "";
}
