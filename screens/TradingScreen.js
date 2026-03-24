// ─────────────────────────────────────────────────────────────────
//  TradingScreen.jsx — Pure Black Glass Theme
// ─────────────────────────────────────────────────────────────────
import { BINANCE_API_KEY, BINANCE_SECRET_KEY } from "@env";
import { Ionicons } from "@expo/vector-icons";
import CryptoJS from "crypto-js";
import { LinearGradient } from "expo-linear-gradient";
import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Alert, Dimensions, KeyboardAvoidingView, Modal,
  Platform, ScrollView, StyleSheet, Switch, Text, TextInput,
  TouchableOpacity, View,
} from "react-native";
import { LineChart } from "react-native-chart-kit";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTransactions } from "../context/TransactionsContext";
import { T } from "../theme";

const { width: W } = Dimensions.get("window");
const BASE_URL_TESTNET = "https://testnet.binance.vision/api/v3";
const BASE_URL_MAINNET = "https://api.binance.com/api/v3";

const TIME_RANGES = [{ key: "1s", label: "1s" }, { key: "1min", label: "1m" }, { key: "1h", label: "1H" }, { key: "1d", label: "1D" }, { key: "1w", label: "1W" }, { key: "1mon", label: "1M" }];
const trimZeros = (num) => { if (isNaN(num)) return "0.00"; return Number(num).toFixed(2); };
const formatNumber = trimZeros;
const adjustQuantity = (qty, step) => { if (!step || isNaN(qty) || isNaN(step)) return qty; const precision = Math.log10(1 / step); const val = Math.floor(qty / step) * step; return val.toFixed(precision < 0 ? 0 : precision).replace(/\.?0+$/, ""); };

async function publicRequest(baseUrl, endpoint, params = {}) {
  const url = `${baseUrl}/${endpoint}?${new URLSearchParams(params).toString()}`;
  const res = await fetch(url); if (!res.ok) throw new Error(await res.text()); return res.json();
}
async function signedRequest(method, endpoint, params = {}) {
  const timestamp = Date.now(); let qs = `timestamp=${timestamp}&${new URLSearchParams(params).toString()}`;
  const sig = CryptoJS.HmacSHA256(qs, BINANCE_SECRET_KEY).toString(CryptoJS.enc.Hex); qs += `&signature=${sig}`;
  const url = `${BASE_URL_TESTNET}/${endpoint}?${qs}`;
  const res = await fetch(url, { method, headers: { "X-MBX-APIKEY": BINANCE_API_KEY } });
  if (!res.ok) throw new Error(await res.text()); return res.json();
}

export default function TradingScreen({ navigation, route }) {
  const { symbol } = route.params; const upperSymbol = symbol.toUpperCase() + "USDT";
  const [tradeAmount, setTradeAmount] = useState(""); const [customPrice, setCustomPrice] = useState("");
  const [side, setSide] = useState("BUY"); const [type, setType] = useState("MARKET");
  const [loading, setLoading] = useState(false); const [orderMsg, setOrderMsg] = useState(""); const [orderSuccess, setOrderSuccess] = useState(false);
  const [balanceUSDT, setBalanceUSDT] = useState(0); const [balanceCoin, setBalanceCoin] = useState(0);
  const [currentPrice, setCurrentPrice] = useState(null); const [symbolInfo, setSymbolInfo] = useState(null);
  const [unsupportedSymbol, setUnsupportedSymbol] = useState(false);
  const [usePercentage, setUsePercentage] = useState(false); const [percentage, setPercentage] = useState(25);
  const [editModal, setEditModal] = useState(false); const [editOrderItem, setEditOrderItem] = useState(null);
  const [editPrice, setEditPrice] = useState(""); const [editQty, setEditQty] = useState("");
  const [selectedTimeRange, setSelectedTimeRange] = useState("1d");
  const [chartData, setChartData] = useState([]); const [chartLabels, setChartLabels] = useState([]);
  const [chartLoading, setChartLoading] = useState(false);
  const ws = useRef(null); const { transactions, setTransactions } = useTransactions();
  const [focusedInput, setFocusedInput] = useState(null);

  useEffect(() => { Notifications.requestPermissionsAsync(); }, []);
  useEffect(() => {
    const fetchSymbolInfo = async () => {
      try {
        let info = await publicRequest(BASE_URL_TESTNET, "exchangeInfo", { symbol: upperSymbol });
        if (!info.symbols || info.symbols.length === 0) { info = await publicRequest(BASE_URL_MAINNET, "exchangeInfo", { symbol: upperSymbol }); if (!info.symbols || info.symbols.length === 0) throw new Error(); setUnsupportedSymbol(true); }
        const lsf = info.symbols[0].filters.find(f => f.filterType === "LOT_SIZE"); setSymbolInfo({ stepSize: parseFloat(lsf.stepSize) });
      } catch { setUnsupportedSymbol(true); }
    }; fetchSymbolInfo();
  }, [upperSymbol]);

  const fetchBalances = useCallback(async () => {
    try { const account = await signedRequest("GET", "account"); const usdt = account.balances.find(b => b.asset === "USDT"); const coin = account.balances.find(b => b.asset === symbol.toUpperCase()); setBalanceUSDT(usdt ? parseFloat(usdt.free) : 0); setBalanceCoin(coin ? parseFloat(coin.free) : 0); } catch { }
  }, [symbol]);
  useEffect(() => { fetchBalances(); }, [fetchBalances]);

  useEffect(() => {
    const fetchChartData = async () => {
      setChartLoading(true);
      try {
        const now = Date.now(); let interval, limit, startTime;
        if (selectedTimeRange === "1min") { interval = "1m"; limit = 60; startTime = now - 60 * 60 * 1000; }
        else if (selectedTimeRange === "1h") { interval = "1h"; limit = 24; startTime = now - 24 * 60 * 60 * 1000; }
        else if (selectedTimeRange === "1s") { interval = "1s"; limit = 24; startTime = now - 60 * 1000; }
        else if (selectedTimeRange === "1d") { interval = "1d"; limit = 30; startTime = now - 30 * 24 * 60 * 60 * 1000; }
        else if (selectedTimeRange === "1mon") { interval = "1M"; limit = 12; startTime = now - 365 * 24 * 60 * 60 * 1000; }
        else { interval = "1w"; limit = 7; startTime = now - 7 * 7 * 24 * 60 * 60 * 1000; }
        const res = await publicRequest(BASE_URL_MAINNET, "klines", { symbol: upperSymbol, interval, startTime, endTime: now, limit });
        setChartData(res.map(k => parseFloat(k[4])));
        const N = res.length; const li = [0, Math.floor(N / 4), Math.floor(N / 2), Math.floor(3 * N / 4), N - 1];
        setChartLabels(res.map((k, idx) => { const d = new Date(k[0]); if (li.includes(idx)) { if (["1m", "15m", "1h"].includes(interval)) return `${d.getHours()}:${d.getMinutes().toString().padStart(2, "0")}`; return `${d.getDate()}/${d.getMonth() + 1}`; } return ""; }));
      } catch { setChartData([]); setChartLabels([]); }
      finally { setChartLoading(false); }
    }; fetchChartData();
  }, [selectedTimeRange, symbol]);

  useEffect(() => {
    ws.current = new WebSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}usdt@ticker`);
    ws.current.onmessage = (e) => { const d = JSON.parse(e.data); if (d?.c) setCurrentPrice(parseFloat(d.c)); };
    return () => { ws.current?.close(); ws.current = null; };
  }, [symbol]);

  useEffect(() => {
    if (!usePercentage) return; let amt = 0;
    if (side === "BUY") amt = currentPrice > 0 ? (balanceUSDT * percentage / 100) / currentPrice : 0; else amt = balanceCoin * percentage / 100;
    setTradeAmount(amt > 0 && symbolInfo ? adjustQuantity(amt, symbolInfo.stepSize) : "0");
  }, [usePercentage, percentage, side, balanceUSDT, balanceCoin, currentPrice, symbolInfo]);

  const pollForFill = async (order) => {
    let done = false, attempts = 0;
    while (!done && attempts < 120) {
      attempts++; await new Promise(r => setTimeout(r, 4000));
      try { const d = await signedRequest("GET", "order", { symbol: order.symbol, orderId: order.orderId }); if (d.status === "FILLED" || d.status === "CANCELED") { done = true; setTransactions(txs => txs.map(o => o.orderId === order.orderId ? { ...o, status: d.status } : o)); fetchBalances(); await Notifications.scheduleNotificationAsync({ content: { title: "Order Update", body: `Order ${d.status}: ${order.symbol} ${order.side}`, sound: true }, trigger: null }); } } catch { done = true; }
    }
  };

  const handleTrade = async () => {
    setOrderMsg(""); setOrderSuccess(false);
    if (unsupportedSymbol || !symbolInfo) { Alert.alert("Unsupported Symbol", `${upperSymbol} not on testnet.`); return; }
    const amount = parseFloat(tradeAmount); if (isNaN(amount) || amount <= 0) { Alert.alert("Invalid Amount", "Please enter a valid amount."); return; }
    const adjQty = adjustQuantity(amount, symbolInfo.stepSize); setLoading(true);
    try {
      const op = { symbol: upperSymbol, side, type, quantity: adjQty };
      if (type === "LIMIT") { const p = parseFloat(customPrice); if (isNaN(p) || p <= 0) { setLoading(false); Alert.alert("Invalid Price", "Enter a valid limit price."); return; } op.price = p.toFixed(8).replace(/\.?0+$/, ""); op.timeInForce = "GTC"; }
      const result = await signedRequest("POST", "order", op);
      setOrderMsg(type === "LIMIT" ? "Limit order placed!" : "Market order filled!"); setOrderSuccess(true);
      const orderObj = { ...op, orderId: result.orderId, status: type === "MARKET" ? "FILLED" : "NEW", time: Date.now(), price: op.price || currentPrice, type, stepSize: symbolInfo.stepSize };
      setTransactions(prev => [orderObj, ...prev]); fetchBalances();
      if (type === "LIMIT") pollForFill(orderObj);
      else await Notifications.scheduleNotificationAsync({ content: { title: "Order Filled!", body: `${upperSymbol} ${side} @ $${formatNumber(currentPrice)}`, sound: true }, trigger: null });
      setCustomPrice(""); setTradeAmount("");
    } catch (err) { Alert.alert("Order Failed", err.message || "Unknown error."); }
    finally { setLoading(false); }
  };

  const cancelOrder = async (order) => {
    try { await signedRequest("DELETE", "order", { symbol: order.symbol, orderId: order.orderId }); setTransactions(txArr => txArr.map(o => o.orderId === order.orderId ? { ...o, status: "CANCELED" } : o)); fetchBalances(); return true; }
    catch (e) { Alert.alert("Error", "Error cancelling: " + (e.message || e.toString())); return false; }
  };
  const openEdit = (order) => { setEditOrderItem(order); setEditPrice(formatNumber(order.price)); setEditQty(formatNumber(order.quantity || order.origQty)); setEditModal(true); };
  const confirmEdit = () => { const p = parseFloat(editPrice), q = parseFloat(editQty); if (isNaN(p) || p <= 0) { Alert.alert("Edit Error", "Invalid price."); return; } if (isNaN(q) || q <= 0) { Alert.alert("Edit Error", "Invalid quantity."); return; } if (editOrderItem) { editOrder(editOrderItem, p, q); setEditModal(false); } };
  const editOrder = async (order, newPrice, newQty) => {
    setLoading(true);
    try { await cancelOrder(order); const op = { symbol: order.symbol, side: order.side, type: "LIMIT", quantity: adjustQuantity(newQty, symbolInfo?.stepSize), price: newPrice.toFixed(8).replace(/\.?0+$/, ""), timeInForce: "GTC" }; const result = await signedRequest("POST", "order", op); const no = { ...op, orderId: result.orderId, status: "NEW", time: Date.now() }; setTransactions(prev => prev.map(o => o.orderId === order.orderId ? no : o)); pollForFill(no); }
    catch (err) { Alert.alert("Edit Failed", err.message || err.toString()); }
    finally { setLoading(false); }
  };

  const priceChange = chartData.length > 1 ? ((chartData[chartData.length - 1] - chartData[0]) / chartData[0]) * 100 : 0;
  const chartIsPositive = priceChange >= 0;

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>

          {/* Header */}
          <View style={s.navBar}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
              <Ionicons name="arrow-back" size={19} color={T.white} />
            </TouchableOpacity>
            <View style={s.navCenter}>
              <Text style={s.navTitle}>{upperSymbol}</Text>
              <Text style={s.navSub}>Binance Testnet</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate("TransactionHistory")} style={s.historyBtn}>
              <Ionicons name="document-text-outline" size={20} color={T.white60} />
            </TouchableOpacity>
          </View>

          {/* Price */}
          <View style={s.priceCard}>
            <LinearGradient colors={[T.shine, T.shineZero]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 16 }]} pointerEvents="none" />
            <Text style={s.priceLabel}>Current Price</Text>
            <Text style={s.priceValue}>{currentPrice !== null ? `$${formatNumber(currentPrice)}` : "Loading..."}</Text>
            {chartData.length > 1 && (
              <View style={[s.changePill, chartIsPositive ? s.changePillGreen : s.changePillRed]}>
                <Text style={[s.changeText, { color: chartIsPositive ? T.greenText : T.redText }]}>
                  {chartIsPositive ? "↑" : "↓"} {Math.abs(priceChange).toFixed(2)}% ({selectedTimeRange})
                </Text>
              </View>
            )}
          </View>

          {/* Time Range */}
          <View style={s.timeBar}>
            {TIME_RANGES.map(({ key, label }) => (
              <TouchableOpacity key={key} style={[s.timeBtn, selectedTimeRange === key && s.timeBtnActive]} onPress={() => setSelectedTimeRange(key)}>
                <Text style={[s.timeBtnText, selectedTimeRange === key && s.timeBtnTextActive]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Chart */}
          <View style={s.chartWrap}>
            {chartLoading ? (
              <View style={s.chartPlaceholder}><ActivityIndicator color={T.white60} /></View>
            ) : chartData.length > 1 ? (
              <LineChart
                data={{ labels: chartLabels, datasets: [{ data: chartData, color: () => chartIsPositive ? T.greenText : T.redText, strokeWidth: 2 }] }}
                width={W - W * 0.08} height={180} yAxisLabel="$"
                chartConfig={{ backgroundColor: T.bg, backgroundGradientFrom: T.bg, backgroundGradientTo: T.bg, decimalPlaces: 2, color: (o = 1) => `rgba(255,255,255,${o * 0.4})`, labelColor: (o = 1) => `rgba(255,255,255,${o * 0.3})`, propsForDots: { r: "2", strokeWidth: "1", stroke: T.white30 } }}
                bezier style={{ borderRadius: 12 }} withInnerLines={false}
              />
            ) : (
              <View style={s.chartPlaceholder}><Text style={s.chartEmpty}>No chart data available</Text></View>
            )}
          </View>

          {/* Balance Cards */}
          <View style={s.balanceRow}>
            {[{ label: "USDT Balance", val: `$${formatNumber(balanceUSDT)}` }, { label: `${symbol.toUpperCase()} Balance`, val: formatNumber(balanceCoin) }].map((item, i) => (
              <View key={i} style={s.balanceCard}>
                <LinearGradient colors={[T.shine, T.shineZero]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 14 }]} pointerEvents="none" />
                <Text style={s.balanceLabel}>{item.label}</Text>
                <Text style={s.balanceValue}>{item.val}</Text>
              </View>
            ))}
          </View>

          {unsupportedSymbol && (
            <View style={s.warningBanner}>
              <Ionicons name="warning-outline" size={16} color="rgba(255,200,0,0.8)" />
              <Text style={s.warningText}>{upperSymbol} is view-only on testnet.</Text>
            </View>
          )}

          {/* Trade Section */}
          <View style={s.tradeSection}>
            {/* BUY / SELL */}
            <View style={s.sideToggle}>
              {["BUY", "SELL"].map(sv => (
                <TouchableOpacity key={sv} style={[s.sideBtn, side === sv && (sv === "BUY" ? s.sideBuyActive : s.sideSellActive)]} onPress={() => setSide(sv)}>
                  <Ionicons name={sv === "BUY" ? "trending-up" : "trending-down"} size={16} color={side === sv ? T.white : T.white30} style={{ marginRight: 6 }} />
                  <Text style={[s.sideBtnText, side === sv && { color: T.white }]}>{sv}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* MARKET / LIMIT */}
            <View style={s.typeToggle}>
              {["MARKET", "LIMIT"].map(tv => (
                <TouchableOpacity key={tv} style={[s.typeBtn, type === tv && s.typeBtnActive]} onPress={() => setType(tv)}>
                  <Text style={[s.typeBtnText, type === tv && s.typeBtnTextActive]}>{tv === "MARKET" ? "Market" : "Limit"}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Limit Price */}
            {type === "LIMIT" && (
              <View style={s.fieldWrap}>
                <Text style={s.fieldLabel}>Limit Price (USDT)</Text>
                <View style={[s.inputWrap, focusedInput === "limitPrice" && s.inputFocused]}>
                  <Ionicons name="pricetag-outline" size={16} color={T.white30} style={{ marginRight: 10 }} />
                  <TextInput style={s.input} placeholder={`e.g. ${currentPrice ? formatNumber(currentPrice) : "0.00"}`} placeholderTextColor={T.white30} keyboardType="numeric" value={customPrice} onChangeText={setCustomPrice} onFocus={() => setFocusedInput("limitPrice")} onBlur={() => setFocusedInput(null)} />
                </View>
              </View>
            )}

            {/* % Toggle */}
            <View style={s.percentRow}>
              <Text style={s.fieldLabel}>Use % of Balance</Text>
              <Switch value={usePercentage} onValueChange={setUsePercentage} trackColor={{ false: T.border, true: T.greenBorder }} thumbColor={usePercentage ? T.greenText : T.white30} />
            </View>
            {usePercentage && (
              <View style={s.pctBtns}>
                {[25, 50, 75, 100].map(p => (
                  <TouchableOpacity key={p} style={[s.pctBtn, percentage === p && s.pctBtnActive]} onPress={() => setPercentage(p)}>
                    <Text style={[s.pctBtnText, percentage === p && s.pctBtnTextActive]}>{p}%</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Amount */}
            <View style={s.fieldWrap}>
              <Text style={s.fieldLabel}>Amount ({symbol.toUpperCase()})</Text>
              <View style={[s.inputWrap, focusedInput === "amount" && s.inputFocused]}>
                <Ionicons name="layers-outline" size={16} color={T.white30} style={{ marginRight: 10 }} />
                <TextInput style={[s.input, usePercentage && { color: T.white30 }]} placeholder="Enter amount" placeholderTextColor={T.white30} keyboardType="numeric" value={tradeAmount} onChangeText={setTradeAmount} editable={!usePercentage} onFocus={() => setFocusedInput("amount")} onBlur={() => setFocusedInput(null)} />
              </View>
              {symbolInfo && <Text style={s.stepHint}>Step size: {symbolInfo.stepSize}</Text>}
            </View>

            {/* Place Order */}
            <TouchableOpacity style={s.placeOrderBtn} onPress={handleTrade} disabled={loading || !symbolInfo || unsupportedSymbol} activeOpacity={0.85}>
              <View style={[s.placeOrderInner, { backgroundColor: side === "BUY" ? T.greenText : T.redText }]}>
                {loading
                  ? <ActivityIndicator color={T.white} />
                  : <>
                    <Ionicons name={side === "BUY" ? "trending-up" : "trending-down"} size={18} color={T.bg} />
                    <Text style={s.placeOrderText}>{side === "BUY" ? "Place Buy Order" : "Place Sell Order"}</Text>
                  </>
                }
              </View>
            </TouchableOpacity>

            {!!orderMsg && (
              <View style={[s.resultBanner, { backgroundColor: orderSuccess ? T.greenDim : T.redDim, borderColor: orderSuccess ? T.greenBorder : T.redBorder }]}>
                <Ionicons name={orderSuccess ? "checkmark-circle" : "alert-circle"} size={16} color={orderSuccess ? T.greenText : T.redText} />
                <Text style={[s.resultText, { color: orderSuccess ? T.greenText : T.redText }]}>{orderMsg}</Text>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Edit Modal */}
      <Modal visible={editModal} animationType="slide" transparent>
        <View style={ms.overlay}>
          <View style={ms.card}>
            <LinearGradient colors={[T.shine, T.shineZero]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 20 }]} pointerEvents="none" />
            <View style={ms.header}>
              <Text style={ms.title}>Edit Limit Order</Text>
              <TouchableOpacity onPress={() => setEditModal(false)} style={ms.closeBtn}>
                <Ionicons name="close" size={20} color={T.white60} />
              </TouchableOpacity>
            </View>
            {[{ label: "New Price (USDT)", val: editPrice, set: t => setEditPrice(t.replace(/[^0-9.]/g, "")) }, { label: "New Quantity", val: editQty, set: t => setEditQty(t.replace(/[^0-9.]/g, "")) }].map((f, i) => (
              <View key={i} style={{ marginBottom: 16 }}>
                <Text style={ms.label}>{f.label}</Text>
                <View style={ms.inputWrap}>
                  <TextInput style={ms.input} placeholder={f.label} placeholderTextColor={T.white30} value={f.val} keyboardType="numeric" onChangeText={f.set} />
                </View>
              </View>
            ))}
            <View style={ms.btnRow}>
              <TouchableOpacity onPress={() => setEditModal(false)} style={ms.cancelBtn}>
                <Text style={ms.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmEdit} style={ms.saveBtn}>
                <View style={ms.saveBtnInner}><Text style={ms.saveText}>Save Changes</Text></View>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.bg },
  navBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: W * 0.04, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: T.border },
  backBtn: { width: 38, height: 38, borderRadius: 11, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border, justifyContent: "center", alignItems: "center" },
  navCenter: { flex: 1, alignItems: "center" },
  navTitle: { fontSize: 16, fontWeight: "700", color: T.white, letterSpacing: -0.2 },
  navSub: { fontSize: 11, color: T.white30, marginTop: 2 },
  historyBtn: { width: 38, height: 38, borderRadius: 11, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border, justifyContent: "center", alignItems: "center" },

  priceCard: { margin: W * 0.04, backgroundColor: T.glass, borderRadius: 16, borderWidth: 1, borderColor: T.borderMid, paddingVertical: 20, paddingHorizontal: 20, alignItems: "center", overflow: "hidden" },
  priceLabel: { fontSize: 12, color: T.white30, fontWeight: "500", letterSpacing: 0.5, marginBottom: 8 },
  priceValue: { fontSize: 32, fontWeight: "700", color: T.white, letterSpacing: -1, marginBottom: 10 },
  changePill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10, borderWidth: 1 },
  changePillGreen: { backgroundColor: T.greenDim, borderColor: T.greenBorder },
  changePillRed: { backgroundColor: T.redDim, borderColor: T.redBorder },
  changeText: { fontSize: 13, fontWeight: "600" },

  timeBar: { flexDirection: "row", marginHorizontal: W * 0.04, backgroundColor: T.glass, borderRadius: 12, borderWidth: 1, borderColor: T.border, padding: 4, marginBottom: 12 },
  timeBtn: { flex: 1, paddingVertical: 7, borderRadius: 9, alignItems: "center" },
  timeBtnActive: { backgroundColor: T.glassHi, borderWidth: 1, borderColor: T.borderMid },
  timeBtnText: { fontSize: 12, color: T.white30, fontWeight: "500" },
  timeBtnTextActive: { color: T.white, fontWeight: "600" },

  chartWrap: { marginHorizontal: W * 0.04, backgroundColor: T.glass, borderRadius: 14, borderWidth: 1, borderColor: T.border, padding: W * 0.04, marginBottom: 16, overflow: "hidden" },
  chartPlaceholder: { height: 180, justifyContent: "center", alignItems: "center" },
  chartEmpty: { color: T.white30, fontSize: 13 },

  balanceRow: { flexDirection: "row", marginHorizontal: W * 0.04, gap: 10, marginBottom: 16 },
  balanceCard: { flex: 1, backgroundColor: T.glass, borderRadius: 14, borderWidth: 1, borderColor: T.border, paddingVertical: 14, paddingHorizontal: 14, overflow: "hidden" },
  balanceLabel: { fontSize: 11, color: T.white30, fontWeight: "500", marginBottom: 6, letterSpacing: 0.3 },
  balanceValue: { fontSize: 15, fontWeight: "600", color: T.white, letterSpacing: -0.3 },

  warningBanner: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,200,0,0.06)", borderRadius: 10, borderWidth: 1, borderColor: "rgba(255,200,0,0.15)", marginHorizontal: W * 0.04, padding: 12, gap: 8, marginBottom: 12 },
  warningText: { fontSize: 12, color: "rgba(255,200,0,0.8)", flex: 1 },

  tradeSection: { marginHorizontal: W * 0.04, gap: 14, marginBottom: 40 },

  sideToggle: { flexDirection: "row", backgroundColor: T.glass, borderRadius: 13, borderWidth: 1, borderColor: T.border, padding: 4 },
  sideBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: 10 },
  sideBuyActive: { backgroundColor: T.greenActive, borderWidth: 1, borderColor: T.greenBorder },
  sideSellActive: { backgroundColor: T.redActive, borderWidth: 1, borderColor: T.redBorder },
  sideBtnText: { fontSize: 14, fontWeight: "600", color: T.white30 },

  typeToggle: { flexDirection: "row", gap: 8 },
  typeBtn: { flex: 1, paddingVertical: 10, borderRadius: 11, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border, alignItems: "center" },
  typeBtnActive: { backgroundColor: T.glassHi, borderColor: T.borderHi },
  typeBtnText: { fontSize: 13, color: T.white30, fontWeight: "500" },
  typeBtnTextActive: { color: T.white, fontWeight: "600" },

  fieldWrap: { gap: 8 },
  fieldLabel: { fontSize: 11, color: T.white30, fontWeight: "600", letterSpacing: 0.7, textTransform: "uppercase" },
  inputWrap: { flexDirection: "row", alignItems: "center", backgroundColor: T.glass, borderRadius: 13, borderWidth: 1, borderColor: T.border, paddingHorizontal: 14, height: 50 },
  inputFocused: { borderColor: T.borderFocus, backgroundColor: T.glassHi },
  input: { flex: 1, color: T.white, fontSize: 15 },
  stepHint: { fontSize: 11, color: T.white30 },

  percentRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pctBtns: { flexDirection: "row", gap: 8 },
  pctBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border, alignItems: "center" },
  pctBtnActive: { backgroundColor: T.glassHi, borderColor: T.borderMid },
  pctBtnText: { fontSize: 13, color: T.white30, fontWeight: "500" },
  pctBtnTextActive: { color: T.white, fontWeight: "600" },

  placeOrderBtn: { borderRadius: 14, overflow: "hidden" },
  placeOrderInner: { height: 54, borderRadius: 14, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 },
  placeOrderText: { fontSize: 16, fontWeight: "700", color: T.bg, letterSpacing: -0.2 },

  resultBanner: { flexDirection: "row", alignItems: "center", borderRadius: 11, borderWidth: 1, padding: 12, gap: 8 },
  resultText: { fontSize: 13, fontWeight: "500", flex: 1 },
});

const ms = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  card: { backgroundColor: "#0D0D0D", borderRadius: 20, borderWidth: 1, borderColor: T.borderMid, padding: 24, margin: 12, overflow: "hidden" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 22 },
  title: { fontSize: 17, fontWeight: "700", color: T.white, letterSpacing: -0.2 },
  closeBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border, justifyContent: "center", alignItems: "center" },
  label: { fontSize: 11, color: T.white30, fontWeight: "600", letterSpacing: 0.7, textTransform: "uppercase", marginBottom: 8 },
  inputWrap: { backgroundColor: T.glass, borderRadius: 12, borderWidth: 1, borderColor: T.border, paddingHorizontal: 14, height: 50, justifyContent: "center" },
  input: { color: T.white, fontSize: 15 },
  btnRow: { flexDirection: "row", gap: 10, marginTop: 6 },
  cancelBtn: { flex: 1, paddingVertical: 13, borderRadius: 12, backgroundColor: T.glass, borderWidth: 1, borderColor: T.border, alignItems: "center" },
  cancelText: { fontSize: 14, color: T.white60, fontWeight: "500" },
  saveBtn: { flex: 1, borderRadius: 12, overflow: "hidden" },
  saveBtnInner: { paddingVertical: 13, backgroundColor: T.white, borderRadius: 12, alignItems: "center" },
  saveText: { fontSize: 14, fontWeight: "700", color: T.bg },
});