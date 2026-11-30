import { useAuth } from "@/features/auth/AuthProvider";
import { palette } from "@/constants/theme";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";

const useNativeDriver = Platform.OS !== "web";

const IndexPage = () => {
  const { session, profile, loading, profileError } = useAuth();
  const [introFinished, setIntroFinished] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.82));
  const [logoOffset] = useState(() => new Animated.Value(14));
  const [logoRotation] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);

    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {
        if (active) setReduceMotion(true);
      });

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setIntroFinished(true), 1350);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      logoOpacity.setValue(1);
      logoScale.setValue(1);
      logoOffset.setValue(0);
      logoRotation.setValue(1);
      return;
    }

    const entrance = Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 520,
        useNativeDriver,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        damping: 13,
        stiffness: 125,
        mass: 0.8,
        useNativeDriver,
      }),
      Animated.timing(logoOffset, { toValue: 0, duration: 650, useNativeDriver }),
      Animated.timing(logoRotation, { toValue: 1, duration: 680, useNativeDriver }),
    ]);

    entrance.start();
    return () => entrance.stop();
  }, [logoOffset, logoOpacity, logoRotation, logoScale, reduceMotion]);

  if (!introFinished || loading) {
    const rotation = logoRotation.interpolate({
      inputRange: [0, 1],
      outputRange: ["-9deg", "0deg"],
    });

    return (
      <LinearGradient
        colors={["#081A36", "#103D7B", "#1766C9"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.splash}
      >
        <StatusBar style="light" />
        <View pointerEvents="none" style={styles.splashGlow} />
        <Animated.View
          accessible
          accessibilityLabel="PustakaOne, sedang menyiapkan ruang baca"
          style={[
            styles.logoTile,
            {
              opacity: logoOpacity,
              transform: [{ translateY: logoOffset }, { scale: logoScale }, { rotate: rotation }],
            },
          ]}
        >
          <View pointerEvents="none" style={styles.logoHighlight} />
          <MaterialCommunityIcons name="book-open-page-variant" size={70} color={palette.white} />
          <View style={styles.bookRule} />
        </Animated.View>
        <Animated.View
          style={{
            alignItems: "center",
            opacity: logoOpacity,
            transform: [{ translateY: logoOffset }],
          }}
        >
          <Text style={styles.brandName}>PustakaOne</Text>
          <Text style={styles.tagline}>Satu ruang, banyak cerita.</Text>
        </Animated.View>
        <View accessibilityLiveRegion="polite" style={styles.loadingLabel}>
          <ActivityIndicator size="small" color="#C8E4FF" />
          <Text style={styles.loadingText}>Menyiapkan ruang baca</Text>
        </View>
      </LinearGradient>
    );
  }

  if (profileError) return <Redirect href="/auth/login" />;
  if (!session) return <Redirect href="/auth/login" />;
  return <Redirect href={profile?.isadmin ? "/admin/dashboard" : "/user/home"} />;
};

export default IndexPage;

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 22,
    padding: 28,
    overflow: "hidden",
  },
  splashGlow: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: "rgba(107,188,255,0.11)",
    top: "23%",
  },
  logoTile: {
    width: 142,
    height: 128,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 34,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    backgroundColor: "rgba(255,255,255,0.13)",
    shadowColor: "#94D7FF",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 30,
    elevation: 10,
  },
  logoHighlight: {
    position: "absolute",
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "rgba(112,205,255,0.17)",
  },
  bookRule: {
    position: "absolute",
    width: 1,
    height: 42,
    backgroundColor: "rgba(255,255,255,0.65)",
    left: "50%",
    top: 44,
  },
  brandName: { color: palette.white, fontSize: 32, fontWeight: "800", letterSpacing: -0.8 },
  tagline: { color: "#D6E7FF", fontSize: 15, marginTop: 6 },
  loadingLabel: { position: "absolute", bottom: 56, alignItems: "center", gap: 9 },
  loadingText: { color: "#D6E7FF", fontSize: 13, fontWeight: "600" },
});
