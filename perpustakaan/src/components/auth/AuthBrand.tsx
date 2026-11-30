import { palette } from "@/constants/theme";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AccessibilityInfo, Animated, Platform, Text, View } from "react-native";

export const AuthBrand = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => (
  <AnimatedBrand title={title} description={description} />
);

export const AuthEntrance = ({ children, delay = 80 }: { children: ReactNode; delay?: number }) => {
  const [opacity] = useState(() => new Animated.Value(0));
  const [offset] = useState(() => new Animated.Value(10));

  useEffect(() => {
    let active = true;
    let animation: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active) return;
      if (reduceMotion) {
        opacity.setValue(1);
        offset.setValue(0);
        return;
      }
      animation = Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 300, delay, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(offset, { toValue: 0, duration: 340, delay, useNativeDriver: Platform.OS !== "web" }),
      ]);
      animation.start();
    }).catch(() => {
      opacity.setValue(1);
      offset.setValue(0);
    });
    return () => {
      active = false;
      animation?.stop();
      opacity.stopAnimation();
      offset.stopAnimation();
    };
  }, [delay, offset, opacity]);

  return <Animated.View style={{ opacity, transform: [{ translateY: offset }] }}>{children}</Animated.View>;
};

const AnimatedBrand = ({ title, description }: { title: string; description: string }) => {
  const [opacity] = useState(() => new Animated.Value(0));
  const [offset] = useState(() => new Animated.Value(12));

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active) return;
      if (reduceMotion) {
        opacity.setValue(1);
        offset.setValue(0);
        return;
      }
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(offset, { toValue: 0, duration: 360, useNativeDriver: Platform.OS !== "web" }),
      ]).start();
    }).catch(() => {
      opacity.setValue(1);
      offset.setValue(0);
    });
    return () => {
      active = false;
      opacity.stopAnimation();
      offset.stopAnimation();
    };
  }, [offset, opacity]);

  return <Animated.View style={{ opacity, transform: [{ translateY: offset }] }}>
  <LinearGradient
    colors={["#0B1E3D", "#123D79", "#1D5FC2"]}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={{
      overflow: "hidden",
      borderRadius: 28,
      padding: 22,
      gap: 22,
    }}
  >
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        width: 230,
        height: 230,
        borderRadius: 115,
        borderWidth: 1,
        borderColor: "rgba(190,220,255,0.12)",
        backgroundColor: "rgba(105,190,255,0.08)",
        right: -116,
        top: -126,
      }}
    />
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        width: 130,
        height: 130,
        borderRadius: 65,
        borderWidth: 1,
        borderColor: "rgba(190,220,255,0.1)",
        right: -62,
        top: -72,
      }}
    />
    <View style={{ flexDirection: "row", alignItems: "center", gap: 13 }}>
      <View
        accessible={false}
        style={{
          width: 54,
          height: 54,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 19,
          borderWidth: 1,
          borderColor: "rgba(255,255,255,0.3)",
          backgroundColor: "rgba(255,255,255,0.16)",
        }}
      >
        <MaterialCommunityIcons name="book-open-page-variant" size={29} color={palette.white} />
      </View>
      <View style={{ gap: 2 }}>
        <Text style={{ color: palette.white, fontSize: 20, fontWeight: "800", letterSpacing: -0.5 }}>
          PustakaOne
        </Text>
        <Text style={{ color: "#C8E4FF", fontSize: 12, fontWeight: "600" }}>
          Perpustakaan dalam genggaman
        </Text>
      </View>
    </View>
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 2 }}>
        <View
          accessible={false}
          style={{ width: 20, height: 3, borderRadius: 2, backgroundColor: "#FFD88A" }}
        />
        <Text style={{ color: "#FFD88A", fontSize: 10, fontWeight: "800", letterSpacing: 1.1 }}>
          TEMUKAN BACAAN FAVORIT
        </Text>
      </View>
      <Text style={{ color: palette.white, fontSize: 27, fontWeight: "800", lineHeight: 33, letterSpacing: -0.7 }}>
        {title}
      </Text>
      <Text style={{ color: "#D6E7FF", fontSize: 14, lineHeight: 21, maxWidth: 360 }}>
        {description}
      </Text>
    </View>
  </LinearGradient>
  </Animated.View>;
};
