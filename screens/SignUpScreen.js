import { useSignUp } from "@clerk/clerk-expo";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  ActivityIndicator, Alert, Dimensions, KeyboardAvoidingView,
  Platform, ScrollView, StyleSheet, Text, TextInput,
  TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: W } = Dimensions.get("window");
const T = {
  bg:"#000000",glass:"rgba(255,255,255,0.04)",glassHi:"rgba(255,255,255,0.07)",
  border:"rgba(255,255,255,0.08)",borderFocus:"rgba(255,255,255,0.28)",
  shine:"rgba(255,255,255,0.07)",shineZero:"rgba(255,255,255,0.00)",
  white:"#FFFFFF",white60:"rgba(255,255,255,0.60)",white30:"rgba(255,255,255,0.30)",
};

export default function SignUpScreen({ navigation }) {
  const { isLoaded, signUp, setActive } = useSignUp();
  const [emailAddress, setEmailAddress]         = useState("");
  const [password, setPassword]                 = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [code, setCode]                         = useState("");
  const [loading, setLoading]                   = useState(false);
  const [showPassword, setShowPassword]         = useState(false);
  const [focused, setFocused]                   = useState(null);

  const onSignUpPress = async () => {
    if (!isLoaded) return;
    if (!emailAddress.trim()||!password.trim()) { Alert.alert("Missing Fields","Please fill in all fields."); return; }
    setLoading(true);
    try {
      await signUp.create({ emailAddress:emailAddress.trim(), password });
      await signUp.prepareEmailAddressVerification({ strategy:"email_code" });
      setPendingVerification(true);
    } catch(err) { Alert.alert("Sign Up Failed",err?.errors?.[0]?.message||err?.message||"Sign up failed."); }
    finally { setLoading(false); }
  };

  const onPressVerify = async () => {
    if (!isLoaded) return;
    if (!code.trim()) { Alert.alert("Missing Code","Please enter the verification code."); return; }
    setLoading(true);
    try {
      const result = await signUp.attemptEmailAddressVerification({ code:code.trim() });
      await setActive({ session:result.createdSessionId });
    } catch(err) { Alert.alert("Verification Failed",err?.errors?.[0]?.message||err?.message||"Verification failed."); }
    finally { setLoading(false); }
  };

  const CardShell = ({ children }) => (
    <View style={s.card}>
      <LinearGradient colors={[T.shine,T.shineZero]} start={{x:0,y:0}} end={{x:0,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:24}]} pointerEvents="none"/>
      {children}
    </View>
  );

  const Field = ({ label, children }) => (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      {children}
    </View>
  );

  // ── Verification ──────────────────────────────────────────────────────────
  if (pendingVerification) {
    return (
      <SafeAreaView style={s.safe}>
        <KeyboardAvoidingView behavior={Platform.OS==="ios"?"padding":"height"} style={{flex:1}}>
          <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <View style={s.brand}>
              <View style={s.logoWrap}>
                <LinearGradient colors={["rgba(255,255,255,0.14)","rgba(255,255,255,0.04)"]} start={{x:0,y:0}} end={{x:0,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:22}]}/>
                <Ionicons name="mail" size={28} color={T.white}/>
              </View>
              <Text style={s.brandName}>Verify Email</Text>
              <Text style={s.brandTag}>Check your inbox for the code</Text>
            </View>
            <CardShell>
              <Text style={s.cardTitle}>Enter Code</Text>
              <Text style={s.cardSub}>
                We sent a 6-digit code to{"\n"}<Text style={{color:T.white60}}>{emailAddress}</Text>
              </Text>
              <Field label="Verification Code">
                <View style={[s.inputWrap, focused==="code"&&s.inputFocused]}>
                  <Ionicons name="key-outline" size={17} color={focused==="code"?T.white60:T.white30} style={s.inputIcon}/>
                  <TextInput value={code} placeholder="6-digit code" placeholderTextColor={T.white30}
                    style={[s.input,{letterSpacing:8,textAlign:"center"}]} onChangeText={setCode}
                    keyboardType="number-pad" maxLength={6}
                    onFocus={()=>setFocused("code")} onBlur={()=>setFocused(null)}/>
                </View>
              </Field>
              <TouchableOpacity onPress={onPressVerify} disabled={loading} activeOpacity={0.85} style={s.ctaWrap}>
                <View style={[s.cta,loading&&{backgroundColor:T.glassHi}]}>
                  {loading?<ActivityIndicator size="small" color={T.white60}/>:<Text style={s.ctaText}>Verify & Sign In</Text>}
                </View>
              </TouchableOpacity>
              <TouchableOpacity onPress={()=>setPendingVerification(false)} style={[s.link,{marginTop:20}]}>
                <Text style={s.linkText}>← Back to Sign Up</Text>
              </TouchableOpacity>
            </CardShell>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ── Sign Up ───────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS==="ios"?"padding":"height"} style={{flex:1}}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={s.brand}>
            <View style={s.logoWrap}>
              <LinearGradient colors={["rgba(255,255,255,0.14)","rgba(255,255,255,0.04)"]} start={{x:0,y:0}} end={{x:0,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:22}]}/>
              <Ionicons name="trending-up" size={28} color={T.white}/>
            </View>
            <Text style={s.brandName}>CryptoTracker</Text>
            <Text style={s.brandTag}>Professional Trading Platform</Text>
          </View>
          <CardShell>
            <Text style={s.cardTitle}>Create Account</Text>
            <Text style={s.cardSub}>Join thousands of crypto traders today</Text>
            <Field label="Email Address">
              <View style={[s.inputWrap,focused==="email"&&s.inputFocused]}>
                <Ionicons name="mail-outline" size={17} color={focused==="email"?T.white60:T.white30} style={s.inputIcon}/>
                <TextInput autoCapitalize="none" keyboardType="email-address" value={emailAddress}
                  placeholder="you@example.com" placeholderTextColor={T.white30} style={s.input}
                  onChangeText={setEmailAddress} onFocus={()=>setFocused("email")} onBlur={()=>setFocused(null)}/>
              </View>
            </Field>
            <Field label="Password">
              <View style={[s.inputWrap,focused==="pass"&&s.inputFocused]}>
                <Ionicons name="lock-closed-outline" size={17} color={focused==="pass"?T.white60:T.white30} style={s.inputIcon}/>
                <TextInput value={password} placeholder="Create a strong password" placeholderTextColor={T.white30}
                  style={s.input} secureTextEntry={!showPassword} onChangeText={setPassword}
                  onFocus={()=>setFocused("pass")} onBlur={()=>setFocused(null)}/>
                <TouchableOpacity onPress={()=>setShowPassword(v=>!v)} style={{padding:4}}>
                  <Ionicons name={showPassword?"eye-off-outline":"eye-outline"} size={17} color={T.white30}/>
                </TouchableOpacity>
              </View>
              <Text style={s.hint}>Use 8+ characters with letters and numbers</Text>
            </Field>
            <TouchableOpacity onPress={onSignUpPress} disabled={loading} activeOpacity={0.85} style={[s.ctaWrap,{marginTop:8}]}>
              <View style={[s.cta,loading&&{backgroundColor:T.glassHi}]}>
                {loading?<ActivityIndicator size="small" color={T.white60}/>:<Text style={s.ctaText}>Create Account</Text>}
              </View>
            </TouchableOpacity>
            <View style={s.divider}>
              <View style={s.divLine}/><Text style={s.divText}>Already have an account?</Text><View style={s.divLine}/>
            </View>
            <TouchableOpacity onPress={()=>navigation.navigate("SignIn")} style={s.link} activeOpacity={0.8}>
              <Text style={s.linkText}>Sign In Instead  <Text style={s.linkArrow}>→</Text></Text>
            </TouchableOpacity>
          </CardShell>
          <Text style={s.footer}>Secured by Clerk Authentication</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:T.bg},
  scroll:{flexGrow:1,paddingHorizontal:W*0.06,paddingBottom:40},
  brand:{alignItems:"center",paddingTop:56,paddingBottom:44},
  logoWrap:{width:70,height:70,borderRadius:22,justifyContent:"center",alignItems:"center",marginBottom:18,borderWidth:1,borderColor:T.border,overflow:"hidden",backgroundColor:T.glass},
  brandName:{fontSize:26,fontWeight:"700",color:T.white,letterSpacing:-0.3,marginBottom:6},
  brandTag:{fontSize:13,color:T.white30,fontWeight:"400"},
  card:{backgroundColor:T.glass,borderRadius:24,borderWidth:1,borderColor:T.border,paddingHorizontal:24,paddingVertical:32,overflow:"hidden"},
  cardTitle:{fontSize:22,fontWeight:"700",color:T.white,letterSpacing:-0.3,marginBottom:6},
  cardSub:{fontSize:13,color:T.white30,marginBottom:28,lineHeight:19},
  field:{marginBottom:18},
  fieldLabel:{fontSize:11,fontWeight:"600",color:T.white30,letterSpacing:0.8,textTransform:"uppercase",marginBottom:8},
  inputWrap:{flexDirection:"row",alignItems:"center",backgroundColor:T.glass,borderRadius:13,borderWidth:1,borderColor:T.border,paddingHorizontal:14,height:52},
  inputFocused:{borderColor:T.borderFocus,backgroundColor:T.glassHi},
  inputIcon:{marginRight:10},
  input:{flex:1,color:T.white,fontSize:15,fontWeight:"400"},
  hint:{fontSize:11,color:T.white30,marginTop:7,letterSpacing:0.2},
  ctaWrap:{borderRadius:13,overflow:"hidden",marginTop:6},
  cta:{height:54,borderRadius:13,backgroundColor:T.white,justifyContent:"center",alignItems:"center"},
  ctaText:{fontSize:16,fontWeight:"700",color:"#000000",letterSpacing:-0.2},
  divider:{flexDirection:"row",alignItems:"center",marginVertical:24,gap:12},
  divLine:{flex:1,height:1,backgroundColor:T.border},
  divText:{fontSize:12,color:T.white30,fontWeight:"500"},
  link:{alignItems:"center"},
  linkText:{fontSize:14,color:T.white60,fontWeight:"500"},
  linkArrow:{color:T.white,fontWeight:"700"},
  footer:{textAlign:"center",color:T.white30,fontSize:11,marginTop:24,letterSpacing:0.3},
});