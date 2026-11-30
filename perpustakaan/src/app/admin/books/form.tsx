import { deleteBookCover, listReferences, saveBook, uploadBookCover } from "@/features/admin/admin-service";
import type { BookInput, ReferenceItem, ReferenceKind } from "@/features/admin/admin-service";
import { PickerField } from "@/components/admin/PickerField";
import type { PickerOption } from "@/components/admin/PickerField";
import { ErrorState, LoadingState, Notice, useFeedback } from "@/components/Feedback";
import { Page } from "@/components/Page";
import { PrimaryButton } from "@/components/PrimaryButton";
import { TextField } from "@/components/TextField";
import { appStyles } from "@/constants/app-styles";
import { palette } from "@/constants/theme";
import { getBook, type BookWithRelations } from "@/features/user/book-service";
import { getErrorMessage } from "@/lib/error-message";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

type References = Record<ReferenceKind, ReferenceItem[]>;
const emptyReferences: References = { categories: [], authors: [], publishers: [], shelfs: [] };

const optionsFor = (items: ReferenceItem[]): PickerOption[] =>
  items.map((item) => ({
    value: item.id,
    label: item.detail ? `${item.name} · ${item.detail}` : item.name,
  }));

const secureImageUrl = (value: string) => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

const BookFormPage = () => {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [book, setBook] = useState<BookWithRelations | null>(null);
  const [references, setReferences] = useState<References>(emptyReferences);
  const [name, setName] = useState("");
  const [isbn, setIsbn] = useState("");
  const [stock, setStock] = useState("0");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [pickedImage, setPickedImage] = useState<{ uri: string; mimeType: string } | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [authorId, setAuthorId] = useState("");
  const [publisherId, setPublisherId] = useState("");
  const [shelfId, setShelfId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { showFeedback } = useFeedback();
  const closeForm = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/admin/books");
  };

  const load = useCallback(async () => {
    try {
      const [categories, authors, publishers, shelfs, existing] = await Promise.all([
        listReferences("categories"),
        listReferences("authors"),
        listReferences("publishers"),
        listReferences("shelfs"),
        id ? getBook(id) : Promise.resolve(null),
      ]);
      setReferences({ categories, authors, publishers, shelfs });
      if (existing) {
        setBook(existing);
        setName(existing.book_name);
        setIsbn(existing.book_isbn.trim());
        setStock(String(existing.book_stock));
        setDescription(existing.book_description);
        setImage(existing.book_img);
        setCategoryId(existing.book_category_id ?? "");
        setAuthorId(existing.book_author_id ?? "");
        setPublisherId(existing.book_publisher_id ?? "");
        setShelfId(existing.book_shelf_id ?? "");
      }
    } catch {
      setError("Form buku tidak dapat dimuat. Periksa tabel kategori, penulis, penerbit, dan rak.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const submit = async () => {
    const stockNumber = Number(stock);
    if (!name.trim() || name.trim().length > 160) {
      showFeedback({
        variant: "error",
        title: "Judul belum valid",
        message: "Judul wajib diisi dan maksimal 160 karakter.",
      });
      return;
    }
    if (!isbn.trim() || isbn.trim().length > 20) {
      showFeedback({
        variant: "error",
        title: "ISBN belum valid",
        message: "ISBN wajib diisi dan maksimal 20 karakter.",
      });
      return;
    }
    if (!Number.isSafeInteger(stockNumber) || stockNumber < 0 || stockNumber > 100000) {
      showFeedback({
        variant: "error",
        title: "Stok belum valid",
        message: "Stok harus berupa bilangan bulat 0–100000.",
      });
      return;
    }
    if (!description.trim() || description.trim().length > 2000) {
      showFeedback({
        variant: "error",
        title: "Deskripsi belum valid",
        message: "Deskripsi wajib diisi dan maksimal 2000 karakter.",
      });
      return;
    }
    if (!pickedImage && !secureImageUrl(image.trim())) {
      showFeedback({
        variant: "error",
        title: "Sampul buku belum dipilih",
        message: "Pilih gambar sampul dari perangkat Anda.",
      });
      return;
    }

    const input: BookInput = {
      book_name: name.trim(),
      book_isbn: isbn.trim(),
      book_stock: stockNumber,
      book_description: description.trim(),
      book_img: image.trim(),
      book_category_id: categoryId || null,
      book_author_id: authorId || null,
      book_publisher_id: publisherId || null,
      book_shelf_id: shelfId || null,
    };

    setSaving(true);
    let uploadedCoverPath: string | null = null;
    try {
      if (pickedImage) {
        const uploaded = await uploadBookCover(pickedImage.uri, pickedImage.mimeType);
        uploadedCoverPath = uploaded.path;
        input.book_img = uploaded.publicUrl;
      }
      await saveBook(input, book?.book_id);
      closeForm();
      showFeedback({
        variant: "success",
        title: book ? "Buku diperbarui" : "Buku ditambahkan",
        message: "Perubahan buku berhasil disimpan.",
      });
    } catch (cause) {
      if (uploadedCoverPath) {
        try {
          await deleteBookCover(uploadedCoverPath);
        } catch {
          // Keep the original save error visible if cleanup also fails.
        }
      }
      showFeedback({
        variant: "error",
        title: "Buku gagal disimpan",
        message: getErrorMessage(cause, "Periksa kembali data lalu coba lagi."),
      });
    } finally {
      setSaving(false);
    }
  };

  const pickCover = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [2, 3],
        quality: 0.8,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      setPickedImage({ uri: asset.uri, mimeType: asset.mimeType ?? "image/jpeg" });
      setError("");
    } catch (cause) {
      showFeedback({
        variant: "error",
        title: "Gambar tidak dapat dibuka",
        message: getErrorMessage(cause, "Coba pilih gambar lain dari perangkat."),
      });
    }
  };

  if (loading) return <LoadingState />;
  if (error && !references.categories.length && !references.authors.length && !references.publishers.length && !references.shelfs.length) {
    return <ErrorState message={error} onRetry={() => void load()} />;
  }

  return (
    <Page>
      <View style={[appStyles.sectionRow, { alignItems: "flex-start" }]}>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={appStyles.title}>{book ? "Ubah buku" : "Tambah buku"}</Text>
          <Text style={appStyles.subtitle}>Lengkapi informasi koleksi perpustakaan.</Text>
        </View>
        <Pressable
          onPress={closeForm}
          accessibilityRole="button"
          accessibilityLabel="Tutup form buku"
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 14,
            backgroundColor: pressed ? palette.surfaceAlt : "transparent",
          })}
        >
          <Ionicons name="close" size={23} color={palette.textMuted} />
        </Pressable>
      </View>
      {error ? <Notice error message={error} /> : null}
      <TextField label="Judul buku" placeholder="Masukkan judul buku" value={name} onChangeText={setName} maxLength={160} required />
      <TextField label="ISBN" placeholder="Masukkan ISBN buku" value={isbn} onChangeText={setIsbn} maxLength={20} autoCapitalize="characters" required />
      <TextField
        label="Stok"
        value={stock}
        onChangeText={(value) => setStock(value.replace(/[^\d]/g, ""))}
        keyboardType="number-pad"
        placeholder="Masukkan jumlah stok"
        maxLength={6}
        required
      />
      <PickerField label="Kategori" placeholder="Pilih kategori" value={categoryId} options={optionsFor(references.categories)} onChange={setCategoryId} allowEmpty />
      <PickerField label="Penulis" placeholder="Pilih penulis" value={authorId} options={optionsFor(references.authors)} onChange={setAuthorId} allowEmpty />
      <PickerField label="Penerbit" placeholder="Pilih penerbit" value={publisherId} options={optionsFor(references.publishers)} onChange={setPublisherId} allowEmpty />
      <PickerField label="Lemari" placeholder="Pilih lemari" value={shelfId} options={optionsFor(references.shelfs)} onChange={setShelfId} allowEmpty />
      <TextField
        label="Deskripsi"
        placeholder="Masukkan deskripsi buku"
        value={description}
        onChangeText={setDescription}
        multiline
        maxLength={2000}
        style={appStyles.inputArea}
        required
      />
      <View style={{ gap: 9 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <Text style={appStyles.label}>Sampul buku</Text>
          {!pickedImage && !image ? <Text style={{ color: palette.danger, fontWeight: "800" }}>*</Text> : null}
        </View>
        <Pressable
          onPress={() => void pickCover()}
          accessibilityRole="button"
          accessibilityLabel="Pilih gambar sampul buku dari perangkat"
          style={({ pressed }) => ({
            minHeight: 48,
            paddingHorizontal: 14,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 9,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: palette.border,
            backgroundColor: pressed ? palette.surfaceAlt : palette.surface,
          })}
        >
          <Ionicons name="image-outline" size={20} color={palette.primary} />
          <Text style={{ color: palette.primary, fontWeight: "700" }}>
            Pilih gambar
          </Text>
        </Pressable>
        {pickedImage || image ? (
          <Image
            source={{ uri: pickedImage?.uri ?? image }}
            style={{ width: 104, height: 148, borderRadius: 12, backgroundColor: palette.surfaceAlt }}
            contentFit="cover"
          />
        ) : null}
        <Text style={appStyles.muted}>Format gambar didukung · Maksimal 8 MB</Text>
      </View>
      <PrimaryButton
        title={book ? "Simpan perubahan" : "Simpan buku"}
        onPress={() => void submit()}
        loading={saving}
      />
    </Page>
  );
};

export default BookFormPage;
