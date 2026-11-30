export const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  if (typeof error === "object" && error !== null) {
    const details = "details" in error && typeof error.details === "string" ? error.details : "";
    const message = "message" in error && typeof error.message === "string" ? error.message : "";
    const code = "code" in error && typeof error.code === "string" ? error.code : "";
    const reason = [message, details].filter(Boolean).join(" — ");
    if (reason) return code ? `${reason} (kode ${code})` : reason;
  }

  return fallback;
};

export const getSupabaseErrorCode = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
    ? error.code
    : "";
