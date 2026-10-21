import { StyleSheet, Text, View } from "react-native";

const SettingPage = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Pengaturan</Text>
      <Text style={styles.subtitle}>Atur preferensi aplikasi Anda</Text>
      <Text style={styles.paragraf}>
        Pendaftaran ditutup pada{" "}
        <Text style={styles.tebal}>20 November</Text>, segera{" "}
        <Text style={styles.merah}>daftar sekarang</Text>.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  title: { fontSize: 28, fontWeight: "bold", color: "#1f2937" },
  subtitle: { fontSize: 16, color: "#6b7280", marginTop: 4 },
  paragraf: { fontSize: 16, lineHeight: 24, textAlign: "center", marginTop: 16 },
  tebal: { fontWeight: "bold" },
  merah: { color: "#dc2626" },
});

export default SettingPage;