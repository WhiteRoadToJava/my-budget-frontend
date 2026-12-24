import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.scss";
import App from "./App.jsx";
// listens for the browser's "install the app" offer before React starts
import "./utils/pwa/install.js";
import { startTheme } from "./configuration/theme.js";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { MAX_AGE, cacheOwner, persister, shouldKeep } from "./utils/pwa/offlineCache.js";
import { setOutboxQueryClient } from "./utils/pwa/outboxAdapter.js";
import { I18nextProvider } from "react-i18next";
// i18next is set up once, in configuration/i18n.js, with the saved language
// (Arabic on a first visit). Do not call init() again here: a second init
// would reset the language on every page load.
import i18next from "./configuration/i18n.js";
// must also read the first address before React starts
import "./utils/pwa/androidApp.js";

// the data stays in memory (and on the device) long enough to be shown offline
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { gcTime: MAX_AGE },
    // a save runs offline too: a new row goes into the outbox instead of waiting paused
    mutations: { networkMode: "always" },
  },
});
setOutboxQueryClient(queryClient);

// light, dark or auto; with auto it follows the device
startTheme();

// the last loaded data comes back from the device when the app opens (offline too);
// buster: the cache of another user is not restored
const persistOptions = {
  persister,
  maxAge: MAX_AGE,
  buster: cacheOwner(),
  dehydrateOptions: { shouldDehydrateQuery: shouldKeep },
};

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <I18nextProvider i18n={i18next}>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <App />
      </PersistQueryClientProvider>
    </I18nextProvider>
  </StrictMode>,
);
