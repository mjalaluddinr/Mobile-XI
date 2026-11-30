import {
  deleteReference,
  listReferences,
  saveReference,
} from "@/features/admin/admin-service";
import type { ReferenceItem, ReferenceKind } from "@/features/admin/admin-service";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Notice,
  useFeedback,
} from "@/components/Feedback";
import { Page } from "@/components/Page";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { getErrorMessage } from "@/lib/error-message";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

const kinds: { value: ReferenceKind; label: string }[] = [
  { value: "categories", label: "Kategori" },
  { value: "authors", label: "Penulis" },
  { value: "publishers", label: "Penerbit" },
  { value: "shelfs", label: "Rak" },
];

const itemLabel: Record<ReferenceKind, string> = {
  categories: "kategori",
  authors: "penulis",
  publishers: "penerbit",
  shelfs: "rak",
};

const MetadataPage = () => {
  const { kind: requestedKind } = useLocalSearchParams<{ kind?: string }>();
  const activeKind = kinds.some((item) => item.value === requestedKind)
    ? requestedKind as ReferenceKind
    : "categories";
  const [items, setItems] = useState<ReferenceItem[]>([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim());
  const searchTerm = search.trim() ? debouncedSearch : "";
  const [reloadVersion, setReloadVersion] = useState(0);
  const [selectedId, setSelectedId] = useState("");
  const [name, setName] = useState("");
  const [detail, setDetail] = useState("");
  const [formVisible, setFormVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const { showFeedback, confirm } = useFeedback();

  useEffect(() => {
    let active = true;
    void listReferences(activeKind, searchTerm)
      .then((data) => {
        if (active) {
          setItems(data);
          setError("");
        }
      })
      .catch((cause) => {
        if (active) {
          setError(`Data ${itemLabel[activeKind]} tidak dapat dimuat: ${getErrorMessage(cause, "Periksa izin Supabase.")}`);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeKind, reloadVersion, searchTerm]);

  const closeForm = () => {
    setFormVisible(false);
    setSelectedId("");
    setName("");
    setDetail("");
  };

  const openAddForm = () => {
    setSelectedId("");
    setName("");
    setDetail("");
    setFormVisible(true);
  };

  const openEditForm = (item: ReferenceItem) => {
    setSelectedId(item.id);
    setName(item.name);
    setDetail(item.detail);
    setFormVisible(true);
  };

  const save = async () => {
    const normalizedName = name.trim();
    const normalizedDetail = detail.trim();
    if (!normalizedName || normalizedName.length > 120) {
      showFeedback({
        variant: "error",
        title: "Nama belum valid",
        message: "Nama wajib diisi dan maksimal 120 karakter.",
      });
      return;
    }
    if (activeKind === "shelfs" && !normalizedDetail) {
      showFeedback({
        variant: "error",
        title: "Posisi rak belum diisi",
        message: "Masukkan posisi untuk rak ini.",
      });
      return;
    }

    setSaving(true);
    try {
      await saveReference(activeKind, normalizedName, normalizedDetail, selectedId || undefined);
      closeForm();
      setReloadVersion((version) => version + 1);
      setLoading(true);
      showFeedback({
        variant: "success",
        title: selectedId ? "Perubahan tersimpan" : "Data ditambahkan",
        message: `${itemLabel[activeKind]} “${normalizedName}” berhasil disimpan.`,
      });
    } catch (cause) {
      showFeedback({
        variant: "error",
        title: "Data gagal disimpan",
        message: getErrorMessage(cause, "Periksa kembali data lalu coba lagi."),
      });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: ReferenceItem) => {
    const confirmed = await confirm({
      variant: "error",
      title: `Hapus ${itemLabel[activeKind]}?`,
      message: `“${item.name}” akan dihapus. Data yang masih digunakan oleh buku tidak dapat dihapus.`,
      confirmLabel: "Hapus",
      destructive: true,
    });
    if (!confirmed) return;

    setDeletingId(item.id);
    try {
      await deleteReference(activeKind, item.id);
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      showFeedback({
        variant: "success",
        title: "Data dihapus",
        message: `${itemLabel[activeKind]} “${item.name}” berhasil dihapus.`,
      });
    } catch (cause) {
      showFeedback({
        variant: "error",
        title: "Data tidak dapat dihapus",
        message: getErrorMessage(
          cause,
          "Data ini masih digunakan oleh buku. Ubah hubungan buku lebih dulu, lalu coba lagi.",
        ),
      });
    } finally {
      setDeletingId("");
    }
  };

  return (
    <Page scroll={false} topSafeArea={false}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[appStyles.content, { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 24 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: 6 }}>
          <Text style={appStyles.title}>Data referensi</Text>
          <Text style={appStyles.subtitle}>Atur kategori, penulis, penerbit, dan lokasi rak buku.</Text>
        </View>

        <View style={[appStyles.card, { gap: 14 }]}>
          <TextField
            placeholder={`Cari ${itemLabel[activeKind]}...`}
            accessibilityLabel={`Cari ${itemLabel[activeKind]}`}
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            returnKeyType="search"
            maxLength={100}
          />
          <PrimaryButton title={`Tambah ${itemLabel[activeKind]}`} onPress={openAddForm} />
        </View>

        {error && items.length > 0 ? <Notice error message={error} /> : null}
        {loading ? <LoadingState /> : null}
        {!loading && error && items.length === 0 ? (
          <ErrorState
            message={error}
            onRetry={() => {
              setLoading(true);
              setError("");
              setReloadVersion((version) => version + 1);
            }}
          />
        ) : null}
        {!loading && !error && items.length === 0 ? (
          <EmptyState
            message={search.trim() ? "Tidak ada data yang cocok dengan pencarian." : "Belum ada data."}
          />
        ) : null}

        {!loading && !error && items.length > 0 ? (
          <View style={{ gap: 10 }}>
            <View style={appStyles.sectionRow}>
              <Text style={appStyles.heading}>Daftar {itemLabel[activeKind]}</Text>
              <Text style={appStyles.muted}>{items.length} data</Text>
            </View>
            {items.map((item) => (
              <View key={item.id} style={[appStyles.card, { gap: 12 }]}>
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 12,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: palette.surfaceAlt,
                    }}
                  >
                    <Ionicons
                      name={activeKind === "categories" ? "pricetag-outline" : activeKind === "authors" ? "person-outline" : activeKind === "publishers" ? "business-outline" : "albums-outline"}
                      size={19}
                      color={palette.primary}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[appStyles.heading, { fontSize: 16 }]}>{item.name}</Text>
                    {item.detail ? <Text style={appStyles.muted}>{item.detail}</Text> : null}
                  </View>
                </View>
                <View style={{ flexDirection: "row", gap: 9 }}>
                  <Pressable
                    onPress={() => openEditForm(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Ubah ${itemLabel[activeKind]} ${item.name}`}
                    style={({ pressed }) => ({
                      flex: 1,
                      minHeight: 44,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 7,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: palette.border,
                      backgroundColor: pressed ? palette.surfaceAlt : palette.surface,
                    })}
                  >
                    <Ionicons name="create-outline" size={17} color={palette.primary} />
                    <Text style={{ color: palette.primary, fontSize: 13, fontWeight: "700" }}>Ubah</Text>
                  </Pressable>
                  <Pressable
                    disabled={Boolean(deletingId)}
                    onPress={() => void remove(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus ${itemLabel[activeKind]} ${item.name}`}
                    accessibilityState={{ disabled: Boolean(deletingId) }}
                    style={({ pressed }) => ({
                      flex: 1,
                      minHeight: 44,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 7,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: "#F2C7C4",
                      backgroundColor: pressed ? "#FEE4E2" : palette.surface,
                      opacity: deletingId && deletingId !== item.id ? 0.55 : 1,
                    })}
                  >
                    <Ionicons name="trash-outline" size={17} color={palette.danger} />
                    <Text style={{ color: palette.danger, fontSize: 13, fontWeight: "700" }}>
                      {deletingId === item.id ? "Menghapus" : "Hapus"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <Modal
        visible={formVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeForm}
      >
        <KeyboardAvoidingView
          style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(14, 31, 58, 0.48)" }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable
            onPress={closeForm}
            accessibilityRole="button"
            accessibilityLabel="Tutup form"
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
          />
          <View
            style={{
              maxHeight: "90%",
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
              backgroundColor: palette.background,
              overflow: "hidden",
            }}
          >
            <View
              style={{
                paddingHorizontal: 20,
                paddingTop: 14,
                paddingBottom: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottomWidth: 1,
                borderBottomColor: palette.border,
                backgroundColor: palette.surface,
              }}
            >
              <View style={{ gap: 3 }}>
                <Text style={appStyles.heading}>{selectedId ? "Ubah data" : `Tambah ${itemLabel[activeKind]}`}</Text>
                <Text style={appStyles.muted}>Lengkapi informasi di bawah ini.</Text>
              </View>
              <Pressable
                onPress={closeForm}
                accessibilityRole="button"
                accessibilityLabel="Tutup form"
                style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              >
                <Ionicons name="close" size={23} color={palette.textMuted} />
              </Pressable>
            </View>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 20, paddingBottom: 32, gap: 15 }}
              keyboardShouldPersistTaps="handled"
            >
              <TextField
                label={activeKind === "shelfs" ? "Nama lemari" : `Nama ${itemLabel[activeKind]}`}
                value={name}
                onChangeText={setName}
                required
                placeholder={`Masukkan ${activeKind === "shelfs" ? "nama lemari" : `nama ${itemLabel[activeKind]}`}`}
                maxLength={120}
                autoFocus
              />
              <TextField
                label={activeKind === "shelfs" ? "Posisi lemari" : `Deskripsi ${itemLabel[activeKind]}`}
                hint={activeKind === "shelfs" ? undefined : "(Opsional)"}
                value={detail}
                onChangeText={setDetail}
                placeholder={activeKind === "shelfs" ? "Masukkan posisi lemari" : `Masukkan deskripsi ${itemLabel[activeKind]}`}
                required={activeKind === "shelfs"}
                maxLength={500}
                multiline={activeKind !== "shelfs"}
                style={activeKind !== "shelfs" ? appStyles.inputArea : undefined}
              />
              <PrimaryButton
                title={selectedId ? "Simpan perubahan" : `Tambah ${itemLabel[activeKind]}`}
                onPress={() => void save()}
                loading={saving}
              />
              <PrimaryButton title="Batal" variant="secondary" onPress={closeForm} disabled={saving} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Page>
  );
};

export default MetadataPage;
