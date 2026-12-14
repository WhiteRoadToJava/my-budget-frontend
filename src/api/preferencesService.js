import api from "./axios";

// { language, baseCurrency, firstDayOfWeek, defaultAccountId, amountDisplay, projectsEnabled, theme },
// null when not chosen. theme: LIGHT, DARK or AUTO.
export const getPreferences = async () => {
  try {
    const response = await api.get("/user/preferences");
    return response.data;
  } catch (error) {
    console.error("Error fetching preferences:", error);
    throw error;
  }
};

// only the fields sent change; "" clears one
export const updatePreferences = async (changes) => {
  try {
    const response = await api.patch("/user/preferences", changes);
    return response.data;
  } catch (error) {
    console.error("Error updating preferences:", error);
    throw error;
  }
};