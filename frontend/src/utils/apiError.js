export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  const data = error?.response?.data;
  if (typeof data?.message === "string" && data.message.trim()) return data.message;
  if (typeof data?.error === "string" && data.error.trim()) return data.error;
  if (error?.code === "ECONNABORTED") return "The request timed out. Check your connection.";
  if (!error?.response && typeof error?.message === "string" && error.message.includes("Network")) {
    return "Unable to reach DevHub. Check your connection.";
  }
  return fallback;
};

export const isNotFound = (error) => error?.response?.status === 404;
