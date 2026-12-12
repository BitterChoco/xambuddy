import { StyleSheet } from "react-native";

export const pixelScreenStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#070e24"
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(2, 7, 24, 0.68)",
  },
  page: {
    flex: 1,
    alignSelf: "center",
    marginTop: -6,
    marginHorizontal: 12,
    paddingBottom: 6,
    justifyContent: "center",
  },
  header: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: -15,
  },
  backButton: {
    minWidth: 40,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  titleGroup: {
    flexGrow: 0,
    flexShrink: 1,
    minHeight: 40,
    position: "relative",
    justifyContent: "center",
    paddingLeft: 16,
    paddingTop: 4,
    paddingRight: 90,
  },
  title: {
    color: "#f5f7ff",
    fontSize: 14,
    textShadowColor: "rgba(0,0,0,0.75)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5,
  },
  card: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
    borderRadius: 50,
    backgroundColor: "rgba(7, 14, 36, 0.96)",
    paddingHorizontal: 30,
    paddingTop: 15,
    paddingBottom: 20,
  },
  tabs: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    borderBottomColor: "rgba(126, 151, 220, 0.25)",
    marginLeft: "5%",
    marginBottom: -10,
  },
  tab: {
    minHeight: 30,
    position: "relative",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  tabText: {
    color: "#c0c9e2",
    fontSize: 8,
    textAlign: "center",
    paddingTop: 5,
  },
  selectedTabText: {
    color: "#fff2ad",
  },
  activeTab: { borderBottomColor: "transparent" },
  content: {
    flexGrow: 1,
    justifyContent: "center",
  },
});
