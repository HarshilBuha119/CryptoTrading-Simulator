import { LinearGradient } from "expo-linear-gradient";
import { Dimensions, Image, StyleSheet, Text, View } from "react-native";
import { T } from "../theme";
const { width: W } = Dimensions.get("window");

export default function CoinCard({ coin }) {
  const isPositive = coin.price_change_percentage_24h >= 0;

  const formatPrice = (price) => {
    if (price === null || price === undefined || isNaN(price)) return "0.00";
    if (price >= 1000) return price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (price >= 1) return price.toFixed(2);
    return parseFloat(price.toPrecision(6)).toString();
  };

  const formatMarketCap = (cap) => {
    if (!cap) return "";
    if (cap >= 1e12) return `$${(cap / 1e12).toFixed(2)}T`;
    if (cap >= 1e9)  return `$${(cap / 1e9).toFixed(2)}B`;
    if (cap >= 1e6)  return `$${(cap / 1e6).toFixed(2)}M`;
    return `$${cap.toLocaleString()}`;
  };

  const changeColor  = isPositive ? T.greenText  : T.redText;
  const changeBg     = isPositive ? T.greenDim   : T.redDim;
  const changeBorder = isPositive ? T.greenBorder : T.redBorder;

  return (
    <View style={styles.shell}>
      <View style={styles.card}>
        <LinearGradient
          colors={[T.shine, T.shineZero]}
          start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 14 }]}
          pointerEvents="none"
        />
        <View style={styles.left}>
          <View style={styles.avatarRing}>
            <View style={styles.avatarInner}>
              <Image
                source={{ uri: coin.image }}
                style={styles.logo}
                defaultSource={require("../assets/favicon.png")}
              />
            </View>
          </View>
          <View style={styles.textBlock}>
            <Text numberOfLines={1} style={styles.name}>{coin.name}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.symbol}>{coin.symbol.toUpperCase()}</Text>
              {coin.market_cap_rank && (
                <View style={styles.rankPill}>
                  <Text style={styles.rankText}>#{coin.market_cap_rank}</Text>
                </View>
              )}
            </View>
            {coin.market_cap ? (
              <Text style={styles.marketCap}>{formatMarketCap(coin.market_cap)}</Text>
            ) : null}
          </View>
        </View>
        <View style={styles.right}>
          <Text style={styles.price}>${formatPrice(coin.current_price)}</Text>
          <View style={[styles.changePill, { backgroundColor: changeBg, borderColor: changeBorder }]}>
            <Text style={[styles.changeText, { color: changeColor }]}>
              {isPositive ? "↑" : "↓"} {Math.abs(coin.price_change_percentage_24h ?? 0).toFixed(2)}%
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    marginVertical: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: W * 0.04,
    paddingVertical: 14,
    backgroundColor: T.glass,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: T.border,
    overflow: "hidden",
  },
  left: { flexDirection: "row", alignItems: "center", flex: 1 },
  avatarRing: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: T.borderMid,
    backgroundColor: "rgba(255,255,255,0.05)",
    marginRight: 13,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInner: { width: 32, height: 32, borderRadius: 16, overflow: "hidden" },
  logo: { width: 32, height: 32, borderRadius: 16 },
  textBlock: { flex: 1 },
  name: {
    fontSize: 15,
    color: T.white,
    fontWeight: "600",
    letterSpacing: -0.1,
    marginBottom: 3,
    maxWidth: W * 0.38,
  },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  symbol: { fontSize: 12, color: T.white60, fontWeight: "500", letterSpacing: 0.5 },
  rankPill: {
    backgroundColor: T.white12,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },
  rankText: { fontSize: 9, color: T.white60, fontWeight: "600" },
  marketCap: { fontSize: 11, color: T.white30, fontWeight: "400" },
  right: { alignItems: "flex-end", gap: 7 },
  price: { fontSize: 16, fontWeight: "600", color: T.white, letterSpacing: -0.3 },
  changePill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 7, borderWidth: 1 },
  changeText: { fontSize: 11, fontWeight: "600", letterSpacing: 0.2 },
});