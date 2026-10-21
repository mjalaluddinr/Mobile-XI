import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '@/components/Avatar';
import { statuses } from '@/data/mock';

const STORY_DURATION = 4500;

const StatusViewerScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const user = statuses.find((s) => s.id === id) ?? statuses[0];

  const [index, setIndex] = useState(0);
  const [barWidth, setBarWidth] = useState(0);
  const [progress] = useState(() => new Animated.Value(0));

  const total = user.items.length;
  const item = user.items[index];

  const goNext = () => {
    if (index + 1 >= total) {
      router.back();
    } else {
      setIndex(index + 1);
    }
  };

  const goPrev = () => {
    if (index > 0) setIndex(index - 1);
  };

  useEffect(() => {
    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: STORY_DURATION,
      useNativeDriver: false,
    });
    anim.start(({ finished }) => {
      if (finished) goNext();
    });
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, total]);

  const gap = 4;
  const segmentWidth = total > 0 && barWidth > 0 ? (barWidth - gap * (total - 1)) / total : 0;

  return (
    <View style={styles.container}>
      {item.image ? (
        <Image source={item.image} style={styles.media} contentFit="cover" transition={120} />
      ) : (
        <View style={[styles.media, { backgroundColor: item.bg ?? '#008069' }]}>
          <Text style={styles.statusText}>{item.text}</Text>
        </View>
      )}
      <View style={styles.topShade} pointerEvents="none" />

      <View style={[styles.progressRow, { marginTop: insets.top + 8 }]} onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}>
        {user.items.map((s, i) => (
          <View key={s.id} style={[styles.progressTrack, { width: segmentWidth, marginRight: i === total - 1 ? 0 : gap }]}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width:
                    i < index
                      ? segmentWidth
                      : i > index
                        ? 0
                        : progress.interpolate({ inputRange: [0, 1], outputRange: [0, segmentWidth] }),
                },
              ]}
            />
          </View>
        ))}
      </View>

      <View style={styles.header}>
        <Avatar name={user.name} color={user.color} size={36} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.time}>{user.time}</Text>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="close" size={28} color="#fff" />
        </Pressable>
      </View>

      <View style={styles.tapZones}>
        <Pressable style={styles.tapLeft} onPress={goPrev} />
        <Pressable style={styles.tapRight} onPress={goNext} />
      </View>

      {!!item.caption && (
        <View style={[styles.captionBox, { paddingBottom: insets.bottom + 16 }]} pointerEvents="none">
          <Text style={styles.caption}>{item.caption}</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  media: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  statusText: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 34,
    paddingHorizontal: 28,
  },
  topShade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  progressRow: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    height: 3,
    alignItems: 'center',
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
  },
  progressFill: {
    height: 3,
    borderRadius: 2,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  name: { color: '#fff', fontSize: 15.5, fontWeight: '700' },
  time: { color: '#ffffffb3', fontSize: 12.5, marginTop: 2 },
  tapZones: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 70,
    bottom: 0,
    flexDirection: 'row',
  },
  tapLeft: { flex: 0.3 },
  tapRight: { flex: 0.7 },
  captionBox: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 40,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  caption: { color: '#fff', fontSize: 16, textAlign: 'center', lineHeight: 22 },
});

export default StatusViewerScreen;
