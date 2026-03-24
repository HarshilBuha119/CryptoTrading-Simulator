import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator, Dimensions, FlatList, Keyboard, KeyboardAvoidingView,
    Platform, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { T } from "../theme";

const { width: W } = Dimensions.get("window");
const OPENROUTER_API_KEY = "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";
const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const COHERE_API_KEY = "gobWynVh2p7RXRqbdLz6JWy2bd5PimCHh5SGCqUA";
const COHERE_EMBED_ENDPOINT = "https://api.cohere.ai/v1/embed";
const BINANCE_API = "https://api.binance.com/api/v3";
const COINGECKO_API = "https://api.coingecko.com/api/v3";

const formatPrice = (price) => {
    if (typeof price !== "number") return "N/A";
    return price < 0.01 ? price.toFixed(8) : price.toFixed(2);
};

export default function RAGCryptoChat() {
    const [messages, setMessages] = useState([{
        text: "Hello! I'm your crypto AI assistant with real-time data access. Ask me about any cryptocurrency prices, trends, or analysis!",
        fromAI: true, timestamp: new Date().toISOString(),
    }]);
    const [input, setInput] = useState("");
    const [sending, setSending] = useState(false);
    const [knowledgeBase, setKnowledgeBase] = useState([]);
    const [topCryptos, setTopCryptos] = useState([]);
    const [isLoadingData, setIsLoadingData] = useState(false);
    const [focused, setFocused] = useState(false);
    const flatListRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => { initializeKnowledgeBase(); const iv = setInterval(initializeKnowledgeBase, 300000); return () => clearInterval(iv); }, []);
    useEffect(() => { if (messages.length > 0) setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 300); }, [messages]);

    const fetchTopCryptos = async () => {
        try {
            const r = await fetch(`${COINGECKO_API}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1&sparkline=false&price_change_percentage=1h,24h,7d`);
            if (!r.ok) throw new Error(); return await r.json();
        } catch { return []; }
    };
    const fetchBinancePrice = async (symbol) => {
        try {
            for (const pair of [`${symbol}USDT`, `${symbol}BUSD`, `${symbol}BTC`]) {
                try {
                    const r = await fetch(`${BINANCE_API}/ticker/24hr?symbol=${pair}`);
                    if (r.ok) { const d = await r.json(); if (d.symbol) return { symbol: pair, price: parseFloat(d.lastPrice), change24h: parseFloat(d.priceChangePercent), volume: parseFloat(d.volume), high24h: parseFloat(d.highPrice), low24h: parseFloat(d.lowPrice) }; }
                } catch { continue; }
            } return null;
        } catch { return null; }
    };
    const searchCoinGecko = async (query) => {
        try {
            const sr = await (await fetch(`${COINGECKO_API}/search?query=${query}`)).json();
            if (sr.coins?.length > 0) { const d = await (await fetch(`${COINGECKO_API}/coins/${sr.coins[0].id}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false`)).json(); return { name: d.name, symbol: d.symbol.toUpperCase(), price: d.market_data.current_price.usd, change24h: d.market_data.price_change_percentage_24h_in_currency.usd, marketCap: d.market_data.market_cap.usd, volume: d.market_data.total_volume.usd, high24h: d.market_data.high_24h.usd, low24h: d.market_data.low_24h.usd }; }
            return null;
        } catch { return null; }
    };
    const getTopGainers = (n = 5) => {
        if (topCryptos.length === 0) return "Real-time market data is not yet loaded. Please try again in a moment.";
        const gainers = topCryptos.filter(c => c.price_change_percentage_24h > 0).sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h).slice(0, n);
        if (gainers.length === 0) return "There are currently no gainers in the top 20 list over the last 24 hours.";
        return `Top ${gainers.length} gainers (24h):\n\n${gainers.map((c, i) => `${i + 1}. ${c.name} (${c.symbol.toUpperCase()}): $${formatPrice(c.current_price)} (+${c.price_change_percentage_24h.toFixed(2)}%)`).join("\n")}`;
    };
    const initializeKnowledgeBase = async () => {
        setIsLoadingData(true); const kb = [];
        try {
            const fc = await fetchTopCryptos(); setTopCryptos(fc);
            if (fc.length > 0) { const tmc = fc.reduce((s, c) => s + (c.market_cap || 0), 0); kb.push({ id: 1, text: `Crypto market cap top ${fc.length} coins: $${(tmc / 1e9).toFixed(2)}B`, category: "market" }); }
            for (const c of fc) { const pc = c.price_change_percentage_24h; const trend = pc > 0 ? "bullish" : "bearish"; kb.push({ id: kb.length + 1, text: `${c.name} (${c.symbol.toUpperCase()}) at $${formatPrice(c.current_price)} with ${Math.abs(pc).toFixed(2)}% ${pc > 0 ? "gain" : "loss"} 24h, ${trend}. MCap: $${((c.market_cap || 0) / 1e9).toFixed(2)}B.`, category: "price", symbol: c.symbol }); if (Math.abs(pc) > 5) kb.push({ id: kb.length + 1, text: `${c.symbol.toUpperCase()} showing ${Math.abs(pc) > 10 ? "extreme" : "significant"} volatility ${pc.toFixed(2)}% — ${pc > 0 ? "buying" : "selling"} pressure.`, category: "analysis", symbol: c.symbol }); }
            const gainers = fc.filter(c => c.price_change_percentage_24h > 0).length; kb.push({ id: kb.length + 1, text: `Market sentiment: ${gainers}/${fc.length} coins green (${(gainers / fc.length * 100).toFixed(0)}% gainers). ${gainers > fc.length - gainers ? "Positive" : "Negative"} overall sentiment.`, category: "sentiment" });
            setKnowledgeBase(kb);
        } catch { setKnowledgeBase([{ id: 1, text: "Cryptocurrency market active. Real-time data temporarily unavailable.", category: "general" }]); setTopCryptos([]); }
        finally { setIsLoadingData(false); }
    };
    const cosineSimilarity = (a, b) => { if (!a || !b || a.length !== b.length) return 0; const dot = a.reduce((s, v, i) => s + v * b[i], 0); const mA = Math.sqrt(a.reduce((s, v) => s + v * v, 0)); const mB = Math.sqrt(b.reduce((s, v) => s + v * v, 0)); if (mA === 0 || mB === 0) return 0; return dot / (mA * mB); };
    const retrieveRelevantDocs = async (query, k = 3) => {
        if (knowledgeBase.length === 0) await initializeKnowledgeBase();
        try {
            const texts = [query, ...knowledgeBase.map(d => d.text)];
            const r = await fetch(COHERE_EMBED_ENDPOINT, { method: "POST", headers: { "Authorization": `Bearer ${COHERE_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: "embed-english-v2.0", texts }) });
            if (!r.ok) throw new Error();
            const data = await r.json(); const qe = data.embeddings[0]; const de = data.embeddings.slice(1);
            return knowledgeBase.map((d, i) => ({ ...d, score: cosineSimilarity(qe, de[i]) })).sort((a, b) => b.score - a.score).slice(0, k).map(d => d.text).join("\n\n");
        } catch {
            const kw = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
            return knowledgeBase.filter(d => kw.some(k => d.text.toLowerCase().includes(k))).slice(0, k).map(d => d.text).join("\n\n");
        }
    };
    const extractCryptoSymbols = (text) => {
        const map = { bitcoin: "BTC", btc: "BTC", ethereum: "ETH", eth: "ETH", binance: "BNB", bnb: "BNB", cardano: "ADA", ada: "ADA", solana: "SOL", sol: "SOL", ripple: "XRP", xrp: "XRP", polkadot: "DOT", dot: "DOT", dogecoin: "DOGE", doge: "DOGE", polygon: "MATIC", matic: "MATIC", avalanche: "AVAX", avax: "AVAX", chainlink: "LINK", link: "LINK", pepe: "PEPE", hemi: "HEMI" };
        const found = [];
        for (const w of text.toLowerCase().split(/\s+/)) { if (map[w]) found.push(map[w]); }
        found.push(...text.split(/\s+/).filter(w => w.length >= 3 && w.length <= 5 && /^[A-Z]{3,5}$/.test(w)));
        return [...new Set(found)];
    };
    const isPriceQuery = (t) => ["price", "cost", "worth", "value", "trading", "how much", "current", "now", "today", "usd", "usdt"].some(k => t.toLowerCase().includes(k));
    const isTopGainersQuery = (t) => ["top gainers", "biggest movers up", "24h gainers"].some(k => t.toLowerCase().includes(k));

    const sendMessage = async () => {
        if (!input.trim() || sending) return;
        const userMsg = { text: input.trim(), fromAI: false, timestamp: new Date().toISOString() };
        setMessages(prev => [...prev, userMsg]);
        const currentInput = input.trim(); setInput(""); setSending(true); Keyboard.dismiss();
        try {
            if (isTopGainersQuery(currentInput)) { setMessages(prev => [...prev, { text: getTopGainers(5), fromAI: true, timestamp: new Date().toISOString() }]); return; }
            let additionalContext = "";
            if (isPriceQuery(currentInput)) {
                const symbols = extractCryptoSymbols(currentInput);
                for (const symbol of symbols) {
                    let pd = await fetchBinancePrice(symbol); if (!pd) pd = await searchCoinGecko(symbol);
                    if (pd) { additionalContext += `\n${pd.symbol || symbol}: $${formatPrice(pd.price)}${pd.change24h !== undefined ? ` (${pd.change24h > 0 ? "+" : ""}${pd.change24h.toFixed(2)}% 24h)` : ""}${pd.volume ? `, vol $${(pd.volume / 1e6).toFixed(2)}M` : ""}`; }
                    else { additionalContext += `\n${symbol}: Price data unavailable.`; }
                }
            }
            const ragContext = await retrieveRelevantDocs(currentInput);
            const fullContext = ragContext + (additionalContext ? "\n\nReal-time Data:\n" + additionalContext : "");
            const messagesForAPI = [
                { role: "system", content: `You are an expert cryptocurrency analyst. Use this market data:\n${fullContext}\n\nBe concise, specific, and helpful.` },
                ...messages.slice(-5).map(m => ({ role: m.fromAI ? "assistant" : "user", content: m.text })),
                { role: "user", content: currentInput },
            ];
            const r = await fetch(OPENROUTER_ENDPOINT, { method: "POST", headers: { Authorization: `Bearer ${OPENROUTER_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: "openai/gpt-3.5-turbo", messages: messagesForAPI, temperature: 0.7, max_tokens: 3000 }) });
            if (!r.ok) throw new Error(`API Error ${r.status}`);
            const data = await r.json();
            setMessages(prev => [...prev, { text: data?.choices?.[0]?.message?.content || "Could not process. Try again.", fromAI: true, timestamp: new Date().toISOString() }]);
        } catch (err) {
            setMessages(prev => [...prev, { text: "I encountered an issue. Please try again.", fromAI: true, timestamp: new Date().toISOString() }]);
        } finally { setSending(false); }
    };

    const renderMessage = ({ item }) => (
        <View style={[s.msgRow, item.fromAI ? s.msgRowAI : s.msgRowUser]}>
            {item.fromAI ? (
                <View style={s.aiBubble}>
                    <LinearGradient colors={[T.shine, T.shineZero]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 16 }]} pointerEvents="none" />
                    <View style={s.aiLabel}>
                        <Ionicons name="sparkles" size={13} color={T.white60} />
                        <Text style={s.aiLabelText}>AI Assistant</Text>
                        {isLoadingData && <ActivityIndicator size="small" color={T.white30} style={{ marginLeft: 4 }} />}
                    </View>
                    <Text style={s.aiBubbleText}>{item.text}</Text>
                </View>
            ) : (
                <View style={s.userBubble}>
                    <Text style={s.userBubbleText}>{item.text}</Text>
                </View>
            )}
        </View>
    );

    const renderHeader = () => (
        <View style={s.chatHeader}>
            <View style={s.chatHeaderLeft}>
                <Ionicons name="chatbubble-ellipses-outline" size={20} color={T.white60} />
                <Text style={s.chatHeaderTitle}>Crypto AI Chat</Text>
            </View>
            {isLoadingData && <View style={s.updatingBadge}><Text style={s.updatingText}>Updating...</Text></View>}
            <Text style={s.chatHeaderSub}>{knowledgeBase.length} knowledge items · Real-time data</Text>
        </View>
    );

    return (
        <SafeAreaView style={s.safe}>
            <KeyboardAvoidingView style={s.container} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 40 : 30}>
                <View style={s.inner}>
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        keyExtractor={(_, i) => i.toString()}
                        renderItem={renderMessage}
                        ListHeaderComponent={renderHeader}
                        contentContainerStyle={s.messagesList}
                        showsVerticalScrollIndicator={false}
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                        keyboardShouldPersistTaps="handled"
                    />

                    {/* Input Area */}
                    <View style={s.inputArea}>
                        {/* Quick Actions */}
                        <View style={s.quickActions}>
                            {[
                                { label: "BTC Price", q: "What's the current price of Bitcoin?" },
                                { label: "Top Gainers", q: "Show me top gainers today" },
                                { label: "Sentiment", q: "Market sentiment analysis" },
                                { label: "HEMI", q: "What's HEMI price?" },
                            ].map((a, i) => (
                                <TouchableOpacity key={i} style={s.quickBtn} onPress={() => setInput(a.q)} activeOpacity={0.7}>
                                    <Text style={s.quickBtnText}>{a.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* Input Row */}
                        <View style={[s.inputRow, focused && s.inputRowFocused]}>
                            <LinearGradient colors={[T.shine, T.shineZero]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 16 }]} pointerEvents="none" />
                            <TextInput
                                ref={inputRef}
                                style={s.textInput}
                                placeholder="Ask about any crypto..."
                                placeholderTextColor={T.white30}
                                value={input}
                                onChangeText={setInput}
                                multiline
                                maxLength={500}
                                returnKeyType="send"
                                onSubmitEditing={sendMessage}
                                onFocus={() => setFocused(true)}
                                onBlur={() => setFocused(false)}
                            />
                            <TouchableOpacity
                                style={[s.sendBtn, (sending || !input.trim()) && s.sendBtnDisabled]}
                                disabled={sending || !input.trim()}
                                onPress={sendMessage}
                                activeOpacity={0.8}
                            >
                                {sending
                                    ? <ActivityIndicator size="small" color={T.white30} />
                                    : <Ionicons name="arrow-up" size={18} color={(sending || !input.trim()) ? "rgba(255,255,255,0.25)" : T.bg} />
                                }
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    safe: { flex: 1, backgroundColor: T.bg },
    container: { flex: 1 },
    inner: { flex: 1 },
    messagesList: { paddingHorizontal: W * 0.04, paddingBottom: 16 },

    chatHeader: { paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: T.border, marginBottom: 16 },
    chatHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
    chatHeaderTitle: { fontSize: 18, fontWeight: "700", color: T.white, letterSpacing: -0.2 },
    updatingBadge: { backgroundColor: T.glass, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: T.border, marginLeft: 8 },
    updatingText: { fontSize: 10, color: T.white30, fontWeight: "600" },
    chatHeaderSub: { fontSize: 12, color: T.white30, marginTop: 2 },

    msgRow: { marginBottom: 12 },
    msgRowAI: { alignItems: "flex-start" },
    msgRowUser: { alignItems: "flex-end" },

    aiBubble: { backgroundColor: T.glass, borderRadius: 16, borderWidth: 1, borderColor: T.border, padding: 14, maxWidth: W * 0.82, overflow: "hidden" },
    aiLabel: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
    aiLabelText: { fontSize: 11, color: T.white30, fontWeight: "600", letterSpacing: 0.3 },
    aiBubbleText: { color: T.white60, fontSize: 14, lineHeight: 20 },

    userBubble: { backgroundColor: T.white, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, maxWidth: W * 0.75 },
    userBubbleText: { color: "#000000", fontSize: 14, lineHeight: 20, fontWeight: "500" },

    // Input
    inputArea: { paddingHorizontal: W * 0.04, paddingBottom: Platform.OS === "ios" ? 16 : 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: T.border, gap: 10 },
    quickActions: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
    quickBtn: { backgroundColor: T.glass, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: T.border },
    quickBtnText: { fontSize: 12, color: T.white60, fontWeight: "500" },
    inputRow: { flexDirection: "row", alignItems: "flex-end", backgroundColor: T.glass, borderRadius: 16, borderWidth: 1, borderColor: T.border, paddingHorizontal: 14, paddingVertical: 10, gap: 10, overflow: "hidden" },
    inputRowFocused: { borderColor: T.borderFocus },
    textInput: { flex: 1, color: T.white, fontSize: 14, maxHeight: 100, paddingTop: 2 },
    sendBtn: { width: 34, height: 34, borderRadius: 10, backgroundColor: T.white, justifyContent: "center", alignItems: "center" },
    sendBtnDisabled: { backgroundColor: T.glass },
});