import api from "./axios";

export const getUser = async () => {
  try {
    const response = await api.get("/user/user-info");
    return response;
  } catch (error) {
    console.error("Error fetching user:", error);
    throw error;
  }
};

export const updateUser = async (userData) => {
  try {
    const response = await api.patch("/user/update-user", userData);
    return response;
  } catch (error) {
    console.error("Error updating user:", error);
    throw error;
  }
};


// deletes the signed-in user and all their data; errors go to the form
export const deleteMyAccount = (password) => api.post("/user/delete-account", { password });