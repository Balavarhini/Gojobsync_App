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
  focused,
}: {
  activeName: IoniconName;
  inactiveName: IoniconName;
  color: ColorValue;
  size: number;
  focused: boolean;
  indicatorColor: string;
}) {
  return (
    <View style={[styles.iconWrap, focused ? styles.activePill : null]}>
      <Ionicons
        name={focused ? activeName : inactiveName}
        size={22}
        color={focused ? '#1F3266' : '#8A93A3'}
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
        tabBarActiveTintColor: '#1F3266',
        tabBarInactiveTintColor: '#8A93A3',
        tabBarAllowFontScaling: false,
        tabBarItemStyle: {
          paddingHorizontal: 0,
        },
        tabBarIconStyle: {
          width: 48,
          height: 30,
          marginTop: 2,
        },
        tabBarLabelStyle: {
          fontFamily: fontFamily.bold,
          fontSize: 11,
          lineHeight: 14,
          marginTop: 2,
          marginBottom: 4,
        },
        tabBarStyle: [
          shadows.elevated,
          {
            backgroundColor: colors.tabBar,
            borderTopWidth: 1,
            borderTopColor: colors.tabBorder,
            height: 66 + insets.bottom,
            paddingBottom: insets.bottom,
            paddingTop: 6,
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
          title: 'Home',
          headerShown: false,
          tabBarIcon: makeIcon('home', 'home-outline'),
        }}
      />
      <Tabs.Screen
        name="jobs"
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
    width: 48,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activePill: {
    backgroundColor: '#98E8DE',
  },
  menuHeaderBtn: {
    width: 44,
    height: 44,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
