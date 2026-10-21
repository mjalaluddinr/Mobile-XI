import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '@/components/Avatar';
import { chats, type Message } from '@/data/mock';

const MAX_MESSAGE_LENGTH = 4096;

const formatTime = (d: Date) => {
  const hh = `${d.getHours()}`.padStart(2, '0');
  const mm = `${d.getMinutes()}`.padStart(2, '0');
  return `${hh}.${mm}`;
};

const ChatScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const chat = chats.find((c) => c.id === id) ?? chats[0];

  const [messages, setMessages] = useState<Message[]>(chat.messages);
  const [text, setText] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  const replyTimers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(
    () => () => {
      replyTimers.current.forEach(clearTimeout);
    },
    [],
  );

  const send = () => {
    const value = text.trim();
    if (!value || value.length > MAX_MESSAGE_LENGTH) return;
    const newMessage: Message = {
      id: `${Date.now()}`,
      text: value,
      time: formatTime(new Date()),
      from: 'me',
      read: false,
    };
    setMessages((prev) => [...prev, newMessage]);
    setText('');
    setIsReplying(true);

    const replyTimer = setTimeout(() => {
      replyTimers.current.delete(replyTimer);
      const reply: Message = {
        id: `${Date.now()}-reply`,
        text: 'Oke, aku paham. Nanti aku kabari lagi ya 😊',
        time: formatTime(new Date()),
        from: 'them',
      };
      setMessages((previous) => [
        ...previous.map((message) =>
          message.id === newMessage.id ? { ...message, read: true } : message,
        ),
        reply,
      ]);
      setIsReplying(replyTimers.current.size > 0);
    }, 900);
    replyTimers.current.add(replyTimer);
  };

  const renderItem = ({ item }: { item: Message }) => {
    const mine = item.from === 'me';
    return (
      <View style={[styles.bubbleRow, mine ? styles.rowRight : styles.rowLeft]}>
        <View style={[styles.bubble, mine ? styles.bubbleOut : styles.bubbleIn]}>
          {/* ASVS 1.2.1: render message input as plain text, never as markup. */}
          <Text style={styles.bubbleText}>{item.text}</Text>
          <View style={styles.meta}>
            <Text style={styles.metaTime}>{item.time}</Text>
            {mine && (
              <Ionicons
                name="checkmark-done"
                size={15}
                color={item.read ? '#53bdeb' : '#8696a0'}
                style={{ marginLeft: 3 }}
              />
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={{ marginRight: 8 }}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </Pressable>
        <Avatar name={chat.name} color={chat.color} size={40} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.headerName} numberOfLines={1}>
            {chat.name}
          </Text>
          <Text style={styles.headerSub}>
            {isReplying
              ? 'mengetik...'
              : chat.online ?? (chat.isGroup ? 'Ketuk untuk info grup' : 'last seen today at 09.42')}
          </Text>
        </View>
        <Ionicons name="videocam-outline" size={24} color="#fff" style={{ marginLeft: 16 }} />
        <Ionicons name="call-outline" size={22} color="#fff" style={{ marginLeft: 18 }} />
        <Ionicons name="ellipsis-vertical" size={20} color="#fff" style={{ marginLeft: 18 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListHeaderComponent={
            <View style={styles.datePill}>
              <Text style={styles.dateText}>Today</Text>
            </View>
          }
        />

        <View style={[styles.inputBar, { paddingBottom: insets.bottom + 8 }]}>
          <View style={styles.inputPill}>
            <Ionicons name="happy-outline" size={22} color="#54656f" />
            <TextInput
              value={text}
              onChangeText={setText}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Message"
              placeholderTextColor="#8696a0"
              style={styles.input}
              multiline
            />
            <Ionicons name="attach" size={22} color="#54656f" style={{ marginHorizontal: 6 }} />
            <Ionicons name="camera-outline" size={22} color="#54656f" />
          </View>
          <Pressable style={styles.micBtn} onPress={send} android_ripple={{ color: '#ffffff55', borderless: true }}>
            <Ionicons name={text.trim() ? 'send' : 'mic'} size={20} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#efe7de' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#008069',
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  headerName: { color: '#fff', fontSize: 16.5, fontWeight: '700' },
  headerSub: { color: '#ffffffcc', fontSize: 12.5, marginTop: 2 },
  listContent: { paddingHorizontal: 10, paddingTop: 12, paddingBottom: 14 },
  datePill: {
    alignSelf: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  dateText: { fontSize: 12, color: '#54656f', fontWeight: '600' },
  bubbleRow: { flexDirection: 'row', marginBottom: 6 },
  rowLeft: { justifyContent: 'flex-start' },
  rowRight: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '80%',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingTop: 7,
    paddingBottom: 5,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 1,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  bubbleIn: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 0,
  },
  bubbleOut: {
    backgroundColor: '#d9fdd3',
    borderTopRightRadius: 0,
  },
  bubbleText: { fontSize: 15.5, color: '#111b21', lineHeight: 21 },
  meta: { flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', marginTop: 2 },
  metaTime: { fontSize: 11, color: '#667781' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingTop: 8,
    gap: 8,
    backgroundColor: 'transparent',
  },
  inputPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 9 : 4,
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#111b21',
    maxHeight: 110,
    padding: 0,
    borderWidth: 0,
    borderColor: 'transparent',
    outlineStyle: 'none' as unknown as 'solid',
  },
  micBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#008069',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ChatScreen;
