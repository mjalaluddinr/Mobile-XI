import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import type { TextInputProps } from "react-native";
import { Platform, Pressable, Text, TextInput, View } from "react-native";

interface TextFieldProps extends TextInputProps {
  label?: string;
  required?: boolean;
  error?: string;
  hint?: string;
}

export const TextField = ({
  label,
  required = false,
  error,
  hint,
  style,
  value,
  secureTextEntry,
  onChangeText,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) => {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const isPasswordField = secureTextEntry === true;
  const hasPasswordValue = isPasswordField && Boolean(value);
  const isRequiredMissing = required && !(typeof value === "string" && value.trim().length > 0);

  const handleChangeText = (nextValue: string) => {
    if (!nextValue) setPasswordVisible(false);
    onChangeText?.(nextValue);
  };

  return (
    <View style={{ gap: label ? 7 : 0 }}>
      {label ? (
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 5 }}>
          <Text style={appStyles.label}>{label}</Text>
          {hint ? <Text style={appStyles.fieldHint}>{hint}</Text> : null}
          {isRequiredMissing ? (
            <Text style={{ color: palette.danger, fontWeight: "800" }}>*</Text>
          ) : null}
        </View>
      ) : null}
      <View style={{ position: "relative" }}>
        <TextInput
          {...inputProps}
          value={value}
          onChangeText={isPasswordField ? handleChangeText : onChangeText}
          secureTextEntry={isPasswordField ? !passwordVisible : secureTextEntry}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            appStyles.input,
            {
              borderColor: error
                ? palette.danger
                : focused
                  ? palette.primary
                  : palette.inputBorder,
              borderWidth: focused ? 1.5 : 1,
            },
            Platform.OS === "web" && focused
              ? {
                  outlineColor: palette.primary,
                  outlineOffset: 2,
                  outlineStyle: "solid",
                  outlineWidth: 2,
                }
              : undefined,
            isPasswordField ? { paddingRight: 48 } : undefined,
            style,
          ]}
          placeholderTextColor={palette.textMuted}
          accessibilityLabel={
            inputProps.accessibilityLabel ??
            (label
              ? required
                ? `${label}, wajib diisi`
                : label
              : inputProps.placeholder ?? "Kolom teks")
          }
          accessibilityHint={error}
        />
        {hasPasswordValue ? (
          <Pressable
            onPress={() => setPasswordVisible((visible) => !visible)}
            accessibilityRole="button"
            accessibilityLabel={passwordVisible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            accessibilityState={{ selected: passwordVisible }}
            hitSlop={8}
            style={{
              position: "absolute",
              right: 4,
              top: 0,
              bottom: 0,
              width: 44,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons
              name={passwordVisible ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={palette.textMuted}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={{ color: palette.danger, fontSize: 13 }} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
};
