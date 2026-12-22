import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator, FlatList, Modal, Pressable, SafeAreaView, ScrollView,
  StatusBar, StyleSheet, Text, TextInput, View, Platform
} from "react-native";
import * as SQLite from "expo-sqlite";
import { categories, commands, errors, lessons, quiz, type Command, type Lesson } from "./src/data";

type Tab = "home" | "commands" | "learn" | "errors" | "quiz";
type Palette = { bg: string; panel: string; panel2: string; line: string; text: string; muted: string; green: string; cyan: string; orange: string; red: string };
const C: Palette = { bg:"#081018", panel:"#101C27", panel2:"#152532", line:"#243746", text:"#E8F0F5", muted:"#8DA2B2", green:"#9BE564", cyan:"#63D6E8", orange:"#FFBE69", red:"#FF7777" };

function Action({ label, onPress, secondary=false }: {label:string; onPress:()=>void; secondary?:boolean}) {
  return <Pressable onPress={onPress} style={[s.action, secondary && s.actionSecondary]}><Text style={[s.actionText, secondary && {color:C.cyan}]}>{label}</Text></Pressable>;
}
function Tag({ children, color=C.green }: {children:React.ReactNode; color?:string}) {
  return <View style={[s.tag,{borderColor:color+"55",backgroundColor:color+"14"}]}><Text style={{color,fontSize:11,fontWeight:"700"}}>{children}</Text></View>;
}
function SectionTitle({title, detail}: {title:string;detail?:string}) {
  return <View style={s.sectionTitle}><Text style={s.sectionHeading}>{title}</Text>{detail ? <Text style={s.muted}>{detail}</Text> : null}</View>;
}
function CommandCard({item,onPress,favorite}: {item:Command;onPress:()=>void;favorite:boolean}) {
  return <Pressable onPress={onPress} style={s.commandCard}>
    <View style={s.commandTop}><Text style={s.commandName}>{item.command}</Text><Text style={s.star}>{favorite ? "★" : "☆"}</Text></View>
    <Text style={s.expansion}>{item.expansion}</Text>
    <Text style={s.translation}>{item.translation}</Text>
    <View style={s.cardBottom}><Tag color={C.cyan}>{item.category}</Tag><Text style={s.muted}>Detail →</Text></View>
  </Pressable>;
}
export default function App() {
  const [tab,setTab] = useState<Tab>("home");
  const [db,setDb] = useState<SQLite.SQLiteDatabase|null>(null);
  const [ready,setReady] = useState(false);
  const [favorites,setFavorites] = useState<string[]>([]);
  const [completed,setCompleted] = useState<string[]>([]);
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("Vše");
  const [selected,setSelected] = useState<Command|null>(null);
  const [lesson,setLesson] = useState<Lesson|null>(null);
  const [quizIndex,setQuizIndex] = useState(0);
  const [answer,setAnswer] = useState<number|null>(null);
  const [score,setScore] = useState(0);
  const [quizDone,setQuizDone] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (Platform.OS === "web") {
        try {
          const fav = JSON.parse(localStorage.getItem("linux-guide:favorites") || "[]") as string[];
          const done = JSON.parse(localStorage.getItem("linux-guide:completed") || "[]") as string[];
          if (active) { setFavorites(fav); setCompleted(done); setReady(true); }
        } catch { if (active) setReady(true); }
        return;
      }
      try {
        const database = await SQLite.openDatabaseAsync("linux-guide.db");
        await database.execAsync("PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS favorites (command_id TEXT PRIMARY KEY NOT NULL); CREATE TABLE IF NOT EXISTS completed_lessons (lesson_id TEXT PRIMARY KEY NOT NULL);");
        const fav = await database.getAllAsync<{command_id:string}>("SELECT command_id FROM favorites");
        const done = await database.getAllAsync<{lesson_id:string}>("SELECT lesson_id FROM completed_lessons");
        if (active) { setDb(database); setFavorites(fav.map(x=>x.command_id)); setCompleted(done.map(x=>x.lesson_id)); setReady(true); }
      } catch (e) { console.warn("SQLite init failed",e); if(active) setReady(true); }
    })();
    return () => { active=false; };
  },[]);

  const filtered = useMemo(() => commands.filter(c =>
    (category==="Vše" || c.category===category) &&
    (c.command+" "+c.expansion+" "+c.translation+" "+c.description).toLowerCase().includes(query.toLowerCase())
  ),[category,query]);
  const toggleFavorite = async (id:string) => {
    const exists = favorites.includes(id);
    setFavorites(old => exists ? old.filter(x=>x!==id) : [...old,id]);
    if (Platform.OS === "web") {
      const next = exists ? favorites.filter(x=>x!==id) : [...favorites,id];
      localStorage.setItem("linux-guide:favorites", JSON.stringify(next));
    } else if (db) {
      if (exists) await db.runAsync("DELETE FROM favorites WHERE command_id = ?",id);
      else await db.runAsync("INSERT OR IGNORE INTO favorites (command_id) VALUES (?)",id);
    }
  };
  const completeLesson = async (id:string) => {
    if (completed.includes(id)) return;
    setCompleted(old=>[...old,id]);
    if (Platform.OS === "web") {
      localStorage.setItem("linux-guide:completed", JSON.stringify([...completed,id]));
    } else if(db) await db.runAsync("INSERT OR IGNORE INTO completed_lessons (lesson_id) VALUES (?)",id);
  };
  const resetQuiz = () => { setQuizIndex(0);setAnswer(null);setScore(0);setQuizDone(false); };
  const nextQuestion = () => {
    if(answer===null) return;
    if(answer===quiz[quizIndex].correct) setScore(v=>v+1);
    if(quizIndex===quiz.length-1) setQuizDone(true);
    else { setQuizIndex(v=>v+1);setAnswer(null); }
  };

  const nav = (id:Tab,label:string,icon:string) => <Pressable key={id} onPress={()=>{setTab(id);setSelected(null);setLesson(null);}} style={s.navItem}>
    <Text style={[s.navIcon,tab===id&&{color:C.green}]}>{icon}</Text>
    <Text style={[s.navLabel,tab===id&&{color:C.green,fontWeight:"800"}]}>{label}</Text>
  </Pressable>;

  const renderHome = () => <ScrollView contentContainerStyle={s.content}>
    <View style={s.hero}>
      <Text style={s.eyebrow}>OFFLINE LINUX FIELD MANUAL</Text>
      <Text style={s.heroTitle}>Mysli jako{"\n"}Linux. <Text style={{color:C.green}}>🐧</Text></Text>
      <Text style={s.heroSub}>Rozuměj příkazům. Propoj nástroje. Nauč se řešit problémy — i bez internetu.</Text>
      <View style={s.heroMeta}><Tag>100 % OFFLINE</Tag><Tag color={C.cyan}>ANDROID</Tag><Tag color={C.orange}>CZ / EN</Tag></View>
    </View>
    <View style={s.statsRow}>
      <View style={s.stat}><Text style={s.statNumber}>{commands.length}</Text><Text style={s.statLabel}>PŘÍKAZŮ</Text></View>
      <View style={s.stat}><Text style={s.statNumber}>{completed.length}/{lessons.length}</Text><Text style={s.statLabel}>LEKCÍ</Text></View>
      <View style={s.stat}><Text style={s.statNumber}>{favorites.length}</Text><Text style={s.statLabel}>ULOŽENO</Text></View>
    </View>
    <SectionTitle title="Pokračuj v průzkumu" detail="Vyber si, co chceš dnes pochopit."/>
    <View style={s.quickGrid}>
      <Pressable style={s.quickCard} onPress={()=>setTab("commands")}><Text style={s.quickIcon}>⌘</Text><Text style={s.quickTitle}>Příkazy</Text><Text style={s.muted}>Syntaxe, významy a příklady</Text></Pressable>
      <Pressable style={s.quickCard} onPress={()=>setTab("learn")}><Text style={s.quickIcon}>◈</Text><Text style={s.quickTitle}>Linux Thinking</Text><Text style={s.muted}>Principy a řetězení</Text></Pressable>
      <Pressable style={s.quickCard} onPress={()=>setTab("errors")}><Text style={s.quickIcon}>⚠</Text><Text style={s.quickTitle}>Chyby</Text><Text style={s.muted}>Diagnostika a řešení</Text></Pressable>
      <Pressable style={s.quickCard} onPress={()=>setTab("quiz")}><Text style={s.quickIcon}>◎</Text><Text style={s.quickTitle}>Trénink</Text><Text style={s.muted}>Ověř si znalosti</Text></Pressable>
    </View>
    <SectionTitle title="Oblíbené příkazy" detail="Rychlý přístup k uloženým položkám"/>
    {favorites.length ? commands.filter(c=>favorites.includes(c.id)).slice(0,4).map(c=><CommandCard key={c.id} item={c} favorite onPress={()=>setSelected(c)}/>) : <Text style={s.empty}>Zatím nic uloženého. Otevři příkaz a přidej ho mezi oblíbené pomocí ☆.</Text>}
    <Text style={s.footer}>LINUX GUIDE • UČ SE POCHOPENÍM, NE BIFLOVÁNÍM</Text>
  </ScrollView>;

  const renderCommands = () => <View style={s.flex}>
    <View style={s.pageHeader}><Text style={s.pageTitle}>Příkazy</Text><Text style={s.muted}>{commands.length} nástrojů v offline katalogu</Text></View>
    <TextInput value={query} onChangeText={setQuery} placeholder="Hledej příkaz, význam nebo účel…" placeholderTextColor={C.muted} style={s.search}/>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
      {categories.map(cat=><Pressable key={cat} onPress={()=>setCategory(cat)} style={[s.chip,category===cat&&s.chipActive]}><Text style={[s.chipText,category===cat&&{color:C.bg}]}>{cat}</Text></Pressable>)}
    </ScrollView>
    <FlatList data={filtered} keyExtractor={x=>x.id} contentContainerStyle={s.listContent}
      renderItem={({item})=><CommandCard item={item} favorite={favorites.includes(item.id)} onPress={()=>setSelected(item)}/>}
      ListEmptyComponent={<Text style={s.empty}>Nic jsem nenašel. Zkus jiné hledání nebo kategorii.</Text>}/>
  </View>;

  const renderLearn = () => <ScrollView contentContainerStyle={s.content}>
    <View style={s.pageHeader}><Text style={s.pageTitle}>Linux Thinking</Text><Text style={s.muted}>Cílem není pamatovat si příkazy. Cílem je chápat, jak je skládat.</Text></View>
    <View style={s.tipBox}><Text style={s.tipTitle}>ZLATÉ PRAVIDLO</Text><Text style={s.tipText}>Každý příkaz si rozděl na tři otázky: Co spouštím? Jaká data dostává? Co vrací nebo mění?</Text></View>
    <SectionTitle title="Výukové moduly" detail={`${completed.length} z ${lessons.length} dokončeno`} />
    {lessons.map((l,i)=><Pressable key={l.id} onPress={()=>setLesson(l)} style={s.lessonCard}>
      <View style={s.lessonNumber}><Text style={s.lessonNumberText}>{String(i+1).padStart(2,"0")}</Text></View>
      <View style={s.lessonInfo}><Text style={s.lessonTitle}>{l.title}</Text><Text style={s.muted}>{l.level} · {l.minutes} min</Text></View>
      <Text style={{color:completed.includes(l.id)?C.green:C.muted,fontSize:20}}>{completed.includes(l.id)?"✓":"›"}</Text>
    </Pressable>)}
    <SectionTitle title="Mini slovník etymologie"/>
    {[["pwd","Print Working Directory"],["mkdir","Make Directory"],["chmod","Change Mode"],["grep","Global Regular Expression Print"],["sudo","Superuser Do"],["apt","Advanced Package Tool"]].map(([a,b])=><View key={a} style={s.wordRow}><Text style={s.word}>{a}</Text><Text style={s.wordMeaning}>{b}</Text></View>)}
  </ScrollView>;

  const renderErrors = () => <ScrollView contentContainerStyle={s.content}>
    <View style={s.pageHeader}><Text style={s.pageTitle}>Troubleshooting</Text><Text style={s.muted}>Chyba není konec. Je to informace o tom, co se nepovedlo.</Text></View>
    <View style={s.tipBox}><Text style={s.tipTitle}>DIAGNOSTICKÝ POSTUP</Text><Text style={s.tipText}>1. Přečti přesné hlášení.{"\n"}2. Najdi příkaz a objekt, kterého se týká.{"\n"}3. Ověř cestu, existenci a oprávnění.{"\n"}4. Změň jednu věc a opakuj test.</Text></View>
    {errors.map(e=><View key={e.id} style={s.errorCard}><Text style={s.errorTitle}>{e.title}</Text><Text style={s.body}>{e.meaning}</Text><Text style={s.smallLabel}>CO OVĚŘIT</Text><Text style={s.body}>{e.checks}</Text><Text style={s.smallLabel}>MOŽNÉ ŘEŠENÍ</Text><Text style={s.body}>{e.fix}</Text></View>)}
  </ScrollView>;

  const renderQuiz = () => <ScrollView contentContainerStyle={s.content}>
    <View style={s.pageHeader}><Text style={s.pageTitle}>Trénink</Text><Text style={s.muted}>Krátký test základního linuxového myšlení.</Text></View>
    {quizDone ? <View style={s.quizPanel}><Text style={s.quizEmoji}>🏁</Text><Text style={s.quizTitle}>Hotovo!</Text><Text style={s.score}>{score} / {quiz.length}</Text><Text style={s.body}>Správné odpovědi: {score}. Každá chyba je příležitost pochopit princip.</Text><Action label="Zkusit znovu" onPress={resetQuiz}/></View> : <View style={s.quizPanel}>
      <View style={s.quizProgress}><Text style={s.smallLabel}>OTÁZKA {quizIndex+1} / {quiz.length}</Text><Text style={s.smallLabel}>{score} BODŮ</Text></View>
      <View style={s.progressTrack}><View style={[s.progressFill,{width:`${(quizIndex/quiz.length)*100}%`}]}/></View>
      <Text style={s.quizQuestion}>{quiz[quizIndex].q}</Text>
      {quiz[quizIndex].a.map((option,i)=><Pressable key={i} disabled={answer!==null} onPress={()=>setAnswer(i)} style={[s.option,answer===i&&{borderColor:i===quiz[quizIndex].correct?C.green:C.red,backgroundColor:(i===quiz[quizIndex].correct?C.green:C.red)+"18"}]}>
        <Text style={[s.optionLetter,answer===i&&{color:i===quiz[quizIndex].correct?C.green:C.red}]}>{String.fromCharCode(65+i)}</Text><Text style={s.optionText}>{option}</Text>
      </Pressable>)}
      {answer!==null&&<View style={s.explanation}><Text style={{color:answer===quiz[quizIndex].correct?C.green:C.orange,fontWeight:"800"}}>{answer===quiz[quizIndex].correct?"SPRÁVNĚ":"JEŠTĚ JEDNOU"}</Text><Text style={s.body}>{quiz[quizIndex].why}</Text></View>}
      <Action label={quizIndex===quiz.length-1?"Dokončit test":"Další otázka"} onPress={nextQuestion} />
    </View>}
  </ScrollView>;

  if(!ready) return <SafeAreaView style={s.loading}><StatusBar barStyle="light-content"/><ActivityIndicator color={C.green} size="large"/><Text style={s.muted}>Připravuji offline databázi…</Text></SafeAreaView>;

  return <SafeAreaView style={s.root}>
    <StatusBar barStyle="light-content" backgroundColor={C.bg}/>
    <View style={s.topBar}><View style={s.brandMark}><Text style={s.brandGlyph}>⌁</Text></View><View style={{flex:1}}><Text style={s.brand}>LINUX GUIDE</Text><Text style={s.brandSub}>FIELD MANUAL / 01</Text></View><Tag color={C.green}>OFFLINE</Tag></View>
    <View style={s.flex}>
      {tab==="home"&&renderHome()}
      {tab==="commands"&&renderCommands()}
      {tab==="learn"&&renderLearn()}
      {tab==="errors"&&renderErrors()}
      {tab==="quiz"&&renderQuiz()}
    </View>
    <View style={s.bottomNav}>
      {nav("home","Domů","⌂")}{nav("commands","Příkazy","⌘")}{nav("learn","Učení","◈")}{nav("errors","Chyby","⚠")}{nav("quiz","Test","◎")}
    </View>
    <Modal visible={!!selected} transparent animationType="slide" onRequestClose={()=>setSelected(null)}>
      <View style={s.modalShade}><View style={s.modalPanel}>
        <View style={s.modalHandle}/><ScrollView showsVerticalScrollIndicator={false}>
          {selected&&<><View style={s.modalHead}><View style={{flex:1}}><Text style={s.modalCommand}>{selected.command}</Text><Text style={s.expansion}>{selected.expansion}</Text></View><Pressable onPress={()=>setSelected(null)}><Text style={s.close}>✕</Text></Pressable></View>
          <Text style={s.modalTranslation}>{selected.translation}</Text><Tag color={C.cyan}>{selected.category}</Tag>
          <SectionTitle title="Co dělá"/><Text style={s.body}>{selected.description}</Text>
          <SectionTitle title="Syntaxe"/><Text selectable style={s.code}>{selected.syntax}</Text>
          <SectionTitle title="Příklad"/><Text selectable style={s.code}>{selected.example}</Text>
          {selected.risk&&<View style={s.warning}><Text style={{color:C.orange,fontWeight:"800"}}>⚠ BEZPEČNOST</Text><Text style={s.body}>{selected.risk}</Text></View>}
          <Action label={favorites.includes(selected.id)?"★ Odebrat z oblíbených":"☆ Přidat do oblíbených"} onPress={()=>toggleFavorite(selected.id)}/>
          </>}
        </ScrollView>
      </View></View>
    </Modal>
    <Modal visible={!!lesson} transparent animationType="slide" onRequestClose={()=>setLesson(null)}>
      <View style={s.modalShade}><View style={s.modalPanel}>
        <View style={s.modalHandle}/><ScrollView>
          {lesson&&<><View style={s.modalHead}><View style={{flex:1}}><Tag color={C.cyan}>{lesson.level} · {lesson.minutes} MIN</Tag><Text style={s.lessonModalTitle}>{lesson.title}</Text></View><Pressable onPress={()=>setLesson(null)}><Text style={s.close}>✕</Text></Pressable></View>
          <Text style={s.body}>{lesson.body}</Text><SectionTitle title="Příklad v terminálu"/><Text selectable style={s.code}>{lesson.example}</Text>
          <SectionTitle title="Tvůj úkol"/><Text style={s.body}>{lesson.task}</Text>
          <Action label={completed.includes(lesson.id)?"✓ Lekce dokončena":"Označit jako dokončené"} onPress={()=>completeLesson(lesson.id)}/>
          </>}
        </ScrollView>
      </View></View>
    </Modal>
  </SafeAreaView>;
}

const s=StyleSheet.create({
 root:{flex:1,backgroundColor:C.bg},flex:{flex:1},loading:{flex:1,backgroundColor:C.bg,alignItems:"center",justifyContent:"center",gap:14},
 topBar:{height:62,paddingHorizontal:18,flexDirection:"row",alignItems:"center",gap:11,borderBottomWidth:1,borderColor:C.line},
 brandMark:{width:34,height:34,borderRadius:10,backgroundColor:C.green,alignItems:"center",justifyContent:"center"},brandGlyph:{fontSize:25,color:C.bg,fontWeight:"900"},
 brand:{color:C.text,fontSize:13,fontWeight:"900",letterSpacing:2},brandSub:{color:C.muted,fontSize:9,letterSpacing:1.5,marginTop:2},
 bottomNav:{height:66,backgroundColor:"#0C1721",borderTopWidth:1,borderColor:C.line,flexDirection:"row",alignItems:"center",justifyContent:"space-around",paddingBottom:3},
 navItem:{flex:1,alignItems:"center",justifyContent:"center",gap:3},navIcon:{fontSize:20,color:C.muted},navLabel:{fontSize:10,color:C.muted},
 content:{padding:18,paddingBottom:34},hero:{padding:20,borderRadius:18,backgroundColor:"#122332",borderWidth:1,borderColor:"#294454",marginBottom:15},
 eyebrow:{color:C.cyan,fontSize:10,fontWeight:"800",letterSpacing:2},heroTitle:{fontSize:37,lineHeight:42,color:C.text,fontWeight:"900",marginTop:10},heroSub:{color:"#B2C2CE",fontSize:14,lineHeight:21,marginTop:10},heroMeta:{flexDirection:"row",gap:7,marginTop:17,flexWrap:"wrap"},
 tag:{alignSelf:"flex-start",paddingHorizontal:9,paddingVertical:5,borderRadius:6,borderWidth:1},statsRow:{flexDirection:"row",gap:9,marginBottom:24},stat:{flex:1,backgroundColor:C.panel,borderColor:C.line,borderWidth:1,borderRadius:12,padding:13},statNumber:{color:C.green,fontSize:23,fontWeight:"900"},statLabel:{color:C.muted,fontSize:9,letterSpacing:1,marginTop:4,fontWeight:"700"},
 sectionTitle:{marginTop:22,marginBottom:12,gap:3},sectionHeading:{color:C.text,fontSize:17,fontWeight:"800"},muted:{color:C.muted,fontSize:12,lineHeight:18},
 quickGrid:{flexDirection:"row",flexWrap:"wrap",gap:10},quickCard:{width:"48%",flexGrow:1,minHeight:116,padding:14,borderRadius:12,backgroundColor:C.panel,borderWidth:1,borderColor:C.line},quickIcon:{fontSize:22,color:C.green,marginBottom:7},quickTitle:{color:C.text,fontSize:14,fontWeight:"800",marginBottom:4},
 commandCard:{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:12,padding:14,marginBottom:9},commandTop:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},commandName:{fontSize:20,fontWeight:"900",color:C.green,fontFamily:"monospace"},star:{fontSize:21,color:C.orange},expansion:{color:C.cyan,fontSize:11,fontWeight:"700",marginTop:3},translation:{color:C.text,fontSize:13,marginTop:7,lineHeight:19},cardBottom:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:11},
 action:{backgroundColor:C.green,paddingVertical:13,paddingHorizontal:16,borderRadius:10,alignItems:"center",marginTop:17},actionSecondary:{backgroundColor:"transparent",borderWidth:1,borderColor:C.cyan},actionText:{color:C.bg,fontWeight:"900",fontSize:13},
 pageHeader:{paddingHorizontal:18,paddingTop:17,paddingBottom:13},pageTitle:{fontSize:27,color:C.text,fontWeight:"900",marginBottom:4},search:{marginHorizontal:18,marginBottom:10,backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:10,paddingHorizontal:13,paddingVertical:12,color:C.text,fontSize:14},
 chips:{paddingHorizontal:18,paddingBottom:12,gap:7},chip:{borderWidth:1,borderColor:C.line,borderRadius:18,paddingHorizontal:13,paddingVertical:7,backgroundColor:C.panel},chipActive:{backgroundColor:C.green,borderColor:C.green},chipText:{color:C.muted,fontSize:11,fontWeight:"700"},listContent:{paddingHorizontal:18,paddingBottom:25},
 tipBox:{backgroundColor:"#172A27",borderColor:"#3B6847",borderWidth:1,borderRadius:12,padding:15,marginBottom:7},tipTitle:{color:C.green,fontWeight:"900",fontSize:10,letterSpacing:1.4,marginBottom:7},tipText:{color:"#D2E5D4",fontSize:13,lineHeight:21},
 lessonCard:{flexDirection:"row",alignItems:"center",gap:12,padding:13,backgroundColor:C.panel,borderColor:C.line,borderWidth:1,borderRadius:11,marginBottom:8},lessonNumber:{width:39,height:39,borderRadius:9,backgroundColor:C.panel2,alignItems:"center",justifyContent:"center"},lessonNumberText:{color:C.cyan,fontWeight:"900"},lessonInfo:{flex:1},lessonTitle:{color:C.text,fontSize:14,fontWeight:"800",marginBottom:4},
 wordRow:{flexDirection:"row",paddingVertical:11,borderBottomWidth:1,borderColor:C.line,gap:14},word:{color:C.green,fontFamily:"monospace",fontWeight:"900",width:65},wordMeaning:{color:C.muted,fontSize:12,flex:1},
 errorCard:{padding:15,backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:12,marginBottom:10},errorTitle:{color:C.orange,fontSize:16,fontWeight:"900",marginBottom:9},smallLabel:{color:C.cyan,fontSize:9,fontWeight:"900",letterSpacing:1.2,marginTop:13,marginBottom:4},body:{color:"#C2CFD8",fontSize:13,lineHeight:21},
 quizPanel:{padding:17,backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:14},quizProgress:{flexDirection:"row",justifyContent:"space-between"},progressTrack:{height:5,backgroundColor:C.line,borderRadius:4,marginTop:10,marginBottom:20},progressFill:{height:5,backgroundColor:C.green,borderRadius:4},quizQuestion:{color:C.text,fontSize:20,fontWeight:"800",lineHeight:28,marginBottom:16},option:{flexDirection:"row",alignItems:"center",gap:11,borderWidth:1,borderColor:C.line,borderRadius:10,padding:13,marginBottom:9},optionLetter:{color:C.cyan,fontWeight:"900",fontSize:13},optionText:{color:C.text,fontSize:13,flex:1},explanation:{backgroundColor:C.panel2,borderRadius:9,padding:12,marginTop:5},quizEmoji:{fontSize:35,textAlign:"center"},quizTitle:{fontSize:24,color:C.text,fontWeight:"900",textAlign:"center",marginTop:10},score:{fontSize:42,color:C.green,fontWeight:"900",textAlign:"center",marginVertical:8},
 modalShade:{flex:1,backgroundColor:"#000B",justifyContent:"flex-end"},modalPanel:{maxHeight:"90%",backgroundColor:C.bg,borderTopLeftRadius:22,borderTopRightRadius:22,padding:20,borderWidth:1,borderColor:C.line},modalHandle:{width:42,height:4,borderRadius:3,backgroundColor:"#526574",alignSelf:"center",marginBottom:17},modalHead:{flexDirection:"row",alignItems:"flex-start",marginBottom:13},modalCommand:{fontSize:33,color:C.green,fontWeight:"900",fontFamily:"monospace"},close:{fontSize:21,color:C.muted,padding:5},modalTranslation:{color:C.text,fontSize:16,lineHeight:23,marginBottom:12},code:{backgroundColor:"#050B10",borderWidth:1,borderColor:C.line,borderRadius:9,color:C.green,fontFamily:"monospace",fontSize:13,padding:14,lineHeight:21,overflow:"hidden"},warning:{backgroundColor:"#34291B",borderWidth:1,borderColor:"#76552B",borderRadius:10,padding:13,marginTop:17},lessonModalTitle:{color:C.text,fontSize:22,fontWeight:"900",marginTop:10},empty:{color:C.muted,fontSize:13,lineHeight:20,padding:18,textAlign:"center"},footer:{color:"#526574",fontSize:9,textAlign:"center",letterSpacing:1.4,marginTop:28,marginBottom:12}
});