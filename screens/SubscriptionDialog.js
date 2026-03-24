import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import React, { useEffect } from "react";
import { Dimensions, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Circle, Svg } from "react-native-svg";

const { width: W } = Dimensions.get("window");

// ─── DUMMY DATA ──────────────────────────────────────────────────
const DUMMY_FEATURES = [
  { id: 1, icon: "🎯", title: "Instant Job Posting", sub: "Reach 10k+ verified workers." },
  { id: 2, icon: "💎", title: "Featured Listings", sub: "Stay at the top of the feed." },
  { id: 3, icon: "🛡️", title: "Verified Badges", sub: "Build trust with applicants." },
];

export default function SubscriptionDialog({ visible, onClose }) {
  const rotation = useSharedValue(0);
  const scale = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      // Trigger Haptic Feedback on open
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      scale.value = withSpring(1, { damping: 12, stiffness: 100 });
      rotation.value = withRepeat(
        withTiming(360, { duration: 5000, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      scale.value = 0;
    }
  }, [visible]);

  // ─── ANIMATED STYLES ───────────────────────────────────────────
  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: interpolate(scale.value, [0, 1], [0, 1]),
  }));

  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  // Safe helper to render features
  const renderFeatures = () => {
    return (DUMMY_FEATURES || []).map((item) => (
      <View key={item.id} style={styles.featureItem}>
        <View style={styles.iconWrapper}><Text>{item.icon}</Text></View>
        <View>
          <Text style={styles.featureTitle}>{item.title}</Text>
          <Text style={styles.featureSub}>{item.sub}</Text>
        </View>
      </View>
    ));
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        {/* Background Dimmer */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose}>
          <LinearGradient 
            colors={["rgba(0,0,0,0.85)", "rgba(10,10,25,0.95)"]} 
            style={StyleSheet.absoluteFill} 
          />
        </Pressable>
        
        <Animated.View style={[styles.card, animatedCardStyle]}>
          
          {/* Floating Icon Section */}
          <View style={styles.iconPositioner}>
            <Animated.View style={[styles.glowRing, glowStyle]}>
              <Svg height="120" width="120" viewBox="0 0 100 100">
                <Circle
                  cx="50"
                  cy="50"
                  r="45"
                  stroke="rgba(255, 215, 0, 0.3)"
                  strokeWidth="2"
                  fill="none"
                  strokeDasharray="15, 12"
                />
              </Svg>
            </Animated.View>
            <View style={styles.crownCircle}>
              <Text style={{ fontSize: 40 }}>👑</Text>
            </View>
          </View>

          {/* Premium Header */}
          <LinearGradient
            colors={["#000000", "#1e1b4b"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
          >
            <Text style={styles.premiumLabel}>PRO PLAN</Text>
            <Text style={styles.headerTitle}>Unlock the Power</Text>
          </LinearGradient>

          {/* Card Body */}
          <View style={styles.content}>
            <Text style={styles.description}>
              Take your hiring to the next level with our professional suite of tools.
            </Text>

            <View style={styles.featureList}>
              {renderFeatures()}
            </View>

            {/* Main Action Button */}
            <TouchableOpacity 
              activeOpacity={0.9} 
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                // Add Navigation logic here if needed
              }}
              style={styles.buttonShadow}
            >
              <LinearGradient
                colors={["#4F46E5", "#3730A3"]}
                style={styles.mainButton}
              >
                <Text style={styles.buttonText}>UPGRADE NOW</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={onClose} style={styles.maybeLater}>
              <Text style={styles.maybeLaterText}>MAYBE LATER</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: W * 0.88,
    backgroundColor: "#FFFFFF",
    borderRadius: 35,
    overflow: "visible", // Critical for the floating icon
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 20,
  },
  iconPositioner: {
    position: "absolute",
    top: -55,
    alignSelf: "center",
    zIndex: 100,
  },
  glowRing: {
    width: 110,
    height: 110,
    justifyContent: "center",
    alignItems: "center",
  },
  crownCircle: {
    position: "absolute",
    width: 90,
    height: 90,
    backgroundColor: "#FFF",
    borderRadius: 45,
    top: 10,
    left: 10,
    justifyContent: "center",
    alignItems: "center",
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 25,
    borderTopLeftRadius: 35,
    borderTopRightRadius: 35,
    borderBottomRightRadius: 80,
    alignItems: "center",
  },
  premiumLabel: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 4,
  },
  headerTitle: {
    color: "#FFF",
    fontSize: 22,
    fontWeight: "800",
    marginTop: 4,
  },
  content: {
    padding: 24,
  },
  description: {
    textAlign: "center",
    color: "#64748b",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
  },
  featureList: {
    marginBottom: 20,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  featureTitle: {
    color: "#1e293b",
    fontWeight: "700",
    fontSize: 14,
  },
  featureSub: {
    color: "#94a3b8",
    fontSize: 12,
  },
  buttonShadow: {
    shadowColor: "#4F46E5",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 5,
  },
  mainButton: {
    height: 58,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  maybeLater: {
    marginTop: 20,
    alignItems: "center",
  },
  maybeLaterText: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
});