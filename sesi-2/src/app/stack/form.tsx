import ThemedButton from "@/components/ThemedButton";
import Checkbox from "expo-checkbox";
import { useState } from "react";
import {
  Alert, KeyboardAvoidingView, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";

interface FormData {
  nama: string;
  email: string;
  jenis: string;
  setuju: boolean;
}
type ErrorData = Partial<Record<keyof FormData, string>>;

const OPSI = ["Laki-laki", "Perempuan"];

const validasi = (d: FormData): ErrorData => {
  const e: ErrorData = {};
  if (!d.nama.trim()) e.nama = "Nama wajib diisi";
  if (!/^\S+@\S+\.\S+$/.test(d.email)) e.email = "Format email belum benar";
  if (!d.jenis) e.jenis = "Pilih salah satu";
  if (!d.setuju) e.setuju = "Anda perlu menyetujui ketentuan";
  return e;
};

const FormPage = () => {
  const [form, setForm] = useState<FormData>({ nama: "", email: "", jenis: "", setuju: false });
  const [error, setError] = useState<ErrorData>({});
  const [fokus, setFokus] = useState<keyof FormData | null>(null);
  const [loading, setLoading] = useState(false);

  const ubah = <K extends keyof FormData>(kolom: K, nilai: FormData[K]) => {
    setForm((lama) => ({ ...lama, [kolom]: nilai }));
    if (error[kolom]) setError((lama) => ({ ...lama, [kolom]: undefined }));
  };

  const handleSubmit = () => {
    const hasil = validasi(form);
    setError(hasil);
    if (Object.keys(hasil).length > 0) return;

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      Alert.alert("Berhasil", `Terima kasih, ${form.nama}`);
    }, 1200);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Nama lengkap</Text>
        <TextInput
          style={[styles.input, fokus === "nama" && styles.inputFokus, error.nama && styles.inputError]}
          placeholder="Contoh: Sari Wulandari"
          placeholderTextColor="#9ca3af"
          value={form.nama}
          onChangeText={(t) => ubah("nama", t)}
          onFocus={() => setFokus("nama")}
          onBlur={() => setFokus(null)}
          autoCapitalize="words"
        />
        {!!error.nama && <Text style={styles.pesan}>{error.nama}</Text>}

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={[styles.input, fokus === "email" && styles.inputFokus, error.email && styles.inputError]}
          placeholder="nama@kampus.ac.id"
          placeholderTextColor="#9ca3af"
          value={form.email}
          onChangeText={(t) => ubah("email", t)}
          onFocus={() => setFokus("email")}
          onBlur={() => setFokus(null)}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        {!!error.email && <Text style={styles.pesan}>{error.email}</Text>}

        <Text style={styles.label}>Jenis kelamin</Text>
        {OPSI.map((o) => (
          <Pressable
            key={o}
            onPress={() => ubah("jenis", o)}
            accessibilityRole="radio"
            accessibilityState={{ selected: form.jenis === o }}
            style={styles.baris}
          >
            <View style={styles.radioLuar}>
              {form.jenis === o && <View style={styles.radioDalam} />}
            </View>
            <Text>{o}</Text>
          </Pressable>
        ))}
        {!!error.jenis && <Text style={styles.pesan}>{error.jenis}</Text>}

        <View style={[styles.baris, { marginTop: 12 }]}>
          <Checkbox
            value={form.setuju}
            onValueChange={(v) => ubah("setuju", v)}
            color={form.setuju ? "#007AFF" : undefined}
          />
          <Text>Saya menyetujui ketentuan</Text>
        </View>
        {!!error.setuju && <Text style={styles.pesan}>{error.setuju}</Text>}

        <View style={{ marginTop: 16 }}>
          <ThemedButton title="Kirim" onPress={handleSubmit} loading={loading} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { padding: 20, gap: 6 },
  label: { fontSize: 14, fontWeight: "600", marginTop: 8 },
  input: {
    borderWidth: 1.5, borderColor: "#d1d5db", borderRadius: 10,
    padding: 12, fontSize: 16, backgroundColor: "#ffffff", color: "#111827",
  },
  inputFokus: { borderColor: "#007AFF" },
  inputError: { borderColor: "#dc2626" },
  pesan: { color: "#dc2626", fontSize: 13 },
  baris: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8 },
  radioLuar: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 2,
    borderColor: "#007AFF", alignItems: "center", justifyContent: "center",
  },
  radioDalam: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#007AFF" },
});

export default FormPage;