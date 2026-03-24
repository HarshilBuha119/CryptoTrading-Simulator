import { useClerk, useUser } from "@clerk/clerk-expo";
import { BINANCE_API_KEY, BINANCE_SECRET_KEY } from "@env";
import { Ionicons } from "@expo/vector-icons";
import CryptoJS from "crypto-js";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Dimensions, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { T } from "../theme";

const { width: W } = Dimensions.get("window");
const BASE_URL_TESTNET = "https://testnet.binance.vision/api/v3";
const BASE_URL_MAINNET = "https://api.binance.com/api/v3";
const trimZeros=(num)=>{
  if(num===null||num===undefined)return"0";
  const str=Number(num).toString();
  if(!str.includes("."))return str;
  return str.replace(/(\.\d*?[1-9])0+$/,"$1").replace(/\.0*$/,"");
};
async function signedRequest(method,endpoint,params={}){
  const timestamp=Date.now();let queryString=`timestamp=${timestamp}`;
  Object.keys(params).forEach(k=>{queryString+=`&${k}=${params[k]}`;});
  const signature=CryptoJS.HmacSHA256(queryString,BINANCE_SECRET_KEY).toString(CryptoJS.enc.Hex);
  queryString+=`&signature=${signature}`;
  const url=`${BASE_URL_TESTNET}/${endpoint}?${queryString}`;
  const res=await fetch(url,{method,headers:{"X-MBX-APIKEY":BINANCE_API_KEY}});
  if(!res.ok)throw new Error(await res.text());
  return await res.json();
}
export default function AccountScreen(){
  const{user}=useUser();const{signOut}=useClerk();
  const[balances,setBalances]=useState([]);const[totalValue,setTotalValue]=useState(0);
  const[isInitialLoad,setIsInitialLoad]=useState(true);const[refreshing,setRefreshing]=useState(false);
  const isMounted=useRef(true);
  const fetchData=useCallback(async(isRefresh=false)=>{
    try{
      if(isRefresh)setRefreshing(true);
      const account=await signedRequest("GET","account");
      const nonZero=account.balances.filter(b=>parseFloat(b.free)>0).map(b=>({asset:b.asset,free:parseFloat(b.free)}));
      const res=await fetch(`${BASE_URL_MAINNET}/ticker/price`);const priceArray=await res.json();
      const allPrices={};for(const p of priceArray){if(p.symbol.endsWith("USDT"))allPrices[p.symbol.replace("USDT","")]=parseFloat(p.price);}
      const valued=nonZero.map(b=>{const price=b.asset==="USDT"?1:allPrices[b.asset]||0;return{...b,value:b.free*price,price};}).filter(b=>b.value>0).sort((a,b)=>b.value-a.value);
      if(isMounted.current){setBalances(valued);setTotalValue(valued.reduce((sum,b)=>sum+b.value,0).toFixed(2));}
    }catch(err){
      console.error("Fetch error:",err.message||err);
      if(isMounted.current){Alert.alert("Connection Error","Could not connect to Binance Testnet.");setBalances([]);setTotalValue(0);}
    }finally{if(isMounted.current){setIsInitialLoad(false);setRefreshing(false);}}
  },[]);
  useEffect(()=>{isMounted.current=true;fetchData();const iv=setInterval(()=>fetchData(),300000);return()=>{isMounted.current=false;clearInterval(iv);};},[fetchData]);
  const onRefresh=useCallback(()=>fetchData(true),[fetchData]);
  const handleSignOut=()=>Alert.alert("Sign Out","Are you sure?",[{text:"Cancel",style:"cancel"},{text:"Sign Out",style:"destructive",onPress:()=>signOut()}]);
  const displayName=user?.firstName?`${user.firstName} ${user?.lastName||""}`.trim():"Trader";
  const email=user?.emailAddresses?.[0]?.emailAddress||"";

  const renderAsset=({item})=>{
    const price=item.price>0&&item.asset!=="USDT"?`$${item.price<1?item.price.toPrecision(4):item.price.toFixed(2)}`:null;
    return(
      <View style={s.assetCard}>
        <LinearGradient colors={[T.shine,T.shineZero]} start={{x:0,y:0}} end={{x:0,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:14}]} pointerEvents="none"/>
        <View style={s.assetIcon}><Text style={s.assetIconText}>{item.asset.charAt(0)}</Text></View>
        <View style={s.assetInfo}>
          <Text style={s.assetName}>{item.asset}</Text>
          {price&&<Text style={s.assetPrice}>{price}</Text>}
        </View>
        <View style={s.assetRight}>
          <Text style={s.assetValue}>${item.value.toFixed(2)}</Text>
          <Text style={s.assetBalance}>{trimZeros(item.free)} {item.asset}</Text>
        </View>
      </View>
    );
  };

  const ListHeader=()=>(
    <>
      <View style={s.profileCard}>
        <LinearGradient colors={[T.shine,T.shineZero]} start={{x:0,y:0}} end={{x:0,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:20}]} pointerEvents="none"/>
        <View style={s.avatar}><Text style={s.avatarText}>{displayName.charAt(0).toUpperCase()}</Text></View>
        <Text style={s.userName}>{displayName}</Text>
        <Text style={s.userEmail}>{email}</Text>
        <View style={s.statsRow}>
          <View style={s.statItem}><Text style={s.statVal}>{balances.length}</Text><Text style={s.statLab}>Assets</Text></View>
          <View style={s.statDiv}/>
          <View style={s.statItem}><Text style={s.statVal}>${trimZeros(totalValue)}</Text><Text style={s.statLab}>Portfolio</Text></View>
          <View style={s.statDiv}/>
          <View style={s.statItem}><Text style={s.statVal}>Testnet</Text><Text style={s.statLab}>Network</Text></View>
        </View>
      </View>
      <View style={s.totalCard}>
        <LinearGradient colors={[T.shine,T.shineZero]} start={{x:0,y:0}} end={{x:0,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:16}]} pointerEvents="none"/>
        <Text style={s.totalLabel}>Total Portfolio Value</Text>
        <Text style={s.totalValue}>${trimZeros(totalValue)}</Text>
        <Text style={s.totalSub}>Binance Testnet Account</Text>
      </View>
      <Text style={s.sectionTitle}>Your Assets</Text>
    </>
  );

  const ListEmpty=()=>(
    <View style={s.emptyState}>
      <View style={s.emptyIcon}><Ionicons name="wallet-outline" size={34} color={T.white30}/></View>
      <Text style={s.emptyTitle}>No Assets Found</Text>
      <Text style={s.emptySub}>Your Binance Testnet account has no tradeable balances yet.</Text>
    </View>
  );

  return(
    <SafeAreaView style={s.safe}>
      <View style={s.navBar}>
        <Text style={s.navTitle}>Account</Text>
        <TouchableOpacity onPress={handleSignOut} style={s.signOutBtn} activeOpacity={0.7}>
          <Ionicons name="log-out-outline" size={19} color={T.redText}/>
        </TouchableOpacity>
      </View>
      {isInitialLoad?(
        <View style={s.loader}><ActivityIndicator size="large" color={T.white60}/><Text style={s.loaderText}>Loading account...</Text></View>
      ):(
        <FlatList data={balances} renderItem={renderAsset} keyExtractor={i=>i.asset}
          ListHeaderComponent={<ListHeader/>} ListEmptyComponent={<ListEmpty/>}
          contentContainerStyle={s.listContent} showsVerticalScrollIndicator={false}
          initialNumToRender={15} maxToRenderPerBatch={20} windowSize={5}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[T.white60]} tintColor={T.white60}/>}
        />
      )}
    </SafeAreaView>
  );
}

const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:T.bg},
  listContent:{paddingHorizontal:W*0.04,paddingBottom:110},
  navBar:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingHorizontal:W*0.04,paddingVertical:18,borderBottomWidth:1,borderBottomColor:T.border},
  navTitle:{fontSize:20,fontWeight:"700",color:T.white,letterSpacing:-0.3},
  signOutBtn:{width:40,height:40,borderRadius:12,backgroundColor:T.redDim,borderWidth:1,borderColor:T.redBorder,justifyContent:"center",alignItems:"center"},
  profileCard:{backgroundColor:T.glass,borderRadius:20,borderWidth:1,borderColor:T.borderMid,paddingVertical:28,paddingHorizontal:24,alignItems:"center",marginVertical:16,overflow:"hidden"},
  avatar:{width:68,height:68,borderRadius:34,backgroundColor:T.glassHi,borderWidth:1,borderColor:T.borderHi,justifyContent:"center",alignItems:"center",marginBottom:14},
  avatarText:{fontSize:26,fontWeight:"700",color:T.white},
  userName:{fontSize:19,fontWeight:"700",color:T.white,letterSpacing:-0.2,marginBottom:4},
  userEmail:{fontSize:13,color:T.white30,marginBottom:22},
  statsRow:{flexDirection:"row",width:"100%",borderTopWidth:1,borderTopColor:T.border,paddingTop:18},
  statItem:{flex:1,alignItems:"center",gap:4},
  statVal:{fontSize:15,fontWeight:"600",color:T.white,letterSpacing:-0.2},
  statLab:{fontSize:11,color:T.white30,fontWeight:"400"},
  statDiv:{width:1,backgroundColor:T.border},
  totalCard:{backgroundColor:T.glass,borderRadius:16,borderWidth:1,borderColor:T.borderMid,paddingVertical:22,paddingHorizontal:20,marginBottom:24,overflow:"hidden"},
  totalLabel:{fontSize:12,color:T.white30,fontWeight:"500",letterSpacing:0.5,marginBottom:8},
  totalValue:{fontSize:34,fontWeight:"700",color:T.white,letterSpacing:-1,marginBottom:6},
  totalSub:{fontSize:12,color:T.white30},
  sectionTitle:{fontSize:16,fontWeight:"600",color:T.white,letterSpacing:-0.2,marginBottom:10},
  assetCard:{flexDirection:"row",alignItems:"center",backgroundColor:T.glass,borderRadius:14,borderWidth:1,borderColor:T.border,paddingHorizontal:16,paddingVertical:14,marginBottom:6,overflow:"hidden"},
  assetIcon:{width:42,height:42,borderRadius:21,backgroundColor:T.glassHi,borderWidth:1,borderColor:T.borderMid,justifyContent:"center",alignItems:"center",marginRight:12},
  assetIconText:{fontSize:17,fontWeight:"700",color:T.white},
  assetInfo:{flex:1},assetName:{fontSize:15,color:T.white,fontWeight:"600",marginBottom:2},assetPrice:{fontSize:12,color:T.white30},
  assetRight:{alignItems:"flex-end"},assetValue:{fontSize:15,color:T.white,fontWeight:"600",letterSpacing:-0.2,marginBottom:2},assetBalance:{fontSize:11,color:T.white30},
  loader:{flex:1,justifyContent:"center",alignItems:"center",gap:12},loaderText:{color:T.white30,fontSize:14},
  emptyState:{alignItems:"center",paddingTop:60,gap:14},
  emptyIcon:{width:72,height:72,borderRadius:36,backgroundColor:T.glass,borderWidth:1,borderColor:T.border,justifyContent:"center",alignItems:"center"},
  emptyTitle:{fontSize:18,fontWeight:"600",color:T.white,letterSpacing:-0.2},
  emptySub:{fontSize:13,color:T.white30,textAlign:"center",maxWidth:W*0.65,lineHeight:19},
});