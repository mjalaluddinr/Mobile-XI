import { authStorage } from "@/lib/session-storage";
import { createClient } from "@supabase/supabase-js";
import "react-native-url-polyfill/auto";

const supabaseUrl = "https://zrvapjwzxziibjqmfwox.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpydmFwand6eHppaWJqcW1md294Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzNDM2MTQsImV4cCI6MjEwOTkxOTYxNH0.sCiKwYQUcUD5Znp9HLMdvEOSoyL32fkjR0lDLhWcogA";


export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});