import ThemedButton from "@/components/ThemedButton";
import { styles } from "@/constants/input-styles";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";

const ContactPage = () => {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text>Halaman Contact</Text>
      <ThemedButton
        title="Go to Profile"
        onPress={() => router.push("/stack/profile")}
      />
    </View>
  );
};

export default ContactPage;