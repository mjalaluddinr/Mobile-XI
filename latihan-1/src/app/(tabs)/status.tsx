import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '@/components/Avatar';
import { statuses, type StatusUser } from '@/data/mock';

const CARD_W = 150;
const CARD_H = 200;

const StatusCard = ({ user }: { user: StatusUser }) => {
  const item = user.items[0];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Lihat status ${user.name}`}
      style={styles.card}
      onPress={() => router.push({ pathname: '/status/[id]', params: { id: user.id } })}
    >
      {item.image ? (
        <Image source={item.image} style={styles.cardFill} contentFit="cover" transition={150} />
      ) : (
        <View style={[styles.cardFill, { backgroundColor: item.bg ?? '#008069' }]} />
      )}

      {item.text ? (
        <Text style={styles.cardText} numberOfLines={6}>
          {item.text}
        </Text>
      ) : null}

      <View style={styles.cardBottomShade} pointerEvents="none" />

      <View style={[styles.ring, { borderColor: user.seen ? '#8696a0' : '#25d366' }]}>
        <Avatar name={user.name} color={user.color} size={34} />
      </View>

      <Text style={styles.cardName} numberOfLines={2}>
        {user.name}
      </Text>
    </Pressable>
  );
};

const StatusScreen = () => {
  const insets = useSafeAreaInsets();

  const sorted = [...statuses].sort((a, b) => Number(a.seen) - Number(b.seen));

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>Updates</Text>
        <View style={styles.headerIcons}>
          <Ionicons name="search" size={22} color="#111b21" />
          <Ionicons name="ellipsis-vertical" size={20} color="#111b21" />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 90 }}>
        <Text style={styles.sectionTitle}>Status</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cardsRow}
        >
          <Pressable style={styles.addCard}>
            <View style={styles.addAvatarWrap}>
              <View style={styles.addAvatar}>
                <Ionicons name="person" size={30} color="#53bdeb" />
              </View>
              <View style={styles.plusBadge}>
                <Ionicons name="add" size={15} color="#fff" />
              </View>
            </View>
            <Text style={styles.addLabel}>Add status</Text>
          </Pressable>
          {sorted.map((user) => (
            <StatusCard key={user.id} user={user} />
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerTitle: { fontSize: 24, fontWeight: '700', color: '#111b21' },
  headerIcons: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  sectionTitle: { fontSize: 19, fontWeight: '700', color: '#111b21', paddingHorizontal: 16, marginTop: 10 },
  cardsRow: { paddingHorizontal: 16, paddingVertical: 14, gap: 10, alignItems: 'flex-start' },
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#141a1e',
  },
  cardFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  cardText: {
    position: 'absolute',
    top: 50,
    left: 10,
    right: 10,
    color: '#fff',
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
  cardBottomShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 70,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  ring: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  cardName: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  addCard: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#d1d7db',
    backgroundColor: '#f0f2f5',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  addAvatarWrap: { width: 60, height: 60, alignItems: 'center', justifyContent: 'center' },
  addAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#d1e9ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#25d366',
    borderWidth: 2,
    borderColor: '#f0f2f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addLabel: { fontSize: 13.5, fontWeight: '600', color: '#111b21' },
});

export default StatusScreen;
