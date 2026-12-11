/* Notifications on the phone (PWA phase 4). Loaded by the app's service worker
   (workbox importScripts). The server writes the text in the user's language. */

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (event) {
    data = { body: event.data ? event.data.text() : "" };
  }
  const lang = data.lang || "ar";
  event.waitUntil(
    self.registration.showNotification(data.title || "MyBudget", {
      body: data.body || "",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      lang: lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      data: { link: data.link || "/user/notifications" },
    })
  );
});

// a tap opens the page of the notification, in the open app when there is one
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || "/user/notifications";
  const target = new URL(link, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const win of windows) {
        if (win.url.startsWith(self.location.origin) && "focus" in win) {
          if ("navigate" in win) win.navigate(target);
          return win.focus();
        }
      }
      return self.clients.openWindow(target);
    })
  );
});
