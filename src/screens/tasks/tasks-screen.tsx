import { BackIcon } from "@/components/ui/back-icon";
import { Text } from "@/components/ui/pixel-font";
import { pixelScreenStyles } from "@/components/ui/pixel-screen-styles";
import { PixelScreenTitle } from "@/components/ui/pixel-screen-title";
import { PixelArtImage, PixelTitleBox } from "@/components/ui/pixel-ui";
import { SoundPressable as Pressable } from "@/components/ui/sound-pressable";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getRemoteAssetSource } from "@/services/assets";

const tasksBackdrop = getRemoteAssetSource("game/functions/background_1.png");
const tasksIcon = getRemoteAssetSource("game/icons/task_1.png");

const taskPreviews = [
  {
    icon: "⚔",
    title: "Into the Wild",
    description: "Complete a match in the arena.",
  },
  {
    icon: "✦",
    title: "Garden Guardian",
    description: "Defeat enemies and protect the garden.",
  },
  {
    icon: "◈",
    title: "Gather Your Rewards",
    description: "Collect helpful items during your adventure.",
  },
];

export default function TasksScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <Image
        source={tasksBackdrop}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        pointerEvents="none"
      />
      <View style={styles.scrim} />
      <View style={[styles.page, StyleSheet.absoluteFill]}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to menu"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <BackIcon />
          </Pressable>
          <PixelTitleBox style={styles.titleGroup}>
            <PixelScreenTitle style={styles.title}>DAILY TASKS</PixelScreenTitle>
          </PixelTitleBox>
        </View>

        <View style={styles.tabs}>
          <View style={[styles.tab, styles.activeTab]}>
            <PixelArtImage
              asset="selectedTab"
              style={StyleSheet.absoluteFill}
            />
            <Text style={[styles.tabText, styles.activeTabText]}>DAILY</Text>
          </View>
          <View style={styles.refreshBadge}>
            <Text style={styles.refreshText}>REFRESHES DAILY</Text>
          </View>
        </View>
        <View style={styles.card}>
          <PixelArtImage
            asset="panelBorder"
            style={StyleSheet.absoluteFill}
          />
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.introCard}>
              <View style={styles.introIconFrame}>
                <Image
                  source={tasksIcon}
                  style={styles.introIcon}
                  contentFit="contain"
                />
              </View>
              <View style={styles.introTextGroup}>
                <View style={styles.previewBadge}>
                  <Text style={styles.previewBadgeText}>
                    MISSION BOARD PREVIEW
                  </Text>
                </View>
                <Text style={styles.introTitle}>A new adventure every day</Text>
                <Text style={styles.introDescription}>
                  Daily task progress and rewards are coming soon. Here’s a
                  preview of the missions you’ll be able to take on.
                </Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>UPCOMING TASKS</Text>
            <View style={styles.taskList}>
              {taskPreviews.map((task) => (
                <View key={task.title} style={styles.taskRow}>
                  <View style={styles.taskIconFrame}>
                    <Text style={styles.taskIcon}>{task.icon}</Text>
                  </View>
                  <View style={styles.taskDetails}>
                    <Text style={styles.taskTitle}>{task.title}</Text>
                    <Text style={styles.taskDescription}>
                      {task.description}
                    </Text>
                  </View>
                  <View style={styles.soonBadge}>
                    <Text style={styles.soonText}>SOON</Text>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: pixelScreenStyles.safeArea,
  scrim: pixelScreenStyles.scrim,
  page: pixelScreenStyles.page,
  header: pixelScreenStyles.header,
  backButton: pixelScreenStyles.backButton,
  titleGroup: pixelScreenStyles.titleGroup,
  title: pixelScreenStyles.title,
  card: pixelScreenStyles.card,
  tabs: pixelScreenStyles.tabs,
  tab: pixelScreenStyles.tab,
  activeTab: pixelScreenStyles.activeTab,
  tabText: pixelScreenStyles.tabText,
  activeTabText: pixelScreenStyles.selectedTabText,
  content: pixelScreenStyles.content,
  refreshBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(163, 230, 53, 0.12)",
  },
  refreshText: {
    color: "#bef264",
    fontSize: 8,
  },
  introCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(163, 230, 53, 0.35)",
    backgroundColor: "rgba(15, 35, 25, 0.94)",
  },
  introIconFrame: {
    width: 64,
    height: 64,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(163, 230, 53, 0.4)",
    backgroundColor: "rgba(163, 230, 53, 0.1)",
  },
  introIcon: { width: 38, height: 38 },
  introTextGroup: { flex: 1 },
  previewBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(163, 230, 53, 0.15)",
  },
  previewBadgeText: {
    color: "#bef264",
    fontSize: 8,
  },
  introTitle: {
    marginTop: 7,
    color: "#f0fdf4",
    fontSize: 18,
  },
  introDescription: {
    marginTop: 4,
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 16,
  },
  sectionTitle: {
    marginBottom: -8,
    color: "#a3e635",
    fontSize: 9,
  },
  taskList: { gap: 8 },
  taskRow: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 10,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "rgba(217, 249, 157, 0.16)",
    backgroundColor: "rgba(5, 18, 14, 0.82)",
  },
  taskIconFrame: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "rgba(163, 230, 53, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(163, 230, 53, 0.28)",
  },
  taskIcon: { color: "#d9f99d", fontSize: 19 },
  taskDetails: { flex: 1 },
  taskTitle: { color: "#f0fdf4", fontSize: 12 },
  taskDescription: { marginTop: 3, color: "#94a3b8", fontSize: 10 },
  soonBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(148, 163, 184, 0.12)",
  },
  soonText: {
    color: "#cbd5e1",
    fontSize: 8,
  },
});

/**
 * Tasks feature screen showing objectives, progress, and claimable rewards.
 */
