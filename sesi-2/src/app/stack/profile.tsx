import ThemedButton from "@/components/ThemedButton";
import { styles } from "@/constants/input-styles";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";


const ProfilePage = () => {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text>Halaman Form</Text>
      <ThemedButton
        title="Go to Form"
        onPress={() => router.push("/stack/form")}
      />
    </View>
  );
};


export default ProfilePage;