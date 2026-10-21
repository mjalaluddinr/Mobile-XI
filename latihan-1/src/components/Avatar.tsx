import { Image } from 'expo-image';
import { StyleSheet, Text, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';

const COLORS = ['#00A884', '#53BDEB', '#E542A3', '#FDA32B', '#7F66FF', '#009DE2', '#EA0038', '#4FC3F7'];

type Props = {
  name: string;
  image?: ImageSourcePropType;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p.charAt(0).toUpperCase()).join('');
};

const Avatar = ({ name, image, size = 52, color, style }: Props) => {
  const bg = color ?? COLORS[name.charCodeAt(0) % COLORS.length];

  if (image) {
    return <Image source={image} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" transition={150} />;
  }

  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }, style]}>
      <Text style={{ color: '#fff', fontSize: size * 0.36, fontWeight: '600' }}>{getInitials(name)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default Avatar;
