import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '@/components/Avatar';
import { chats, type Chat } from '@/data/mock';

const ChatListScreen = () => {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const data = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) => c.name.toLowerCase().includes(q) || c.lastMessage.toLowerCase().includes(q),
    );
  }, [query]);

  const renderItem = ({ item }: { item: Chat }) => (
    <Pressable
      android_ripple={{ color: '#f0f2f5' }}
      style={styles.row}
      onPress={() => router.push({ pathname: '/chat/[id]', params: { id: item.id } })}
    >
      <Avatar name={item.name} color={item.color} size={54} />
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={[styles.time, item.unread > 0 && { color: '#008069', fontWeight: '700' }]}>
            {item.time}
          </Text>
        </View>
        <View style={styles.rowBottom}>
          <Text style={[styles.preview, item.unread > 0 && styles.previewUnread]} numberOfLines={1}>
            {item.lastMessage}
          </Text>
          {item.unread > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{item.unread}</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>WhatsApp</Text>
        <View style={styles.headerIcons}>
          <Ionicons name="camera-outline" size={24} color="#fff" />
          <Ionicons name="ellipsis-vertical" size={22} color="#fff" />
        </View>

        <View style={styles.search}>
          <Ionicons name="search" size={18} color="#54656F" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search"
            placeholderTextColor="#54656F"
            style={styles.searchInput}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color="#54656F" />
            </Pressable>
          )}
        </View>
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={{ paddingBottom: 90 }}
        ListEmptyComponent={
          <Text style={styles.empty}>No chats found</Text>
        }
      />

      <Pressable
        style={[styles.fab, { bottom: 20 }]}
        android_ripple={{ color: '#ffffff55', borderless: true }}
        onPress={() => router.push('/contacts')}
      >
        <Ionicons name="chatbox-ellipses-outline" size={26} color="#fff" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    backgroundColor: '#008069',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '700', letterSpacing: 0.3 },
  headerIcons: {
    position: 'absolute',
    right: 16,
    top: 0,
    bottom: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 24,
    paddingHorizontal: 14,
    height: 42,
    marginTop: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111b21',
    padding: 0,
    borderWidth: 0,
    borderColor: 'transparent',
    outlineStyle: 'none' as unknown as 'solid',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#fff',
    gap: 14,
  },
  rowBody: { flex: 1, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#e9edef', paddingBottom: 12 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 16.5, fontWeight: '600', color: '#111b21', flex: 1, marginRight: 8 },
  time: { fontSize: 12, color: '#667781' },
  rowBottom: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  preview: { flex: 1, fontSize: 14, color: '#667781', marginRight: 8 },
  previewUnread: { color: '#111b21', fontWeight: '600' },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#25d366',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  separator: { height: 0 },
  empty: { textAlign: 'center', color: '#667781', marginTop: 40, fontSize: 15 },
  fab: {
    position: 'absolute',
    right: 18,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#008069',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
});

export default ChatListScreen;
