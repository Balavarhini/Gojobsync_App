import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { ColorValue, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDrawer } from '../../components/AppDrawer';
import { useAuth } from '../../lib/auth';
import { useI18n } from '../../lib/i18n';
import { useTheme } from '../../lib/theme';

type IoniconName = keyof typeof Ionicons.glyphMap;

function TabIcon({
  activeName,
  inactiveName,
  color,
  size,
  focused,
  indicatorColor,
}: {
  activeName: IoniconName;
  inactiveName: IoniconName;
  color: ColorValue;
  size: number;
  focused: boolean;
  indicatorColor: string;
}) {
  return (
    <View style={styles.iconWrap}>
      {focused ? (
        <View style={[styles.indicator, { backgroundColor: indicatorColor }]} />
      ) : null}
      <Ionicons
        name={focused ? activeName : inactiveName}
        size={size}
        color={typeof color === 'string' ? color : undefined}
      />
    </View>
  );
}

export default function TabsLayout() {
  const drawer = useDrawer();
  const { unreadMessages } = useAuth();
  const { t } = useI18n();
  const { colors, brand, fontFamily, shadows } = useTheme();
  const insets = useSafeAreaInsets();

  const makeIcon =
    (activeName: IoniconName, inactiveName: IoniconName) =>
    ({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) =>
      (
        <TabIcon
          activeName={activeName}
          inactiveName={inactiveName}
          color={color}
          size={size}
          focused={focused}
          indicatorColor={colors.tabActive}
        />
      );

  return (
    <Tabs
      screenOptions={{
        sceneStyle: { backgroundColor: 'transparent' },
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarLabelStyle: {
          fontFamily: fontFamily.semibold,
          fontSize: 11,
          marginBottom: 4,
        },
        tabBarStyle: [
          shadows.elevated,
          {
            backgroundColor: colors.tabBar,
            borderTopWidth: 1,
            borderTopColor: colors.tabBorder,
            height: 60 + insets.bottom,
            paddingBottom: insets.bottom,
            paddingTop: 4,
          },
        ],
        headerStyle: { backgroundColor: colors.tabBar },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          fontFamily: fontFamily.extrabold,
          fontSize: 19,
          color: colors.textPrimary,
        },
        headerShadowVisible: false,
        headerLeft: () => (
          <Pressable
            onPress={drawer.open}
            hitSlop={8}
            style={styles.menuHeaderBtn}
            accessibilityLabel="Open navigation menu"
          >
            <Ionicons name="menu" size={24} color={colors.textPrimary} />
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.jobs'),
          headerShown: false,
          tabBarIcon: makeIcon('search', 'search-outline'),
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: t('tabs.saved'),
          tabBarIcon: makeIcon('bookmark', 'bookmark-outline'),
        }}
      />
      <Tabs.Screen
        name="applications"
        options={{
          title: t('tabs.applications'),
          tabBarIcon: makeIcon('document-text', 'document-text-outline'),
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
          href: null,
          tabBarBadge: unreadMessages > 0 ? unreadMessages : undefined,
          tabBarIcon: makeIcon('chatbubbles', 'chatbubbles-outline'),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          headerShown: false,
          tabBarIcon: makeIcon('person', 'person-outline'),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    width: 44,
  },
  indicator: {
    position: 'absolute',
    top: -4,
    width: 24,
    height: 3,
    borderRadius: 999,
  },
  menuHeaderBtn: {
    width: 44,
    height: 44,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
