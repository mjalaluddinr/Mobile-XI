import { palette } from "@/constants/theme";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import type { StyleProp, ViewStyle } from "react-native";
import { View } from "react-native";

export const getSafeBookImageUri = (image: string) => {
  try {
    const url = new URL(image);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
};

export const BookCover = ({
  image,
  style,
}: {
  image: string;
  style: StyleProp<ViewStyle>;
}) => {
  const cover = getSafeBookImageUri(image);
  return cover ? (
    <View style={[style, { overflow: "hidden", backgroundColor: palette.surfaceAlt }]}>
      <Image
        source={{ uri: cover }}
        style={{ width: "100%", height: "100%" }}
        contentFit="cover"
        transition={150}
      />
    </View>
  ) : (
    <View
      style={[
        style,
        { backgroundColor: palette.surfaceAlt, justifyContent: "center", alignItems: "center" },
      ]}
    >
      <Ionicons name="book-outline" size={42} color={palette.primary} />
    </View>
  );
};
