import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Dimensions, Image, Linking, RefreshControl,
  ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { T } from "../theme";

const { width, height } = Dimensions.get("window");
const W = width;
const targetChartHeight = height * 0.4;

const OPENROUTER_API_KEY = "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";
const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

export default function DetailScreen({ route, navigation }) {
  const { coinId, symbol, price } = route.params;
  const [coin, setCoin]                   = useState(null);
  const [loading, setLoading]             = useState(true);
  const [refreshing, setRefreshing]       = useState(false);
  const [recommendation, setRecommendation] = useState("");
  const [recLoading, setRecLoading]       = useState(true);
  const [realTimePrice, setRealTimePrice] = useState(price);
  const ws    = useRef(null);
  const aiCalled = useRef(false);

  const tradingViewSymbol = symbol ? `BINANCE:${symbol.toUpperCase()}USDT` : "BINANCE:BTCUSDT";

  const initializeWebSocket = () => {
    if (ws.current) ws.current.close();
    ws.current = new WebSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}usdt@ticker`);
    ws.current.onmessage = (event) => {
      try { const d=JSON.parse(event.data); if(d.c) setRealTimePrice(parseFloat(d.c)); } catch {}
    };
  };

  const fetchCoinData = async (isRefresh=false) => {
    try {
      if (isRefresh) setRefreshing(true); else setLoading(true);
      const response = await fetch(`https://api.coingecko.com/api/v3/coins/${coinId}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      setCoin(data);
      if (data.market_data?.current_price?.usd) setRealTimePrice(data.market_data.current_price.usd);
    } catch(e) { console.error("Error:",e); setCoin(null); }
    finally { setLoading(false); setRefreshing(false); }
  };

  const fetchAIRecommendation = async () => {
    if (aiCalled.current) return;
    aiCalled.current = true;
    try {
      setRecLoading(true);
      const prompt = `As a professional crypto analyst, analyze ${symbol.toUpperCase()} at current price $${realTimePrice}. Provide a brief recommendation (Buy/Sell/Hold) with 2-3 key reasons. Be specific about entry/exit points.`;
      const response = await fetch(OPENROUTER_ENDPOINT,{
        method:"POST",
        headers:{"Authorization":`Bearer ${OPENROUTER_API_KEY}`,"Content-Type":"application/json"},
        body:JSON.stringify({ model:"gpt-3.5-turbo", messages:[{role:"system",content:"You are a crypto trading assistant providing concise advice."},{role:"user",content:prompt}], temperature:0.7, max_tokens:300 }),
      });
      const data = await response.json();
      setRecommendation(data?.choices?.[0]?.message?.content??"Unable to generate recommendation at this time.");
    } catch(e) { setRecommendation("AI analysis temporarily unavailable. Please try again later."); }
    finally { setRecLoading(false); }
  };

  useEffect(() => { fetchCoinData(); }, [coinId]);
  useEffect(() => {
    if (symbol&&realTimePrice) { fetchAIRecommendation(); initializeWebSocket(); }
    return () => { if(ws.current) ws.current.close(); };
  }, [symbol]);

  const onRefresh = () => fetchCoinData(true);

  const tradingViewHtml = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"><style>body{margin:0;padding:0;background:#000000;height:100vh;overflow:hidden;}#chart{width:100%;height:${targetChartHeight}px;}</style></head><body><div id="chart"></div><script src="https://s3.tradingview.com/tv.js"></script><script>new TradingView.widget({symbol:"${tradingViewSymbol}",interval:"15",theme:"dark",style:"1",container_id:"chart",autosize:true,toolbar_bg:"#000000",hide_top_toolbar:false,save_image:false,studies:["RSI","MACD"],backgroundColor:"#000000",gridColor:"#111111",overrides:{"paneProperties.background":"#000000","paneProperties.vertGridProperties.color":"#111111","paneProperties.horzGridProperties.color":"#111111","symbolWatermarkProperties.transparency":90,"scalesProperties.textColor":"rgba(255,255,255,0.40)"}});</script></body></html>`;

  if (loading||!coin) return (
    <SafeAreaView style={s.safe}>
      <View style={s.loaderScreen}>
        <ActivityIndicator size="large" color={T.white60}/>
        <Text style={s.loaderText}>Loading coin details...</Text>
      </View>
    </SafeAreaView>
  );

  const priceChange = coin.market_data?.price_change_percentage_24h||0;
  const isPositive  = priceChange>=0;
  const changeColor = isPositive ? T.greenText : T.redText;
  const changeBg    = isPositive ? T.greenDim  : T.redDim;
  const changeBorder= isPositive ? T.greenBorder : T.redBorder;

  const marketData = [
    {label:"Market Cap",  value:coin.market_data?.market_cap?.usd?`$${(coin.market_data.market_cap.usd/1e9).toFixed(2)}B`:"N/A"},
    {label:"24h Volume",  value:coin.market_data?.total_volume?.usd?`$${(coin.market_data.total_volume.usd/1e6).toFixed(2)}M`:"N/A"},
    {label:"24h High",    value:coin.market_data?.high_24h?.usd?`$${coin.market_data.high_24h.usd.toLocaleString()}`:"N/A"},
    {label:"24h Low",     value:coin.market_data?.low_24h?.usd?`$${coin.market_data.low_24h.usd.toLocaleString()}`:"N/A"},
    {label:"Circ. Supply",value:coin.market_data?.circulating_supply?`${(coin.market_data.circulating_supply/1e6).toFixed(2)}M ${coin.symbol.toUpperCase()}`:"N/A"},
    {label:"Total Supply",value:coin.market_data?.total_supply?`${(coin.market_data.total_supply/1e6).toFixed(2)}M ${coin.symbol.toUpperCase()}`:"∞"},
  ];

  const socialLinks = [
    {name:"logo-twitter",url:coin.links?.twitter_screen_name?`https://twitter.com/${coin.links.twitter_screen_name}`:null},
    {name:"logo-reddit", url:coin.links?.subreddit_url},
    {name:"globe-outline",url:coin.links?.homepage?.[0]},
  ].filter(l=>l.url);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[T.white60]} tintColor={T.white60}/>}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={s.headerSection}>
          <TouchableOpacity style={s.backBtn} onPress={()=>navigation.goBack()}>
            <Ionicons name="arrow-back" size={20} color={T.white}/>
          </TouchableOpacity>
          <View style={s.coinHeader}>
            <View style={s.coinAvatarRing}>
              {coin.image?.large&&<Image source={{uri:coin.image.large}} style={s.coinImage}/>}
            </View>
            <View style={s.coinMeta}>
              <Text style={s.coinName}>{coin.name}</Text>
              <Text style={s.coinSymbol}>{coin.symbol.toUpperCase()}</Text>
            </View>
            <View style={s.priceBlock}>
              <Text style={s.currentPrice}>${realTimePrice?.toLocaleString()||"0.00"}</Text>
              <View style={[s.changePill,{backgroundColor:changeBg,borderColor:changeBorder}]}>
                <Ionicons name={isPositive?"trending-up":"trending-down"} size={13} color={changeColor}/>
                <Text style={[s.changeText,{color:changeColor}]}>
                  {isPositive?"+":""}{priceChange.toFixed(2)}%
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── Chart ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Price Chart</Text>
          <View style={s.chartWrap}>
            <WebView originWhitelist={["*"]} source={{html:tradingViewHtml}} style={{height:targetChartHeight,borderRadius:14}} scrollEnabled={false} showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}/>
          </View>
        </View>

        {/* ── AI Card ── */}
        <View style={s.aiCard}>
          <LinearGradient colors={[T.shine,T.shineZero]} start={{x:0,y:0}} end={{x:0,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:16}]} pointerEvents="none"/>
          <View style={s.aiHeader}>
            <Ionicons name="sparkles" size={16} color={T.white60}/>
            <Text style={s.aiTitle}>AI Trading Analysis</Text>
          </View>
          {recLoading?(
            <View style={s.aiLoading}>
              <ActivityIndicator color={T.white60} size="small"/>
              <Text style={s.aiLoadingText}>Analyzing market conditions...</Text>
            </View>
          ):(
            <Text style={s.aiText}>{recommendation}</Text>
          )}
        </View>

        {/* ── Market Stats ── */}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Market Statistics</Text>
          <View style={s.marketGrid}>
            {marketData.map((item,i)=>(
              <View key={i} style={s.marketCard}>
                <LinearGradient colors={[T.shine,T.shineZero]} start={{x:0,y:0}} end={{x:0,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:12}]} pointerEvents="none"/>
                <Text style={s.marketLabel}>{item.label}</Text>
                <Text style={s.marketValue}>{item.value}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Description ── */}
        {coin.description?.en&&(
          <View style={s.section}>
            <Text style={s.sectionTitle}>About {coin.name}</Text>
            <View style={s.descCard}>
              <LinearGradient colors={[T.shine,T.shineZero]} start={{x:0,y:0}} end={{x:0,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:14}]} pointerEvents="none"/>
              <Text style={s.descText}>{coin.description.en.replace(/\s+/g," ").split(". ")[0]}.</Text>
            </View>
          </View>
        )}

        {/* ── Social Links ── */}
        {socialLinks.length>0&&(
          <View style={s.section}>
            <Text style={s.sectionTitle}>Links</Text>
            <View style={s.socialRow}>
              {socialLinks.map((social,i)=>(
                <TouchableOpacity key={i} style={s.socialBtn} onPress={()=>Linking.openURL(social.url)} activeOpacity={0.7}>
                  <Ionicons name={social.name} size={20} color={T.white60}/>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* ── Trade CTA ── */}
        <TouchableOpacity
          onPress={()=>navigation.navigate("Trading",{coinId:coin.id,symbol:coin.symbol,price:realTimePrice,liveData:route.params.liveData})}
          style={s.tradeCta}
          activeOpacity={0.85}
        >
          <View style={s.tradeCtaInner}>
            <Ionicons name="trending-up" size={18} color="#000000"/>
            <Text style={s.tradeCtaText}>Start Trading</Text>
          </View>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:{flex:1,backgroundColor:T.bg},
  scroll:{flex:1,backgroundColor:T.bg},
  scrollContent:{paddingBottom:100},
  loaderScreen:{flex:1,justifyContent:"center",alignItems:"center",backgroundColor:T.bg,gap:14},
  loaderText:{color:T.white30,fontSize:14},

  // Header
  headerSection:{paddingHorizontal:W*0.04,paddingTop:16,paddingBottom:20,borderBottomWidth:1,borderBottomColor:T.border},
  backBtn:{width:38,height:38,borderRadius:11,backgroundColor:T.glass,borderWidth:1,borderColor:T.border,justifyContent:"center",alignItems:"center",marginBottom:20},
  coinHeader:{flexDirection:"row",alignItems:"center",gap:14},
  coinAvatarRing:{width:52,height:52,borderRadius:26,borderWidth:1,borderColor:T.borderMid,backgroundColor:T.glass,overflow:"hidden"},
  coinImage:{width:52,height:52,borderRadius:26},
  coinMeta:{flex:1},
  coinName:{fontSize:18,fontWeight:"700",color:T.white,letterSpacing:-0.3},
  coinSymbol:{fontSize:13,color:T.white30,marginTop:2},
  priceBlock:{alignItems:"flex-end",gap:6},
  currentPrice:{fontSize:20,fontWeight:"700",color:T.white,letterSpacing:-0.5},
  changePill:{flexDirection:"row",alignItems:"center",paddingHorizontal:8,paddingVertical:4,borderRadius:8,borderWidth:1,gap:4},
  changeText:{fontSize:12,fontWeight:"600"},

  // Section
  section:{paddingHorizontal:W*0.04,paddingTop:24},
  sectionTitle:{fontSize:16,fontWeight:"600",color:T.white,letterSpacing:-0.2,marginBottom:12},

  // Chart
  chartWrap:{borderRadius:14,overflow:"hidden",borderWidth:1,borderColor:T.border},

  // AI
  aiCard:{backgroundColor:T.glass,borderRadius:16,borderWidth:1,borderColor:T.borderMid,marginHorizontal:W*0.04,marginTop:24,padding:18,overflow:"hidden"},
  aiHeader:{flexDirection:"row",alignItems:"center",gap:8,marginBottom:12},
  aiTitle:{fontSize:14,fontWeight:"600",color:T.white60,letterSpacing:0.2},
  aiLoading:{flexDirection:"row",alignItems:"center",gap:10},
  aiLoadingText:{color:T.white30,fontSize:13},
  aiText:{color:T.white60,fontSize:13,lineHeight:20,fontWeight:"400"},

  // Market grid
  marketGrid:{flexDirection:"row",flexWrap:"wrap",gap:8},
  marketCard:{width:(W-W*0.08-8)/2,backgroundColor:T.glass,borderRadius:12,borderWidth:1,borderColor:T.border,paddingVertical:14,paddingHorizontal:14,overflow:"hidden"},
  marketLabel:{fontSize:10,color:T.white30,fontWeight:"600",letterSpacing:0.8,textTransform:"uppercase",marginBottom:6},
  marketValue:{fontSize:14,fontWeight:"600",color:T.white,letterSpacing:-0.2},

  // Description
  descCard:{backgroundColor:T.glass,borderRadius:14,borderWidth:1,borderColor:T.border,padding:16,overflow:"hidden"},
  descText:{color:T.white60,fontSize:13,lineHeight:20},

  // Social
  socialRow:{flexDirection:"row",gap:10},
  socialBtn:{width:46,height:46,borderRadius:13,backgroundColor:T.glass,borderWidth:1,borderColor:T.borderMid,justifyContent:"center",alignItems:"center"},

  // Trade CTA
  tradeCta:{marginHorizontal:W*0.04,marginTop:28,borderRadius:14,overflow:"hidden"},
  tradeCtaInner:{height:54,backgroundColor:T.white,borderRadius:14,flexDirection:"row",justifyContent:"center",alignItems:"center",gap:8},
  tradeCtaText:{fontSize:16,fontWeight:"700",color:"#000000",letterSpacing:-0.2},
});