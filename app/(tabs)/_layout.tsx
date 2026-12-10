import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { useI18n } from '../../lib/i18n';
import { useTheme } from '../../lib/theme';

type IoniconName = keyof typeof Ionicons.glyphMap;

function TabIcon({
  activeName,
  inactiveName,
  focused,
  indicatorColor,
  activeColor,
  inactiveColor,
}: {
  activeName: IoniconName;
  inactiveName: IoniconName;
  focused: boolean;
  indicatorColor: string;
  activeColor: string;
  inactiveColor: string;
}) {
  return (
    <View style={[styles.iconWrap, focused ? { backgroundColor: indicatorColor } : null]}>
      <Ionicons
        name={focused ? activeName : inactiveName}
        size={22}
        color={focused ? activeColor : inactiveColor}
      />
    </View>
  );
}

export default function TabsLayout() {
  const { unreadMessages } = useAuth();
  const { t } = useI18n();
  const { colors, fontFamily, shadows } = useTheme();
  const insets = useSafeAreaInsets();

  const makeIcon =
    (activeName: IoniconName, inactiveName: IoniconName) =>
      ({ focused }: { focused: boolean }) =>
      (
        <TabIcon
          activeName={activeName}
          inactiveName={inactiveName}
          focused={focused}
          indicatorColor="#98E8DE"
          activeColor={colors.primaryDark}
          inactiveColor={colors.tabInactive}
        />
      );

  return (
    <Tabs
      screenOptions={{
        sceneStyle: { backgroundColor: 'transparent' },
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarAllowFontScaling: false,
        tabBarItemStyle: {
          paddingHorizontal: 0,
          minWidth: 0,
          flex: 1,
        },
        tabBarIconStyle: {
          width: 48,
          height: 30,
          marginTop: 2,
        },
        tabBarLabelStyle: {
          fontFamily: fontFamily.bold,
          fontSize: 10,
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
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: makeIcon('home', 'home-outline'),
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: t('tabs.jobs'),
          tabBarIcon: makeIcon('search', 'search-outline'),
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          title: t('tabs.saved'),
          headerShown: false,
          tabBarIcon: makeIcon('bookmark', 'bookmark-outline'),
        }}
      />
      <Tabs.Screen
        name="applications"
        options={{
          title: 'Applications',
          tabBarLabel: 'Applications',
          tabBarLabelStyle: {
            fontFamily: fontFamily.bold,
            fontSize: 9,
            lineHeight: 13,
            marginTop: 2,
            marginBottom: 4,
            letterSpacing: -0.3,
          },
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
});
