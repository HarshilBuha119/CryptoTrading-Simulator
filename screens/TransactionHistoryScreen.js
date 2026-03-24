import { BINANCE_API_KEY, BINANCE_SECRET_KEY } from "@env";
import { Ionicons } from "@expo/vector-icons";
import CryptoJS from "crypto-js";
import { LinearGradient } from "expo-linear-gradient";
import * as Notifications from "expo-notifications";
import { useState } from "react";
import {
  Alert, Dimensions, Modal, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTransactions } from "../context/TransactionsContext";

const { width: W } = Dimensions.get("window");
const BASE_URL_TESTNET = "https://testnet.binance.vision/api/v3";

const T = {
  bg:"#000000",glass:"rgba(255,255,255,0.04)",glassHi:"rgba(255,255,255,0.07)",
  border:"rgba(255,255,255,0.07)",borderMid:"rgba(255,255,255,0.11)",borderHi:"rgba(255,255,255,0.18)",
  shine:"rgba(255,255,255,0.08)",shineZero:"rgba(255,255,255,0.00)",
  white:"#FFFFFF",white60:"rgba(255,255,255,0.60)",white30:"rgba(255,255,255,0.30)",white12:"rgba(255,255,255,0.12)",
  greenText:"#30D158",greenDim:"rgba(52,199,89,0.10)",greenBorder:"rgba(52,199,89,0.20)",
  redText:"#FF453A",redDim:"rgba(255,59,48,0.10)",redBorder:"rgba(255,59,48,0.20)",
  yellowText:"rgba(255,200,0,0.80)",yellowDim:"rgba(255,200,0,0.08)",yellowBorder:"rgba(255,200,0,0.18)",
};

const getStatusTokens=(status)=>{
  if(status==="FILLED") return{color:T.greenText,bg:T.greenDim,border:T.greenBorder};
  if(status==="CANCELED") return{color:T.redText,bg:T.redDim,border:T.redBorder};
  return{color:T.yellowText,bg:T.yellowDim,border:T.yellowBorder};
};

function trimZeros(num){if(isNaN(num))return"0.00";return Number(num).toFixed(2);}
const formatNumber=trimZeros;
const adjustQuantity=(qty,step)=>{if(!step||isNaN(qty)||isNaN(step))return qty;const precision=Math.log10(1/step);const val=Math.floor(qty/step)*step;return val.toFixed(precision<0?0:precision).replace(/\.?0+$/,"");};

async function signedRequest(method,endpoint,params={}){
  const timestamp=Date.now();let qs=`timestamp=${timestamp}&${new URLSearchParams(params).toString()}`;
  const sig=CryptoJS.HmacSHA256(qs,BINANCE_SECRET_KEY).toString(CryptoJS.enc.Hex);qs+=`&signature=${sig}`;
  const url=`${BASE_URL_TESTNET}/${endpoint}?${qs}`;
  const res=await fetch(url,{method,headers:{"X-MBX-APIKEY":BINANCE_API_KEY}});
  let out;try{out=await res.json();}catch{out={};}
  if(!res.ok)throw new Error(out.msg||JSON.stringify(out)||"Binance error");return out;
}

export default function TransactionHistoryScreen({ navigation }) {
  const{transactions,setTransactions}=useTransactions();
  const[editModal,setEditModal]=useState(false);
  const[editOrderItem,setEditOrderItem]=useState(null);
  const[editPrice,setEditPrice]=useState("");
  const[editQty,setEditQty]=useState("");
  const[editStepSize,setEditStepSize]=useState(0);
  const[filter,setFilter]=useState("ALL");

  const sorted=transactions.slice().sort((a,b)=>(b.time||0)-(a.time||0));
  const filtered=filter==="ALL"?sorted:sorted.filter(o=>o.status===filter);
  const groups={};filtered.forEach(o=>{const d=new Date(o.time||0).toDateString();if(!groups[d])groups[d]=[];groups[d].push(o);});
  const counts={ALL:sorted.length};sorted.forEach(o=>{counts[o.status]=(counts[o.status]||0)+1;});

  const cancelOrder=async(order)=>{
    try{
      await signedRequest("DELETE","order",{symbol:order.symbol,orderId:order.orderId});
      setTransactions(txArr=>txArr.map(o=>o.orderId===order.orderId?{...o,status:"CANCELED"}:o));
      await Notifications.scheduleNotificationAsync({content:{title:"Order Cancelled",body:`Cancelled: ${order.symbol} @ ${formatNumber(order.price)}`},trigger:null});
      return true;
    }catch(e){Alert.alert("Error",e.message||"Error cancelling order");return false;}
  };
  const openEdit=(order)=>{setEditOrderItem(order);setEditPrice(formatNumber(order.price));setEditQty(formatNumber(order.quantity||order.origQty));setEditStepSize(order.stepSize||0.000001);setEditModal(true);};
  const confirmEdit=async()=>{
    const price=parseFloat(editPrice),qty=parseFloat(editQty);
    if(isNaN(price)||price<=0){Alert.alert("Edit Error","Enter a valid price.");return;}
    if(isNaN(qty)||qty<=0){Alert.alert("Edit Error","Enter a valid quantity.");return;}
    await cancelOrder(editOrderItem);
    try{
      const op={symbol:editOrderItem.symbol,side:editOrderItem.side,type:"LIMIT",quantity:adjustQuantity(qty,editStepSize),price:price.toFixed(8).replace(/\.?0+$/,""),timeInForce:"GTC"};
      const result=await signedRequest("POST","order",op);
      const no={...op,orderId:result.orderId,status:"NEW",time:Date.now(),stepSize:editStepSize};
      setTransactions(prev=>prev.map(o=>o.orderId===editOrderItem.orderId?no:o));
      await Notifications.scheduleNotificationAsync({content:{title:"Order Edited",body:`Updated: ${op.symbol} ${op.side} @ ${op.price}`},trigger:null});
    }catch(err){Alert.alert("Edit Failed",err.message||"Edit failed");}
    finally{setEditModal(false);}
  };

  return (
    <SafeAreaView style={s.safe}>
      {/* Nav */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={()=>navigation.goBack()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={19} color={T.white}/>
        </TouchableOpacity>
        <Text style={s.navTitle}>Transactions</Text>
        <View style={s.countBadge}><Text style={s.countText}>{sorted.length}</Text></View>
      </View>

      {/* Filter Tabs */}
      <View style={s.filterRow}>
        {["ALL","NEW","FILLED","CANCELED"].map(f=>(
          <TouchableOpacity key={f} style={[s.filterTab,filter===f&&s.filterTabActive]} onPress={()=>setFilter(f)}>
            <Text style={[s.filterText,filter===f&&s.filterTextActive]}>
              {f}{counts[f]?` (${counts[f]})`:``}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={s.list} showsVerticalScrollIndicator={false}>
        {Object.entries(groups).map(([date,orders])=>(
          <View key={date}>
            <Text style={s.groupDate}>{date}</Text>
            {orders.map(order=>{
              const st=getStatusTokens(order.status);const isBuy=order.side==="BUY";
              return(
                <View key={order.orderId} style={[s.card,{borderLeftColor:st.color}]}>
                  <LinearGradient colors={[T.shine,T.shineZero]} start={{x:0,y:0}} end={{x:0,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:14}]} pointerEvents="none"/>
                  {/* Top */}
                  <View style={s.cardTop}>
                    <View style={[s.sideTag,{backgroundColor:isBuy?T.greenDim:T.redDim,borderColor:isBuy?T.greenBorder:T.redBorder}]}>
                      <Text style={[s.sideTagText,{color:isBuy?T.greenText:T.redText}]}>{order.side}</Text>
                    </View>
                    <Text style={s.cardSymbol}>{order.symbol}</Text>
                    <View style={[s.statusBadge,{backgroundColor:st.bg,borderColor:st.border}]}>
                      <Text style={[s.statusText,{color:st.color}]}>{order.status}</Text>
                    </View>
                  </View>
                  {/* Data */}
                  <View style={s.dataRow}>
                    {[{l:"TYPE",v:order.type},{l:"PRICE",v:`$${formatNumber(order.price)}`},{l:"QTY",v:formatNumber(order.quantity||order.origQty)}].map((item,i,arr)=>(
                      <View key={i} style={{flexDirection:"row",alignItems:"center"}}>
                        <View style={s.dataCell}>
                          <Text style={s.dataLabel}>{item.l}</Text>
                          <Text style={s.dataValue}>{item.v}</Text>
                        </View>
                        {i<arr.length-1&&<View style={s.dataDiv}/>}
                      </View>
                    ))}
                  </View>
                  <Text style={s.timeText}>{order.time?new Date(order.time).toLocaleString():"--"}</Text>
                  {order.type==="LIMIT"&&order.status==="NEW"&&(
                    <View style={s.actionRow}>
                      <TouchableOpacity onPress={()=>cancelOrder(order)} style={s.cancelBtn} activeOpacity={0.7}>
                        <Ionicons name="close" size={13} color={T.redText}/>
                        <Text style={[s.actionBtnText,{color:T.redText}]}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={()=>openEdit(order)} style={s.editBtn} activeOpacity={0.7}>
                        <Ionicons name="pencil" size={13} color={T.white60}/>
                        <Text style={[s.actionBtnText,{color:T.white60}]}>Edit</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ))}
        {filtered.length===0&&(
          <View style={s.empty}>
            <View style={s.emptyIcon}><Ionicons name="document-text-outline" size={32} color={T.white30}/></View>
            <Text style={s.emptyTitle}>No Transactions</Text>
            <Text style={s.emptySub}>{filter==="ALL"?"Start trading to see your history here.":`No ${filter.toLowerCase()} orders found.`}</Text>
          </View>
        )}
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={editModal} animationType="slide" transparent>
        <View style={ms.overlay}>
          <View style={ms.card}>
            <LinearGradient colors={[T.shine,T.shineZero]} start={{x:0,y:0}} end={{x:0,y:1}} style={[StyleSheet.absoluteFill,{borderRadius:20}]} pointerEvents="none"/>
            <View style={ms.header}>
              <Text style={ms.title}>Edit Limit Order</Text>
              <TouchableOpacity onPress={()=>setEditModal(false)} style={ms.closeBtn}>
                <Ionicons name="close" size={18} color={T.white60}/>
              </TouchableOpacity>
            </View>
            {[{label:"New Price (USDT)",val:editPrice,set:t=>setEditPrice(t.replace(/[^0-9.]/g,""))},{label:"New Quantity",val:editQty,set:t=>setEditQty(t.replace(/[^0-9.]/g,""))}].map((f,i)=>(
              <View key={i} style={{marginBottom:16}}>
                <Text style={ms.label}>{f.label}</Text>
                <View style={ms.inputWrap}><TextInput style={ms.input} placeholder={f.label} placeholderTextColor={T.white30} value={f.val} keyboardType="numeric" onChangeText={f.set}/></View>
              </View>
            ))}
            <View style={ms.btnRow}>
              <TouchableOpacity onPress={()=>setEditModal(false)} style={ms.cancelBtn}><Text style={ms.cancelText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity onPress={confirmEdit} style={ms.saveBtn}><View style={ms.saveInner}><Text style={ms.saveText}>Save Changes</Text></View></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s=StyleSheet.create({
  safe:{flex:1,backgroundColor:T.bg},
  list:{paddingHorizontal:W*0.04,paddingBottom:100},
  navBar:{flexDirection:"row",alignItems:"center",paddingHorizontal:W*0.04,paddingVertical:18,borderBottomWidth:1,borderBottomColor:T.border},
  backBtn:{width:38,height:38,borderRadius:11,backgroundColor:T.glass,borderWidth:1,borderColor:T.border,justifyContent:"center",alignItems:"center"},
  navTitle:{flex:1,fontSize:18,fontWeight:"700",color:T.white,letterSpacing:-0.2,textAlign:"center"},
  countBadge:{width:38,height:38,borderRadius:11,backgroundColor:T.glass,borderWidth:1,borderColor:T.border,justifyContent:"center",alignItems:"center"},
  countText:{fontSize:13,fontWeight:"600",color:T.white60},
  filterRow:{flexDirection:"row",paddingHorizontal:W*0.04,paddingVertical:12,gap:8},
  filterTab:{flex:1,paddingVertical:8,borderRadius:10,backgroundColor:T.glass,borderWidth:1,borderColor:T.border,alignItems:"center"},
  filterTabActive:{backgroundColor:T.glassHi,borderColor:T.borderMid},
  filterText:{fontSize:11,color:T.white30,fontWeight:"500"},
  filterTextActive:{color:T.white,fontWeight:"600"},
  groupDate:{fontSize:12,color:T.white30,fontWeight:"600",letterSpacing:0.5,marginTop:20,marginBottom:8,textTransform:"uppercase"},
  card:{backgroundColor:T.glass,borderRadius:14,borderWidth:1,borderColor:T.border,borderLeftWidth:3,paddingHorizontal:16,paddingVertical:14,marginBottom:8,overflow:"hidden"},
  cardTop:{flexDirection:"row",alignItems:"center",gap:8,marginBottom:12},
  sideTag:{paddingHorizontal:8,paddingVertical:3,borderRadius:6,borderWidth:1},
  sideTagText:{fontSize:10,fontWeight:"700",letterSpacing:0.5},
  cardSymbol:{flex:1,fontSize:14,fontWeight:"600",color:T.white,letterSpacing:-0.1},
  statusBadge:{paddingHorizontal:8,paddingVertical:3,borderRadius:6,borderWidth:1},
  statusText:{fontSize:10,fontWeight:"700",letterSpacing:0.5},
  dataRow:{flexDirection:"row",alignItems:"center",marginBottom:10},
  dataCell:{flex:1,alignItems:"center",gap:3},
  dataLabel:{fontSize:9,color:T.white30,fontWeight:"700",letterSpacing:1.0},
  dataValue:{fontSize:13,fontWeight:"600",color:T.white,letterSpacing:-0.1},
  dataDiv:{width:1,height:28,backgroundColor:T.border,marginHorizontal:4},
  timeText:{fontSize:11,color:T.white30,fontWeight:"400"},
  actionRow:{flexDirection:"row",gap:8,marginTop:12},
  cancelBtn:{flex:1,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:5,paddingVertical:8,borderRadius:9,backgroundColor:T.redDim,borderWidth:1,borderColor:T.redBorder},
  editBtn:{flex:1,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:5,paddingVertical:8,borderRadius:9,backgroundColor:T.glass,borderWidth:1,borderColor:T.borderMid},
  actionBtnText:{fontSize:12,fontWeight:"600"},
  empty:{alignItems:"center",paddingTop:60,gap:14},
  emptyIcon:{width:70,height:70,borderRadius:35,backgroundColor:T.glass,borderWidth:1,borderColor:T.border,justifyContent:"center",alignItems:"center"},
  emptyTitle:{fontSize:18,fontWeight:"600",color:T.white,letterSpacing:-0.2},
  emptySub:{fontSize:13,color:T.white30,textAlign:"center",maxWidth:W*0.65,lineHeight:19},
});
const ms=StyleSheet.create({
  overlay:{flex:1,backgroundColor:"rgba(0,0,0,0.75)",justifyContent:"flex-end"},
  card:{backgroundColor:"#0D0D0D",borderRadius:20,borderWidth:1,borderColor:T.borderMid,padding:24,margin:12,overflow:"hidden"},
  header:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:22},
  title:{fontSize:17,fontWeight:"700",color:T.white,letterSpacing:-0.2},
  closeBtn:{width:34,height:34,borderRadius:10,backgroundColor:T.glass,borderWidth:1,borderColor:T.border,justifyContent:"center",alignItems:"center"},
  label:{fontSize:11,color:T.white30,fontWeight:"600",letterSpacing:0.7,textTransform:"uppercase",marginBottom:8},
  inputWrap:{backgroundColor:T.glass,borderRadius:12,borderWidth:1,borderColor:T.border,paddingHorizontal:14,height:50,justifyContent:"center"},
  input:{color:T.white,fontSize:15},
  btnRow:{flexDirection:"row",gap:10,marginTop:6},
  cancelBtn:{flex:1,paddingVertical:13,borderRadius:12,backgroundColor:T.glass,borderWidth:1,borderColor:T.border,alignItems:"center"},
  cancelText:{fontSize:14,color:T.white60,fontWeight:"500"},
  saveBtn:{flex:1,borderRadius:12,overflow:"hidden"},
  saveInner:{paddingVertical:13,backgroundColor:T.white,borderRadius:12,alignItems:"center"},
  saveText:{fontSize:14,fontWeight:"700",color:T.bg},
});

``