import { styles } from '@/constants/input-styles';
import React from 'react';
import { ActivityIndicator, GestureResponderEvent, Text, TouchableOpacity } from 'react-native';

interface ThemedButtonProps {
  title: string;
  onPress: (event: GestureResponderEvent) => void;
  loading?: boolean;
}

const ThemedButton: React.FC<ThemedButtonProps> = ({ title, onPress, loading = false }) => {
  return (
    <TouchableOpacity
      style={[styles.button, loading && { opacity: 0.6 }]}
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      {loading ? (
        <ActivityIndicator color="#ffffff" />
      ) : (
        <Text style={styles.buttonText}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

export default ThemedButton;