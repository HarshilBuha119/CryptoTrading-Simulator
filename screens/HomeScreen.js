import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Dimensions, FlatList, RefreshControl,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import CoinCard from "../components/CoinCard";
import { T } from "../theme";

const { width: W } = Dimensions.get("window");
const WS_SYMBOLS = ["btcusdt", "ethusdt", "adausdt", "bnbusdt", "solusdt", "xrpusdt", "dotusdt", "linkusdt", "ltcusdt", "avaxusdt"];


function Header({ searchTerm, setSearchTerm, connectionStatus, searchInputRef, sortOrder, setSortOrder, totalMarketCap, gainers }) {
  let sortIcon = "swap-vertical-outline";
  if (sortOrder === "asc") sortIcon = "arrow-up-outline";
  if (sortOrder === "desc") sortIcon = "arrow-down-outline";
  const handleSortPress = () => {
    if (sortOrder === "default") setSortOrder("asc");
    else if (sortOrder === "asc") setSortOrder("desc");
    else setSortOrder("default");
  };
  const isConnected = connectionStatus === "connected";

  return (
    <View style={s.header}>
      {/* Title Row */}
      <View style={s.titleRow}>
        <View>
          <Text style={s.appTitle}>Markets</Text>
          <Text style={s.appSub}>Live crypto prices</Text>
        </View>
        <View style={[s.statusPill, isConnected ? s.statusOn : s.statusOff]}>
          <View style={[s.statusDot, { backgroundColor: isConnected ? T.greenText : T.redText }]} />
          <Text style={[s.statusLabel, { color: isConnected ? T.greenText : T.redText }]}>
            {connectionStatus === "connected" ? "LIVE" : connectionStatus === "connecting" ? "SYNC" : "OFF"}
          </Text>
        </View>
      </View>

      {/* Stats */}
      {totalMarketCap > 0 && (
        <View style={s.statsBar}>
          <LinearGradient colors={[T.shine, T.shineZero]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 14 }]} pointerEvents="none" />
          <View style={s.statItem}>
            <Text style={s.statLabel}>MKT CAP</Text>
            <Text style={s.statValue}>${(totalMarketCap / 1e12).toFixed(2)}T</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statLabel}>GAINERS</Text>
            <Text style={[s.statValue, { color: T.greenText }]}>{gainers}</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statLabel}>TRACKED</Text>
            <Text style={s.statValue}>{WS_SYMBOLS.length}</Text>
          </View>
        </View>
      )}

      {/* Search + Sort */}
      <View style={s.searchRow}>
        <View style={s.searchWrap}>
          <LinearGradient colors={[T.shine, T.shineZero]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 13 }]} pointerEvents="none" />
          <Ionicons name="search-outline" size={15} color={T.white30} style={{ marginRight: 10 }} />
          <TextInput
            ref={searchInputRef}
            style={s.searchInput}
            placeholder="Search coins..."
            placeholderTextColor={T.white30}
            value={searchTerm}
            onChangeText={setSearchTerm}
            returnKeyType="search"
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity onPress={() => setSearchTerm("")} style={{ padding: 4 }}>
              <Ionicons name="close-circle" size={15} color={T.white30} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={s.sortBtn} onPress={handleSortPress} activeOpacity={0.7}>
          <LinearGradient colors={[T.shine, T.shineZero]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 13 }]} pointerEvents="none" />
          <Ionicons name={sortIcon} size={17} color={T.white60} />
        </TouchableOpacity>
      </View>

      {sortOrder !== "default" && (
        <View style={s.sortHintRow}>
          <Ionicons name={sortOrder === "asc" ? "trending-up-outline" : "trending-down-outline"} size={11} color={T.white30} />
          <Text style={s.sortHint}>24h · {sortOrder === "asc" ? "Ascending" : "Descending"}</Text>
        </View>
      )}

      {/* Hairline */}
      <View style={s.headerDivider} />
    </View>
  );
}

export default function HomeScreen({ navigation }) {
  const [coins, setCoins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const ws = useRef(null);
  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const [liveData, setLiveData] = useState({});
  const searchInputRef = useRef(null);
  const [allLoaded, setAllLoaded] = useState(false);
  const [sortOrder, setSortOrder] = useState("default");
  const [isFetching, setIsFetching] = useState(false);

  const fetchWithRetry = async (url, retries = 3, delay = 1000) => {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (retries > 0) { await new Promise(r => setTimeout(r, delay)); return fetchWithRetry(url, retries - 1, delay * 2); }
      throw e;
    }
  };

  const initializeWebSocket = () => {
    if (ws.current) ws.current.close();
    const wsUrl = `wss://stream.binance.com:9443/stream?streams=${WS_SYMBOLS.map(s => s + "@ticker").join("/")}`;
    ws.current = new WebSocket(wsUrl);
    ws.current.onopen = () => setConnectionStatus("connected");
    ws.current.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.data?.s) {
          const symbol = msg.data.s.toLowerCase();
          setLiveData(prev => ({ ...prev, [symbol]: { price: parseFloat(msg.data.c), change: parseFloat(msg.data.P) } }));
        }
      } catch { }
    };
    ws.current.onerror = () => setConnectionStatus("error");
    ws.current.onclose = () => { setConnectionStatus("disconnected"); setTimeout(initializeWebSocket, 5000); };
  };

  const fetchCoins = async (pageNum = 1, isRefresh = false) => {
    if (isFetching || (allLoaded && !isRefresh)) return;
    setIsFetching(true);
    try {
      if (isRefresh) setRefreshing(true);
      else if (pageNum === 1) setLoading(true);
      const url = `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=${pageNum}&sparkline=false&price_change_percentage=24h`;
      const data = await fetchWithRetry(url);
      if (data.length < 100) setAllLoaded(true);
      if (isRefresh || pageNum === 1) setCoins(data);
      else setCoins(prev => [...prev, ...data]);
    } catch (e) { console.error("Error fetching coins:", e); }
    finally { setLoading(false); setRefreshing(false); setIsFetching(false); }
  };

  useEffect(() => { initializeWebSocket(); return () => ws.current?.close(); }, []);
  useEffect(() => { fetchCoins(page, page === 1); }, [page]);

  const getCoinData = (coin) => {
    const sym = coin.symbol.toLowerCase() + "usdt";
    const live = liveData[sym];
    return live ? { ...coin, current_price: live.price, price_change_percentage_24h: live.change } : coin;
  };

  const getSortedCoins = (list) => {
    if (sortOrder === "asc") return [...list].sort((a, b) => a.price_change_percentage_24h - b.price_change_percentage_24h);
    if (sortOrder === "desc") return [...list].sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h);
    return list;
  };

  const displayedCoins = getSortedCoins(
    searchTerm.length
      ? coins.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.symbol.toLowerCase().includes(searchTerm.toLowerCase())).map(getCoinData)
      : coins.map(getCoinData)
  );

  const totalMarketCap = coins.reduce((sum, c) => sum + (c.market_cap || 0), 0);
  const gainers = coins.filter(c => c.price_change_percentage_24h >= 0).length;
  const loadMore = () => { if (!loading && !isFetching && !searchTerm && !allLoaded) setPage(p => p + 1); };
  const onRefresh = () => { setAllLoaded(false); setPage(1); };

  const renderCoinItem = ({ item }) => (
    <TouchableOpacity
      style={s.coinItemContainer}
      onPress={() => navigation.navigate("Details", { coinId: item.id, symbol: item.symbol, price: item.current_price, liveData })}
      activeOpacity={0.65}
    >
      <CoinCard coin={item} />
    </TouchableOpacity>
  );

  const renderFooter = () => {
    if (searchTerm) return null;
    if (allLoaded) return (
      <View style={s.footerEnd}>
        <View style={s.footerLine} />
        <Text style={s.footerText}>All markets loaded</Text>
        <View style={s.footerLine} />
      </View>
    );
    if (isFetching && coins.length > 0) return (
      <View style={s.footerLoader}>
        <ActivityIndicator size="small" color={T.white30} />
        <Text style={s.footerText}>Loading...</Text>
      </View>
    );
    return null;
  };

  if (loading && coins.length === 0) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.loaderScreen}>
          <View style={s.loaderCard}>
            <LinearGradient colors={[T.shine, T.shineZero]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 20 }]} pointerEvents="none" />
            <ActivityIndicator size="large" color={T.white60} />
            <Text style={s.loaderTitle}>Loading Markets</Text>
            <Text style={s.loaderSub}>Connecting to live feed...</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      <FlatList
        data={displayedCoins}
        keyExtractor={item => item.id}
        renderItem={renderCoinItem}
        ListHeaderComponent={
          <Header searchTerm={searchTerm} setSearchTerm={setSearchTerm} connectionStatus={connectionStatus}
            searchInputRef={searchInputRef} sortOrder={sortOrder} setSortOrder={setSortOrder}
            totalMarketCap={totalMarketCap} gainers={gainers} />
        }
        ListFooterComponent={renderFooter}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[T.white60]} tintColor={T.white60} />}
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        removeClippedSubviews={true}
        maxToRenderPerBatch={15}
        windowSize={7}
        initialNumToRender={15}
        getItemLayout={(_, index) => ({ length: 84, offset: 84 * index, index })}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.bg },
  listContent: { paddingHorizontal: W * 0.04, paddingBottom: 110 },

  header: { paddingHorizontal: W * 0.04, paddingTop: 28, paddingBottom: 4, backgroundColor: T.bg },

  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 22 },
  appTitle: { fontSize: 32, fontWeight: "700", color: T.white, letterSpacing: -0.5, lineHeight: 36 },
  appSub: { fontSize: 13, color: T.white30, fontWeight: "400", marginTop: 4 },

  statusPill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 20, borderWidth: 1, gap: 6, marginTop: 6 },
  statusOn: { backgroundColor: T.greenDim, borderColor: T.greenBorder },
  statusOff: { backgroundColor: T.redDim, borderColor: T.redBorder },
  statusDot: { width: 5, height: 5, borderRadius: 2.5 },
  statusLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 1.4 },

  statsBar: { flexDirection: "row", backgroundColor: T.glass, borderRadius: 14, marginBottom: 14, paddingVertical: 14, paddingHorizontal: 10, borderWidth: 1, borderColor: T.border, alignItems: "center", overflow: "hidden" },
  statItem: { flex: 1, alignItems: "center", gap: 5 },
  statLabel: { color: T.white30, fontSize: 9, fontWeight: "600", letterSpacing: 1.2 },
  statValue: { color: T.white, fontSize: 14, fontWeight: "600", letterSpacing: -0.2 },
  statDivider: { width: 1, height: 26, backgroundColor: T.border, marginHorizontal: 4 },

  searchRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  searchWrap: { flex: 1, flexDirection: "row", alignItems: "center", backgroundColor: T.glass, borderRadius: 13, paddingHorizontal: 14, height: 46, borderWidth: 1, borderColor: T.borderMid, overflow: "hidden" },
  searchInput: { flex: 1, color: T.white, fontSize: 14, fontWeight: "400" },
  sortBtn: { width: 46, height: 46, borderRadius: 13, borderWidth: 1, borderColor: T.borderMid, backgroundColor: T.glass, justifyContent: "center", alignItems: "center", overflow: "hidden" },

  sortHintRow: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 5, marginTop: 8 },
  sortHint: { color: T.white30, fontSize: 11, fontWeight: "500" },

  headerDivider: { height: 1, backgroundColor: T.border, marginTop: 16, marginBottom: 2 },

  coinItemContainer: { marginBottom: 2 },

  loaderScreen: { flex: 1, backgroundColor: T.bg, justifyContent: "center", alignItems: "center" },
  loaderCard: { width: W * 0.6, backgroundColor: T.glass, borderRadius: 20, borderWidth: 1, borderColor: T.borderMid, paddingVertical: 36, alignItems: "center", gap: 12, overflow: "hidden" },
  loaderTitle: { color: T.white, fontSize: 16, fontWeight: "600", letterSpacing: -0.2 },
  loaderSub: { color: T.white30, fontSize: 12, fontWeight: "400" },

  footerLoader: { flexDirection: "row", justifyContent: "center", alignItems: "center", paddingVertical: 24, gap: 10 },
  footerEnd: { flexDirection: "row", alignItems: "center", paddingVertical: 28, paddingHorizontal: 8, gap: 12 },
  footerLine: { flex: 1, height: 1, backgroundColor: T.border },
  footerText: { color: T.white30, fontSize: 11, fontWeight: "500", letterSpacing: 0.8 },
});