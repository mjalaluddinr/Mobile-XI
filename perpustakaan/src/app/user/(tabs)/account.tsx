import { useAuth } from "@/features/auth/AuthProvider";
import { changeEmail, changePassword, updateProfile } from "@/features/auth/auth-service";
import { ErrorState, useFeedback } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import { appStyles } from "@/constants/app-styles";
import { getErrorMessage } from "@/lib/error-message";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

const AccountPage = () => {
  const { profile, refreshProfile, signOut } = useAuth();
  const { showFeedback, confirm } = useFeedback();
  const [firstname, setFirstname] = useState(profile?.firstname ?? "");
  const [lastname, setLastname] = useState(profile?.lastname ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [email, setEmail] = useState(profile?.email ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const nextEmail = email.trim().toLowerCase();
    if (!profile || !firstname.trim() || !lastname.trim() || username.trim().length < 3) {
      showFeedback({
        variant: "error",
        title: "Profil belum lengkap",
        message: "Nama depan, nama belakang, dan username minimal 3 karakter wajib diisi.",
      });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail) || nextEmail.length > 254) {
      showFeedback({ variant: "error", title: "Email belum valid", message: "Periksa kembali alamat email." });
      return;
    }
    setBusy(true);
    let profileSaved = false;
    try {
      await updateProfile(profile.id, {
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        username: username.trim(),
      });
      profileSaved = true;
      const emailChanged = nextEmail !== profile.email.toLowerCase();
      const emailResult = emailChanged ? await changeEmail(nextEmail) : null;
      await refreshProfile();
      showFeedback({
        variant: "success",
        title: emailResult && emailResult.email?.toLowerCase() !== nextEmail
          ? "Konfirmasi email"
          : "Profil diperbarui",
        message: emailResult && emailResult.email?.toLowerCase() !== nextEmail
          ? `Profil tersimpan. Konfirmasi perubahan email melalui tautan yang dikirim ke ${nextEmail}.`
          : "Perubahan profil dan email berhasil disimpan.",
      });
    } catch (cause) {
      showFeedback({
        variant: "error",
        title: profileSaved ? "Email gagal diperbarui" : "Profil gagal diperbarui",
        message: profileSaved
          ? `Data profil lain sudah tersimpan. ${getErrorMessage(cause, "Coba lagi sebentar.")}`
          : getErrorMessage(cause, "Coba lagi sebentar."),
      });
    } finally {
      setBusy(false);
    }
  };

  const updatePassword = async () => {
    // ASVS 6.2: submit a validated new password through the current authenticated session.
    if (!profile || newPassword.length < 8 || newPassword.length > 128) {
      showFeedback({
        variant: "error",
        title: "Kata sandi belum valid",
        message: "Kata sandi baru harus berisi 8–128 karakter.",
      });
      return;
    }
    setBusy(true);
    try {
      await changePassword(newPassword);
      setNewPassword("");
      showFeedback({
        variant: "success",
        title: "Kata sandi diperbarui",
        message: "Kata sandi baru sudah dapat digunakan untuk masuk.",
      });
    } catch (cause) {
      showFeedback({
        variant: "error",
        title: "Kata sandi gagal diubah",
        message: getErrorMessage(cause, "Coba lagi sebentar."),
      });
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    const confirmed = await confirm({
      variant: "warning",
      title: "Keluar dari akun?",
      message: "Anda perlu masuk kembali untuk mengakses data akun.",
      confirmLabel: "Ya, Keluar",
    });
    if (!confirmed) return;

    setBusy(true);
    try {
      await signOut();
      showFeedback({
        variant: "success",
        title: "Berhasil keluar",
        message: "Sesi akun di perangkat ini sudah diakhiri.",
      });
    } catch (cause) {
      showFeedback({
        variant: "error",
        title: "Tidak dapat keluar",
        message: getErrorMessage(cause, "Periksa koneksi lalu coba kembali."),
      });
    } finally {
      setBusy(false);
    }
  };

  if (!profile) return <ErrorState message="Profil pengguna tidak ditemukan." onRetry={() => void refreshProfile()} />;

  return (
    <Page>
      <View style={{ gap: 6 }}>
        <Text style={appStyles.title}>Akun Saya</Text>
        <Text style={appStyles.subtitle}>Kelola profil dan keamanan akun.</Text>
      </View>

      <View style={appStyles.card}>
        <Text style={appStyles.heading}>Profil</Text>
        <TextField label="Email" placeholder="Masukkan email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" maxLength={254} />
        <TextField label="Nama depan" value={firstname} onChangeText={setFirstname} maxLength={60} />
        <TextField label="Nama belakang" value={lastname} onChangeText={setLastname} maxLength={60} />
        <TextField
          label="Username"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          maxLength={40}
        />
        <PrimaryButton title="Simpan profil" onPress={() => void save()} loading={busy} />
      </View>

      <View style={appStyles.card}>
        <Text style={appStyles.heading}>Ubah kata sandi</Text>
        <TextField
          label="Kata sandi baru"
          hint="(Minimal 8 karakter)"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          maxLength={128}
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <PrimaryButton
          title="Perbarui kata sandi"
          variant="secondary"
          onPress={() => void updatePassword()}
          loading={busy}
        />
      </View>

      {profile.isadmin ? (
        <PrimaryButton
          title="Buka dashboard admin"
          variant="secondary"
          onPress={() => router.push("/admin/dashboard")}
        />
      ) : null}

      <PrimaryButton title="Keluar" variant="danger" onPress={() => void logout()} loading={busy} />
    </Page>
  );
};

export default AccountPage;
