import { getDashboardCounts } from "@/features/admin/admin-service";
import { useAuth } from "@/features/auth/AuthProvider";
import { ErrorState, LoadingState } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";

type Counts = Awaited<ReturnType<typeof getDashboardCounts>>;
const AdminDashboard = () => {
  const { profile } = useAuth();
  const [counts, setCounts] = useState<Counts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setCounts(await getDashboardCounts());
    } catch {
      setError("Ringkasan dashboard belum dapat dimuat. Coba lagi sebentar.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  return (
    <Page topSafeArea={false}>
      <View style={appStyles.sectionRow}>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={{ color: palette.primary, fontSize: 13, fontWeight: "800", letterSpacing: 0.8 }}>
            PANEL PERPUSTAKAAN
          </Text>
          <Text style={appStyles.title}>Selamat datang, {profile?.firstname}.</Text>
          <Text style={appStyles.subtitle}>Berikut kondisi koleksi dan layanan hari ini.</Text>
        </View>
      </View>

      {loading ? <LoadingState /> : null}
      {!loading && error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true);
            setError("");
            void load();
          }}
        />
      ) : null}
      {!loading && counts ? (
        <View style={appStyles.statGrid}>
          {[
            { label: "Judul buku", value: counts.books },
            { label: "Semua peminjaman", value: counts.borrowings },
            { label: "Belum kembali", value: counts.pending },
          ].map((item) => (
            <View style={appStyles.statCard} key={item.label}>
              <Text style={appStyles.statValue}>{item.value}</Text>
              <Text style={appStyles.muted}>{item.label}</Text>
            </View>
          ))}
        </View>
      ) : null}

    </Page>
  );
};

export default AdminDashboard;
