/**
 * Fallback screen shown for unknown routes.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { Compass, Home } from 'lucide-react-native';
import { AppText, Button, Page } from '@/components/ui';
import { colors, font, radius } from '@/constants/theme';

export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <Page header={<View style={{ height: 12 }} />}>
      <View style={styles.wrap}>
        <View style={styles.icon}>
          <Compass size={30} color={colors.primaryDark} />
        </View>
        <AppText variant="h1" style={{ marginTop: 18, textAlign: 'center' }}>
          Page not found
        </AppText>
        <AppText variant="body" color={colors.muted} style={{ textAlign: 'center', marginTop: 8, maxWidth: 300 }}>
          This screen has moved or never existed. Head back to your studio to keep creating.
        </AppText>
        <Button
          label="Back to home"
          onPress={() => router.replace('/')}
          icon={<Home size={17} color={colors.white} />}
          fullWidth={false}
          style={{ marginTop: 22, alignSelf: 'center', minWidth: 220 }}
        />
        <Link href="/welcome" style={styles.link}>
          <AppText variant="label" color={colors.primaryDark}>
            Go to welcome screen
          </AppText>
        </Link>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  icon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: {
    marginTop: 14,
    paddingVertical: 10,
    fontFamily: font.semibold,
    borderRadius: radius.sm,
  },
});
