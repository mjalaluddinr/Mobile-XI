import { StyleSheet, useWindowDimensions, View } from "react-native";

const IndexPage = () => {
  const { width } = useWindowDimensions();
  const kolom = width > 600 ? 3 : 2;
  const lebarItem = `${100 / kolom - 4}%` as const;

  return (
    <View style={styles.grid}>
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <View key={n} style={[styles.item, { width: lebarItem }]} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 8 },
  item: { height: 80, backgroundColor: "teal", borderRadius: 12 },
});

export default IndexPage;