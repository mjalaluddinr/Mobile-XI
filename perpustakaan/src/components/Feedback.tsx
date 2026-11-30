import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { PrimaryButton } from "@/components/PrimaryButton";
import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { createContext, useContext, useRef, useState } from "react";
import type { ReactNode } from "react";

type FeedbackVariant = "success" | "error" | "warning";

interface FeedbackOptions {
  variant: "success" | "error";
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ConfirmOptions {
  variant?: "warning" | "error";
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

type DialogState =
  | (FeedbackOptions & { mode: "feedback" })
  | (ConfirmOptions & { mode: "confirm"; variant: "warning" | "error" });

interface FeedbackContextValue {
  showFeedback: (options: FeedbackOptions) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export const LoadingState = ({ label = "Memuat data..." }: { label?: string }) => (
  <View style={[appStyles.empty, { flex: 1 }]}>
    <ActivityIndicator size="large" color={palette.primary} />
    <Text style={appStyles.emptyText}>{label}</Text>
  </View>
);

export const ErrorState = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <View style={[appStyles.empty, { flex: 1 }]}>
    <Text style={[appStyles.emptyText, { color: palette.danger }]}>{message}</Text>
    <PrimaryButton title="Coba lagi" onPress={onRetry} />
  </View>
);

export const Notice = ({ message, error = false }: { message: string; error?: boolean }) => (
  <View style={[appStyles.notice, error && appStyles.noticeError]}>
    <Text style={appStyles.noticeText}>{message}</Text>
  </View>
);

export const FeedbackProvider = ({ children }: { children: ReactNode }) => {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const pendingConfirmation = useRef<((confirmed: boolean) => void) | null>(null);

  const settleConfirmation = (confirmed: boolean) => {
    const resolve = pendingConfirmation.current;
    pendingConfirmation.current = null;
    resolve?.(confirmed);
  };

  const showFeedback = (options: FeedbackOptions) => {
    settleConfirmation(false);
    setDialog({ ...options, mode: "feedback" });
  };

  // ASVS 8.2: this captures user intent only; authorization remains enforced by Supabase policies.
  const confirm = (options: ConfirmOptions) =>
    new Promise<boolean>((resolve) => {
      settleConfirmation(false);
      pendingConfirmation.current = resolve;
      setDialog({
        ...options,
        mode: "confirm",
        variant: options.variant ?? "warning",
      });
    });

  const closeDialog = () => {
    setDialog(null);
    settleConfirmation(false);
  };

  const acceptDialog = () => {
    if (!dialog) return;
    setDialog(null);
    if (dialog.mode === "confirm") {
      settleConfirmation(true);
    } else {
      dialog.onAction?.();
    }
  };

  return (
    <FeedbackContext.Provider value={{ showFeedback, confirm }}>
      {children}
      <FeedbackModal dialog={dialog} onClose={closeDialog} onPrimary={acceptDialog} />
    </FeedbackContext.Provider>
  );
};

export const useFeedback = () => {
  const value = useContext(FeedbackContext);
  if (!value) throw new Error("useFeedback harus digunakan di dalam FeedbackProvider");
  return value;
};

const FeedbackModal = ({
  dialog,
  onClose,
  onPrimary,
}: {
  dialog: DialogState | null;
  onClose: () => void;
  onPrimary: () => void;
}) => {
  const variant: FeedbackVariant = dialog?.variant ?? "error";
  const accent =
    variant === "success"
      ? palette.successText
      : variant === "warning"
        ? palette.warningText
        : palette.danger;
  const iconBackground =
    variant === "success"
      ? palette.successBackground
      : variant === "warning"
        ? palette.warningBackground
        : "#FEE4E2";
  const icon =
    variant === "success" ? "checkmark-circle-outline" : "alert-circle-outline";

  return (
    <Modal
      visible={Boolean(dialog)}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          paddingHorizontal: 24,
          paddingVertical: 32,
          backgroundColor: "rgba(8, 24, 48, 0.58)",
        }}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Tutup dialog"
        />
        {dialog ? (
          <View
            accessibilityViewIsModal
            style={{
              position: "relative",
              width: "100%",
              maxWidth: 440,
              alignSelf: "center",
              padding: 22,
              paddingTop: 26,
              gap: 16,
              borderRadius: 20,
              borderWidth: 1.5,
              borderColor: accent,
              backgroundColor: palette.surface,
              shadowColor: palette.night,
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: 0.2,
              shadowRadius: 24,
              elevation: 12,
            }}
          >
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Tutup pesan"
              hitSlop={8}
              style={({ pressed }) => ({
                position: "absolute",
                top: 8,
                right: 8,
                zIndex: 1,
                width: 44,
                height: 44,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 14,
                backgroundColor: pressed ? palette.surfaceAlt : "transparent",
              })}
            >
              <Ionicons name="close" size={22} color={palette.textMuted} />
            </Pressable>
            <View style={{ alignItems: "center", gap: 12, paddingHorizontal: 24 }}>
              <View
                accessible={false}
                style={{
                  width: 48,
                  height: 48,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 24,
                  backgroundColor: iconBackground,
                }}
              >
                <Ionicons name={icon} size={26} color={accent} />
              </View>
              <Text
                style={{
                  color: palette.text,
                  fontSize: 18,
                  fontWeight: "800",
                  lineHeight: 24,
                  textAlign: "center",
                }}
              >
                {dialog.title}
              </Text>
            </View>
            <Text
              style={{
                color: palette.textMuted,
                fontSize: 14,
                lineHeight: 21,
                textAlign: "center",
              }}
            >
              {dialog.message}
            </Text>
            <View
              style={{
                flexDirection: "row",
                gap: 10,
                borderTopWidth: 1,
                borderTopColor: palette.border,
                paddingTop: 16,
              }}
            >
              {dialog.mode === "confirm" ? (
                <>
                  <PrimaryButton
                    title={dialog.cancelLabel ?? "Batal"}
                    onPress={onClose}
                    variant="secondary"
                    style={{ flex: 1 }}
                  />
                  <PrimaryButton
                    title={dialog.confirmLabel ?? "Lanjutkan"}
                    onPress={onPrimary}
                    variant={dialog.destructive ? "danger" : "primary"}
                    style={{ flex: 1 }}
                  />
                </>
              ) : (
                <PrimaryButton
                  title={dialog.actionLabel ?? "Mengerti"}
                  onPress={onPrimary}
                  variant={dialog.variant === "error" ? "secondary" : "primary"}
                  style={{ flex: 1 }}
                />
              )}
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
};

export const EmptyState = ({ message }: { message: string }) => (
  <View style={appStyles.empty}>
    <Text style={appStyles.emptyText}>{message}</Text>
  </View>
);
