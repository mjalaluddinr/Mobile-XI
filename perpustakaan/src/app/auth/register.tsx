import { AuthBrand, AuthEntrance } from "@/components/auth/AuthBrand";
import { useFeedback } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import {
  getRegistrationErrorMessage,
  register,
} from "@/features/auth/auth-service";
import { Link, router } from "expo-router";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Text, View } from "react-native";

type RegistrationField = "firstname" | "lastname" | "username" | "email" | "password";
type RegistrationFieldErrors = Partial<Record<RegistrationField, string>>;

const RegisterPage = () => {
  const [firstname, setFirstname] = useState("");
  const [lastname, setLastname] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegistrationFieldErrors>({});
  const submitInProgress = useRef(false);
  const { showFeedback } = useFeedback();

  const clearFieldError = (field: RegistrationField) => {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const submit = async () => {
    if (submitInProgress.current) return;

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();
    const nextFieldErrors: RegistrationFieldErrors = {};
    if (!firstname.trim()) nextFieldErrors.firstname = "Masukkan nama depan.";
    if (!lastname.trim()) nextFieldErrors.lastname = "Masukkan nama belakang.";
    if (!/^[a-z0-9][a-z0-9._-]{1,38}[a-z0-9]$/.test(normalizedUsername)) {
      nextFieldErrors.username =
        "Username harus 3–40 karakter, diawali dan diakhiri huruf atau angka.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      nextFieldErrors.email = "Masukkan alamat email yang valid.";
    }
    // ASVS 6.2.1 and 6.2.9: accept passwords of at least 8 characters and do not truncate them.
    if (password.length < 8 || password.length > 128) {
      nextFieldErrors.password = "Kata sandi harus berisi 8–128 karakter.";
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      showFeedback({
        variant: "error",
        title: "Periksa data pendaftaran",
        message: "Lengkapi data yang ditandai, lalu coba daftar lagi.",
      });
      return;
    }

    setFieldErrors({});
    // ASVS 6.3.1: stop overlapping taps; Supabase remains responsible for server-side abuse limits.
    submitInProgress.current = true;
    setLoading(true);
    try {
      await register({
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        username: normalizedUsername,
        email: normalizedEmail,
        password,
      });
      router.replace("/auth/login");
      showFeedback({
        variant: "success",
        title: "Pendaftaran berhasil",
        message: "Akun Anda sudah siap. Silakan masuk dengan username dan kata sandi yang baru dibuat.",
        actionLabel: "Lanjut ke login",
      });
    } catch (cause) {
      showFeedback({
        variant: "error",
        title: "Pendaftaran belum berhasil",
        message: getRegistrationErrorMessage(cause),
      });
    } finally {
      submitInProgress.current = false;
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Page>
        <AuthBrand
          title="Mulai cerita membaca Anda"
          description="Buat akun untuk menjelajahi koleksi dan menemukan bacaan favorit."
        />
        <AuthEntrance delay={70}><View style={appStyles.card}>
          <Text style={appStyles.heading}>Buat akun</Text>
          <View style={{ gap: 14 }}>
            <TextField
              label="Nama depan"
              placeholder="Masukkan nama depan"
              value={firstname}
              onChangeText={(value) => {
                setFirstname(value);
                clearFieldError("firstname");
              }}
              error={fieldErrors.firstname}
              required
              autoCapitalize="words"
              maxLength={60}
              autoComplete="given-name"
              returnKeyType="next"
            />
            <TextField
              label="Nama belakang"
              placeholder="Masukkan nama belakang"
              value={lastname}
              onChangeText={(value) => {
                setLastname(value);
                clearFieldError("lastname");
              }}
              error={fieldErrors.lastname}
              required
              autoCapitalize="words"
              maxLength={60}
              autoComplete="family-name"
              returnKeyType="next"
            />
            <TextField
              label="Username"
              placeholder="Masukkan username"
              value={username}
              onChangeText={(value) => {
                setUsername(value);
                clearFieldError("username");
              }}
              error={fieldErrors.username}
              required
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={40}
              autoComplete="username-new"
              returnKeyType="next"
            />
            <TextField
              label="Email"
              placeholder="Masukkan email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                clearFieldError("email");
              }}
              error={fieldErrors.email}
              required
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />
            <TextField
              label="Password"
              hint="(Minimal 8 karakter)"
              placeholder="Masukkan Password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                clearFieldError("password");
              }}
              error={fieldErrors.password}
              required
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={128}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
            />
            <PrimaryButton title="Daftar" onPress={() => void submit()} loading={loading} />
          </View>
        </View></AuthEntrance>
        <AuthEntrance delay={140}><Text style={[appStyles.muted, { textAlign: "center" }]}>
          Sudah memiliki akun?{" "}
          <Link href="/auth/login" style={{ color: palette.primary, fontWeight: "800" }}>
            Masuk
          </Link>
        </Text></AuthEntrance>
      </Page>
    </KeyboardAvoidingView>
  );
};

export default RegisterPage;
