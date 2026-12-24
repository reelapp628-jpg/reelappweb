/**
 * Bottom tab navigator for the business app (Home, Explore, Bookings, Profile).
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, Compass, Home, UserRound } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { colors, font } from '@/constants/theme';

const icons = {
  home: Home,
  explore: Compass,
  bookings: CalendarDays,
  profile: UserRound,
} as const;

const labels = {
  home: 'Home',
  explore: 'Explore',
  bookings: 'Bookings',
  profile: 'Profile',
} as const;

function BottomNav({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { notifications } = useApp();
  const unreadNotifications = notifications.filter((item) => !item.read).length;

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const Icon = icons[route.name as keyof typeof icons] ?? Home;
        const label = labels[route.name as keyof typeof labels] ?? route.name;
        const badge = route.name === 'profile' ? unreadNotifications : 0;
        const onPress = () => {
          if (!isFocused) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            style={({ pressed }) => [styles.tab, pressed && { opacity: 0.65 }]}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={label}
          >
            <View style={[styles.iconWrap, isFocused && styles.iconWrapActive]}>
              <Icon
                size={20}
                color={isFocused ? colors.primary : colors.muted}
                strokeWidth={isFocused ? 2.4 : 1.9}
                fill={isFocused && route.name === 'bookings' ? 'transparent' : 'transparent'}
              />
              {badge > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, isFocused && styles.labelActive]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <BottomNav {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: colors.white },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
      <Tabs.Screen name="bookings" options={{ title: 'My Bookings' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
    paddingTop: 7,
    paddingHorizontal: 4,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
  iconWrap: {
    width: 46,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: { backgroundColor: colors.primarySoft },
  label: {
    fontFamily: font.medium,
    fontSize: 9,
    color: colors.muted,
    marginTop: 3,
    letterSpacing: -0.1,
  },
  labelActive: { fontFamily: font.bold, color: colors.primary },
  badge: {
    position: 'absolute',
    top: 0,
    right: 7,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  badgeText: { fontFamily: font.bold, fontSize: 7.5, color: colors.white },
});
