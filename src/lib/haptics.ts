import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * A light tick for a selection change (tabs, filter chips, theme choice).
 * Silent on web, and when the device has no haptic engine or the student turned it off.
 */
export function selectionFeedback() {
	if (Platform.OS === 'web') return;
	void Haptics.selectionAsync().catch(() => {});
}
