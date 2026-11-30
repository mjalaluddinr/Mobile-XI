import { AuthBrand, AuthEntrance } from "@/components/auth/AuthBrand";
import { useFeedback } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import {
  getUsernameLoginErrorMessage,
  signInWithUsername,
} from "@/features/auth/auth-service";
import { Link } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

const LoginPage = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { showFeedback } = useFeedback();

  const submit = async () => {
    const normalizedUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9._-]{1,38}[a-z0-9]$/.test(normalizedUsername) || !password) {
      showFeedback({
        variant: "error",
        title: "Periksa data masuk",
        message: normalizedUsername.includes("@")
          ? "Login menggunakan username, bukan email. Gunakan username akun Anda."
          : "Masukkan username dan password terlebih dahulu.",
      });
      return;
    }

    setLoading(true);
    try {
      await signInWithUsername(normalizedUsername, password);
    } catch (cause) {
      showFeedback({
        variant: "error",
        title: "Login belum berhasil",
        message: getUsernameLoginErrorMessage(cause),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page>
      <AuthBrand
        title="Lanjutkan cerita Anda"
        description="Masuk dengan username untuk membuka koleksi pilihan."
      />
      <AuthEntrance delay={70}><View style={appStyles.card}>
        <Text style={appStyles.heading}>Masuk ke PustakaOne</Text>
        <View style={{ gap: 16 }}>
          <TextField
            label="Username"
            placeholder="Masukkan Username"
            value={username}
            onChangeText={setUsername}
            required
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={40}
            autoComplete="username"
            textContentType="username"
            returnKeyType="next"
          />
          <TextField
            label="Password"
            placeholder="Masukkan Password"
            value={password}
            onChangeText={setPassword}
            required
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            onSubmitEditing={() => void submit()}
            returnKeyType="go"
          />
          <PrimaryButton title="Masuk" onPress={() => void submit()} loading={loading} />
        </View>
      </View></AuthEntrance>
      <AuthEntrance delay={140}><Text style={[appStyles.muted, { textAlign: "center" }]}>
        Belum memiliki akun?{" "}
        <Link href="/auth/register" style={{ color: palette.primary, fontWeight: "800" }}>
          Daftar
        </Link>
      </Text></AuthEntrance>
    </Page>
  );
};

export default LoginPage;
