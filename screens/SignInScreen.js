// ─────────────────────────────────────────────────────────────────
//  SignInScreen.jsx  — Pure Black Glass Theme
// ─────────────────────────────────────────────────────────────────
import { useSignIn } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  ActivityIndicator, Alert, Dimensions, KeyboardAvoidingView,
  Platform, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import SubscriptionDialog from "./SubscriptionDialog"; //
const { width: W } = Dimensions.get("window");
const T = {
  bg: "#000000", glass: "rgba(255,255,255,0.04)", glassHi: "rgba(255,255,255,0.07)",
  border: "rgba(255,255,255,0.08)", borderFocus: "rgba(255,255,255,0.28)",
  shine: "rgba(255,255,255,0.07)", shineZero: "rgba(255,255,255,0.00)",
  white: "#FFFFFF", white60: "rgba(255,255,255,0.60)", white30: "rgba(255,255,255,0.30)",
  white12: "rgba(255,255,255,0.12)", white06: "rgba(255,255,255,0.06)",
  redText: "#FF453A", redDim: "rgba(255,59,48,0.10)", redBorder: "rgba(255,59,48,0.20)",
};

export default function SignInScreen({ navigation }) {
  const { signIn, setActive, isLoaded } = useSignIn();
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(null);
  const [showSubscription, setShowSubscription] = useState(false); // Add this line

  const handleLogoPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowSubscription(true);
  };
  const onSignInPress = async () => {
    if (!isLoaded) return;
    if (!emailAddress.trim() || !password.trim()) { Alert.alert("Missing Fields", "Please enter your email and password."); return; }
    setLoading(true);
    try {
      const result = await signIn.create({ identifier: emailAddress.trim(), password });
      await setActive({ session: result.createdSessionId });
    } catch (err) {
      Alert.alert("Sign In Failed", err?.errors?.[0]?.message || err?.message || "Sign in failed.");
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Brand */}
          {/* Brand */}
          <View style={s.brand}>
            <TouchableOpacity
              onPress={handleLogoPress}
              activeOpacity={0.7}
              style={s.logoWrap}
            >
              <LinearGradient
                colors={["rgba(255,255,255,0.14)", "rgba(255,255,255,0.04)"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: 22 }]}
              />
              <Ionicons name="trending-up" size={28} color={T.white} />
            </TouchableOpacity>

            <Text style={s.brandName}>CryptoTracker</Text>
            <Text style={s.brandTag}>Professional Trading Platform</Text>
          </View>

          {/* Card */}
          <View style={s.card}>
            <LinearGradient colors={[T.shine, T.shineZero]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 24 }]} pointerEvents="none" />
            <Text style={s.cardTitle}>Welcome Back</Text>
            <Text style={s.cardSub}>Sign in to your account to continue</Text>

            {/* Email */}
            <View style={s.field}>
              <Text style={s.fieldLabel}>Email Address</Text>
              <View style={[s.inputWrap, focused === "email" && s.inputFocused]}>
                <Ionicons name="mail-outline" size={17} color={focused === "email" ? T.white60 : T.white30} style={s.inputIcon} />
                <TextInput autoCapitalize="none" keyboardType="email-address" value={emailAddress}
                  placeholder="you@example.com" placeholderTextColor={T.white30} style={s.input}
                  onChangeText={setEmailAddress} onFocus={() => setFocused("email")} onBlur={() => setFocused(null)} />
              </View>
            </View>

            {/* Password */}
            <View style={s.field}>
              <Text style={s.fieldLabel}>Password</Text>
              <View style={[s.inputWrap, focused === "pass" && s.inputFocused]}>
                <Ionicons name="lock-closed-outline" size={17} color={focused === "pass" ? T.white60 : T.white30} style={s.inputIcon} />
                <TextInput value={password} placeholder="Enter your password" placeholderTextColor={T.white30}
                  style={s.input} secureTextEntry={!showPassword} onChangeText={setPassword}
                  onFocus={() => setFocused("pass")} onBlur={() => setFocused(null)} />
                <TouchableOpacity onPress={() => setShowPassword(v => !v)} style={{ padding: 4 }}>
                  <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={17} color={T.white30} />
                </TouchableOpacity>
              </View>
            </View>

            {/* CTA */}
            <TouchableOpacity onPress={onSignInPress} disabled={loading} activeOpacity={0.85} style={s.ctaWrap}>
              <View style={[s.cta, loading && { backgroundColor: T.glassHi }]}>
                {loading
                  ? <ActivityIndicator size="small" color={T.white60} />
                  : <Text style={s.ctaText}>Sign In</Text>
                }
              </View>
            </TouchableOpacity>

            {/* Divider */}
            <View style={s.divider}>
              <View style={s.divLine} /><Text style={s.divText}>New to CryptoTracker?</Text><View style={s.divLine} />
            </View>

            <TouchableOpacity onPress={() => navigation.navigate("SignUp")} style={s.link} activeOpacity={0.8}>
              <Text style={s.linkText}>Create an Account  <Text style={s.linkArrow}>→</Text></Text>
            </TouchableOpacity>
          </View>

          <Text style={s.footer}>Secured by Clerk Authentication</Text>
        </ScrollView>
      </KeyboardAvoidingView>
      <SubscriptionDialog
        visible={showSubscription}
        onClose={() => setShowSubscription(false)}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.bg },
  scroll: { flexGrow: 1, paddingHorizontal: W * 0.06, paddingBottom: 40 },
  brand: { alignItems: "center", paddingTop: 56, paddingBottom: 44 },
  logoWrap: { width: 70, height: 70, borderRadius: 22, justifyContent: "center", alignItems: "center", marginBottom: 18, borderWidth: 1, borderColor: T.border, overflow: "hidden", backgroundColor: T.glass },
  brandName: { fontSize: 26, fontWeight: "700", color: T.white, letterSpacing: -0.3, marginBottom: 6 },
  brandTag: { fontSize: 13, color: T.white30, fontWeight: "400" },
  card: { backgroundColor: T.glass, borderRadius: 24, borderWidth: 1, borderColor: T.border, paddingHorizontal: 24, paddingVertical: 32, overflow: "hidden" },
  cardTitle: { fontSize: 22, fontWeight: "700", color: T.white, letterSpacing: -0.3, marginBottom: 6 },
  cardSub: { fontSize: 13, color: T.white30, marginBottom: 28, lineHeight: 19 },
  field: { marginBottom: 18 },
  fieldLabel: { fontSize: 11, fontWeight: "600", color: T.white30, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 8 },
  inputWrap: { flexDirection: "row", alignItems: "center", backgroundColor: T.glass, borderRadius: 13, borderWidth: 1, borderColor: T.border, paddingHorizontal: 14, height: 52, overflow: "hidden" },
  inputFocused: { borderColor: T.borderFocus, backgroundColor: T.glassHi },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, color: T.white, fontSize: 15, fontWeight: "400" },
  ctaWrap: { borderRadius: 13, overflow: "hidden", marginTop: 6 },
  cta: { height: 54, borderRadius: 13, backgroundColor: T.white, justifyContent: "center", alignItems: "center" },
  ctaText: { fontSize: 16, fontWeight: "700", color: "#000000", letterSpacing: -0.2 },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: 24, gap: 12 },
  divLine: { flex: 1, height: 1, backgroundColor: T.border },
  divText: { fontSize: 12, color: T.white30, fontWeight: "500" },
  link: { alignItems: "center" },
  linkText: { fontSize: 14, color: T.white60, fontWeight: "500" },
  linkArrow: { color: T.white, fontWeight: "700" },
  footer: { textAlign: "center", color: T.white30, fontSize: 11, marginTop: 24, letterSpacing: 0.3 },
});