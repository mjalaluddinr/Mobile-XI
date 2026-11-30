export const firstRelation = <T>(value: T | T[] | null | undefined): T | null => {
  // Supabase relationships may be inferred as arrays by an untyped client.
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
};
