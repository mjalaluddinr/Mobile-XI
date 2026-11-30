import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

export interface PickerOption {
  label: string;
  value: string;
}

export const PickerField = ({
  label,
  value,
  options,
  onChange,
  placeholder = "Pilih...",
  allowEmpty = false,
  required = false,
}: {
  label: string;
  value: string;
  options: PickerOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  allowEmpty?: boolean;
  required?: boolean;
}) => {
  const [visible, setVisible] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View style={{ gap: 7 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
        <Text style={appStyles.label}>{label}</Text>
        {required && !value ? <Text style={{ color: palette.danger, fontWeight: "800" }}>*</Text> : null}
      </View>
      <Pressable
        onPress={() => setVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        accessibilityHint="Buka pilihan"
        style={({ pressed }) => [
          appStyles.input,
          appStyles.row,
          { justifyContent: "space-between" },
          pressed && appStyles.buttonPressed,
        ]}
      >
        <Text style={{ color: selected ? palette.text : palette.textMuted, fontSize: 15 }}>
          {selected?.label ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={palette.textMuted} />
      </Pressable>

      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <Pressable
          onPress={() => setVisible(false)}
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "rgba(0,0,0,0.62)",
          }}
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={{
              maxHeight: "72%",
              backgroundColor: palette.surface,
              borderTopLeftRadius: 22,
              borderTopRightRadius: 22,
              padding: 20,
              gap: 12,
            }}
          >
            <Text style={appStyles.heading}>{label}</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {allowEmpty ? (
                <Pressable
                  onPress={() => {
                    onChange("");
                    setVisible(false);
                  }}
                  style={{ minHeight: 48, justifyContent: "center" }}
                >
                  <Text style={appStyles.muted}>Tanpa pilihan</Text>
                </Pressable>
              ) : null}
              {options.map((option) => (
                <Pressable
                  key={option.value}
                  onPress={() => {
                    onChange(option.value);
                    setVisible(false);
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    {
                      minHeight: 48,
                      justifyContent: "center",
                      borderBottomWidth: 1,
                      borderBottomColor: palette.border,
                    },
                    pressed && { opacity: 0.65 },
                  ]}
                >
                  <Text style={{ color: palette.text, fontSize: 15 }}>{option.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={{ height: 8 }} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};
