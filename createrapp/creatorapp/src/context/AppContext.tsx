/**
 * Global app state: toasts, dialog and shared UI helpers.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Animated, AppState, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleAlert, CircleCheck, Info } from 'lucide-react-native';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { colors, font, radius, shadow } from '@/constants/theme';
import { AppText } from '@/components/ui';

type ToastTone = 'success' | 'error' | 'info';

interface Counts {
  pendingRequests: number;
  unreadMessages: number;
  unreadNotifications: number;
}

interface AppContextValue {
  counts: Counts;
  refreshCounts: () => Promise<void>;
  toast: (message: string, tone?: ToastTone) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const EMPTY_COUNTS: Counts = { pendingRequests: 0, unreadMessages: 0, unreadNotifications: 0 };

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const insets = useSafeAreaInsets();
  const [counts, setCounts] = useState<Counts>(EMPTY_COUNTS);
  const [message, setMessage] = useState<{ text: string; tone: ToastTone; id: number } | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(-12));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);

  const toast = useCallback(
    (text: string, tone: ToastTone = 'info') => {
      if (timer.current) clearTimeout(timer.current);
      setMessage({ text, tone, id: Date.now() });
      opacity.setValue(0);
      translateY.setValue(-12);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
      timer.current = setTimeout(() => {
        Animated.parallel([
          Animated.timing(opacity, { toValue: 0, duration: 160, useNativeDriver: true }),
          Animated.timing(translateY, { toValue: -8, duration: 160, useNativeDriver: true }),
        ]).start(() => setMessage(null));
      }, 2800);
    },
    [opacity, translateY],
  );

  const refreshCounts = useCallback(async () => {
    if (status !== 'signedIn' || inFlight.current) return;
    inFlight.current = true;
    try {
      const response = await api.get<Counts>('/creator/counts');
      setCounts(response.data);
    } catch {
      // Silent: badge refreshes should never interrupt the user.
    } finally {
      inFlight.current = false;
    }
  }, [status]);

  useEffect(() => {
    if (status !== 'signedIn') return undefined;
    // Defer the first fetch so the effect body itself stays synchronous.
    const kickoff = setTimeout(() => void refreshCounts(), 0);
    const interval = setInterval(() => void refreshCounts(), 45000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshCounts();
    });
    return () => {
      clearTimeout(kickoff);
      clearInterval(interval);
      subscription.remove();
    };
  }, [status, refreshCounts]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const exposedCounts = status === 'signedIn' ? counts : EMPTY_COUNTS;
  const value = useMemo(
    () => ({ counts: exposedCounts, refreshCounts, toast }),
    [exposedCounts, refreshCounts, toast],
  );

  const toneColor = message?.tone === 'error' ? colors.danger : message?.tone === 'success' ? colors.success : colors.ink;

  return (
    <AppContext.Provider value={value}>
      {children}
      {message ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toast,
            {
              top: insets.top + 8,
              opacity,
              transform: [{ translateY }],
              borderColor: `${toneColor}33`,
            },
          ]}
          accessibilityLiveRegion="polite"
        >
          {message.tone === 'error' ? (
            <CircleAlert size={18} color={colors.danger} />
          ) : message.tone === 'success' ? (
            <CircleCheck size={18} color={colors.success} />
          ) : (
            <Info size={18} color={toneColor} />
          )}
          <View style={{ flex: 1 }}>
            <AppText
              variant="label"
              style={{ fontFamily: font.semibold, color: colors.ink, fontSize: 12.5 }}
              numberOfLines={3}
            >
              {message.text}
            </AppText>
          </View>
        </Animated.View>
      ) : null}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used inside AppProvider');
  return context;
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    ...shadow,
    ...(Platform.OS === 'web' ? { maxWidth: 460, alignSelf: 'center' } : null),
  },
});
