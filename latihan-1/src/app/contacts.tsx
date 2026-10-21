import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '@/components/Avatar';
import { chats, contacts } from '@/data/mock';

const actionRows = [
  { id: 'group', label: 'New group', icon: 'account-group' as const },
  { id: 'contact', label: 'New contact', icon: 'account-plus' as const },
  { id: 'community', label: 'New community', icon: 'account-multiple' as const },
];

const ContactsScreen = () => {
  const insets = useSafeAreaInsets();

  const openChat = (id: string) => {
    if (!chats.some((c) => c.id === id)) return;
    router.push({ pathname: '/chat/[id]', params: { id } });
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={{ marginRight: 12 }}>
          <Ionicons name="arrow-back" size={24} color="#111b21" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Select contact</Text>
          <Text style={styles.headerSub}>{contacts.length} contacts</Text>
        </View>
        <Ionicons name="search" size={22} color="#111b21" style={{ marginRight: 18 }} />
        <Ionicons name="ellipsis-vertical" size={20} color="#111b21" />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        {actionRows.map((row) => (
          <Pressable key={row.id} android_ripple={{ color: '#f0f2f5' }} style={styles.row}>
            <View style={styles.actionAvatar}>
              <MaterialCommunityIcons name={row.icon} size={26} color="#fff" />
            </View>
            <Text style={styles.actionLabel}>{row.label}</Text>
          </Pressable>
        ))}

        <Text style={styles.sectionTitle}>Contacts on WhatsApp</Text>

        {contacts.map((contact) => (
          <Pressable
            key={contact.id}
            android_ripple={{ color: '#f0f2f5' }}
            style={styles.row}
            onPress={() => openChat(contact.id)}
          >
            <Avatar name={contact.name} color={contact.color} size={50} />
            <View style={styles.contactBody}>
              <Text style={styles.contactName}>{contact.name}</Text>
              <Text style={styles.contactSub}>{contact.subtitle}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e9edef',
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#111b21' },
  headerSub: { fontSize: 13, color: '#667781', marginTop: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 16,
  },
  actionAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#25d366',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { fontSize: 16.5, fontWeight: '700', color: '#111b21' },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#667781',
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 6,
    backgroundColor: '#f5f6f6',
  },
  contactBody: {
    flex: 1,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e9edef',
    paddingBottom: 12,
  },
  contactName: { fontSize: 16.5, fontWeight: '600', color: '#111b21' },
  contactSub: { fontSize: 13.5, color: '#667781', marginTop: 2 },
});

export default ContactsScreen;
