export const authStorage = {
  getItem: async (key: string) =>
    typeof globalThis.sessionStorage === "undefined"
      ? null
      : globalThis.sessionStorage.getItem(key),
  setItem: async (key: string, value: string) => {
    if (typeof globalThis.sessionStorage !== "undefined") {
      globalThis.sessionStorage.setItem(key, value);
    }
  },
  removeItem: async (key: string) => {
    if (typeof globalThis.sessionStorage !== "undefined") {
      globalThis.sessionStorage.removeItem(key);
    }
  },
};
