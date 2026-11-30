import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import type { StyleProp, ViewStyle } from "react-native";
import { ActivityIndicator, Pressable, Text } from "react-native";

interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger";
  style?: StyleProp<ViewStyle>;
}

export const PrimaryButton = ({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = "primary",
  style,
}: PrimaryButtonProps) => {
  const unavailable = loading || disabled;
  const buttonVariant =
    variant === "danger"
      ? appStyles.buttonDanger
      : variant === "secondary"
        ? appStyles.buttonSecondary
        : undefined;
  const textVariant = variant === "secondary" ? appStyles.buttonSecondaryText : undefined;

  return (
    <Pressable
      onPress={onPress}
      disabled={unavailable}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: unavailable, busy: loading }}
      android_ripple={{
        color: variant === "primary" ? "rgba(255,255,255,0.2)" : "rgba(37,99,235,0.12)",
      }}
      style={({ pressed }) => [
        appStyles.button,
        buttonVariant,
        unavailable && appStyles.buttonDisabled,
        pressed && !unavailable && appStyles.buttonPressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "secondary" ? palette.primary : palette.white} />
      ) : (
        <Text style={[appStyles.buttonText, textVariant]}>{title}</Text>
      )}
    </Pressable>
  );
};
