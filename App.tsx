import React, { useCallback, useEffect, useState } from 'react';
import { Alert, BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { colors, shadow } from './src/theme';
import { ThemeProvider, useTheme } from './src/lib/theme';
import { plans, Skill } from './src/data';
import { AuthFlow, AuthProvider, ExamSetup, Splash, SPLASH_MS, useAuth } from './src/features/auth';
import { HomeScreen } from './src/features/home';
import { PracticeScreen, SpeakingTaskScreen, speakingTaskByTitle } from './src/features/practice';
import { MockTestScreen } from './src/features/mock-test';
import { CoursesScreen } from './src/features/courses';
import { ProfileScreen } from './src/features/profile';
import { StudyTools, ToolRoute } from './src/features/study-tools';
import { TabBar, TabItem } from './src/components/TabBar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';

// Keep the native splash up until the Concept 01 fonts are ready.
SplashScreen.preventAutoHideAsync().catch(() => {});

type Tab = 'Home' | 'Practice' | 'Mock' | 'Courses' | 'Profile';
type Screen = { kind: 'tabs' } | { kind: 'task'; skill: Skill; title: string } | { kind: 'plans' } | { kind: 'tools'; route: ToolRoute };

const Icon = ({ name, size = 22, color = colors.ink }: { name: any; size?: number; color?: string }) =>
  <Ionicons name={name} size={size} color={color} />;

function TaskScreen({ skill, title, onBack }: { skill: Skill; title: string; onBack: () => void }) {
  const [recording, setRecording] = useState(false); const [done, setDone] = useState(false);
  const isSpeaking = skill === 'Speaking';
  return <SafeAreaView style={styles.screen}><View style={styles.detailHeader}><Pressable style={styles.backCircle} onPress={onBack}><Icon name="arrow-back" /></Pressable><View style={{ flex: 1 }}><Text numberOfLines={1} style={styles.detailTitle}>{title}</Text><Text style={styles.detailSub}>Question 1 of 10</Text></View><Pressable style={styles.smallIcon}><Icon name="bookmark-outline" size={20} /></Pressable></View>
    <View style={styles.timerTrack}><View style={[styles.timerFill, { width: done ? '100%' : '10%' }]} /></View>
    <ScrollView contentContainerStyle={styles.taskPage}>
      <View style={styles.instruction}><Icon name="information-circle-outline" color={colors.blue} /><Text style={styles.instructionText}>{isSpeaking ? 'Read the text aloud. You have 35 seconds to prepare.' : 'Complete the task below. Review your answer before continuing.'}</Text></View>
      <Text style={styles.questionLabel}>PROMPT</Text>
      <View style={styles.promptCard}><Text style={styles.promptText}>The ability to communicate clearly is one of the most valuable skills in a changing world. Regular practice helps learners build confidence, improve accuracy, and express complex ideas with ease.</Text></View>
      <View style={styles.prepRow}><View><Text style={styles.prepLabel}>{done ? 'RESPONSE COMPLETE' : recording ? 'RECORDING' : 'PREPARATION TIME'}</Text><Text style={styles.prepTime}>{done ? 'Saved' : recording ? '00:12' : '00:35'}</Text></View><View style={styles.wave}>{[12,25,18,34,22,30,15,26].map((h,i)=><View key={i} style={[styles.waveBar,{height:h, backgroundColor: recording ? colors.coral : '#C7D2E0'}]} />)}</View></View>
      <Pressable onPress={() => { if (done) return; if (recording) { setRecording(false); setDone(true); } else setRecording(true); }} style={[styles.record, recording && styles.recording, done && { backgroundColor: colors.mint }]}><Icon name={done ? 'checkmark' : recording ? 'stop' : 'mic'} color={colors.white} size={27} /><Text style={styles.recordText}>{done ? 'Response saved' : recording ? 'Stop recording' : 'Start response'}</Text></Pressable>
      {done && <View style={styles.feedback}><View style={styles.feedbackHead}><Icon name="sparkles" color={colors.blue} /><Text style={styles.feedbackTitle}>Demo feedback</Text></View><Text style={styles.feedbackBody}>Your response is saved locally. AI scoring will appear here once the scoring API is connected.</Text><View style={styles.feedbackScores}>{['Content', 'Fluency', 'Pronunciation'].map((x,i)=><View key={x} style={styles.feedbackScore}><Text style={styles.feedbackNum}>{[82,76,71][i]}</Text><Text style={styles.feedbackLabel}>{x}</Text></View>)}</View></View>}
    </ScrollView>
    <View style={styles.bottomAction}><Pressable style={styles.secondary}><Text style={styles.secondaryText}>Skip</Text></Pressable><Pressable style={styles.primaryInline} onPress={() => setDone(true)}><Text style={styles.primaryText}>Next question</Text><Icon name="arrow-forward" size={18} color={colors.white} /></Pressable></View>
  </SafeAreaView>;
}

function Plans({ onBack }: { onBack:()=>void }) {
  const [period,setPeriod]=useState('Classic');
  return <SafeAreaView style={styles.screen}><View style={styles.detailHeader}><Pressable style={styles.backCircle} onPress={onBack}><Icon name="arrow-back"/></Pressable><Text style={[styles.detailTitle,{flex:1}]}>Choose your plan</Text></View><ScrollView contentContainerStyle={styles.pagePad}><Text style={styles.plansTitle}>Invest in your target score</Text><Text style={styles.plansSub}>Unlimited practice and realistic mock tests. One account across web and mobile.</Text><View style={styles.segment}>{['Classic','Flexible'].map(x=><Pressable key={x} onPress={()=>setPeriod(x)} style={[styles.segmentItem,period===x&&styles.segmentActive]}><Text style={[styles.segmentText,period===x&&{color:colors.white}]}>{x}</Text></Pressable>)}</View>{plans.map(p=><View key={p.name} style={[styles.priceCard,p.popular&&{borderColor:p.color,borderWidth:2}]}>{p.popular&&<Text style={[styles.popular,{backgroundColor:p.color}]}>MOST POPULAR</Text>}<View style={styles.priceHead}><View><Text style={styles.priceName}>{p.name}</Text><Text style={styles.priceDays}>{p.days} days access</Text></View><View style={{alignItems:'flex-end'}}><Text style={styles.price}><Text style={styles.currency}>A$</Text>{p.price}</Text><Text style={styles.once}>one-time</Text></View></View>{p.features.map(f=><View key={f} style={styles.feature}><Icon name="checkmark-circle" color={p.color} size={19}/><Text style={styles.featureText}>{f}</Text></View>)}<Pressable style={[styles.buyButton,{backgroundColor:p.color}]} onPress={()=>Alert.alert('Checkout','Payment integration will be connected with the backend API.')}><Text style={styles.primaryText}>Choose {p.name}</Text></Pressable></View>)}<Text style={styles.disclaimer}>Secure checkout · Access activates instantly · Prices shown in AUD</Text></ScrollView></SafeAreaView>
}

const TABS: TabItem<Tab>[] = [
  { key: 'Home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { key: 'Practice', label: 'Practice', icon: 'sparkles-outline', activeIcon: 'sparkles' },
  { key: 'Mock', label: 'Mock Test', icon: 'clipboard-outline', activeIcon: 'clipboard' },
  { key: 'Courses', label: 'Courses', icon: 'play-circle-outline', activeIcon: 'play-circle' },
  { key: 'Profile', label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
];

function Main({ logout }: { logout: () => void }) {
  const { colors } = useTheme();
  const [tab, setTab] = useState<Tab>('Home');
  const [screen, setScreen] = useState<Screen>({ kind: 'tabs' });
  const openTask = (skill: Skill, title: string) => setScreen({ kind: 'task', skill, title });
  const openPlans = useCallback(() => setScreen({ kind: 'plans' }), []);
  const openTools = (route: ToolRoute) => setScreen({ kind: 'tools', route });
  const toTabs = useCallback(() => setScreen({ kind: 'tabs' }), []);
  const speaking = screen.kind === 'task' && screen.skill === 'Speaking' ? speakingTaskByTitle(screen.title) : undefined;
  // Android back from a pushed screen returns to the tabs instead of closing the app.
  // Speaking screens handle it themselves, so they can warn before a recording or unsaved score is lost.
  const ownsBack = !!speaking;
  useEffect(() => {
    if (ownsBack || (screen.kind !== 'task' && screen.kind !== 'plans')) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { toTabs(); return true; });
    return () => sub.remove();
  }, [screen.kind, ownsBack, toTabs]);
  if (speaking) return <SpeakingTaskScreen key={speaking.code} code={speaking.code} onBack={toTabs} />;
  if (screen.kind === 'task') return <TaskScreen skill={screen.skill} title={screen.title} onBack={() => setScreen({ kind: 'tabs' })} />;
  if (screen.kind === 'plans') return <Plans onBack={() => setScreen({ kind: 'tabs' })} />;
  if (screen.kind === 'tools') return <StudyTools initial={screen.route} onClose={toTabs} onOpenPlans={openPlans} />;
  // Courses and Profile open with a navy header behind the status bar.
  const heroTop = tab === 'Courses' || tab === 'Profile';
  return <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <StatusBar style={heroTop || colors.scheme === 'dark' ? 'light' : 'dark'} />
    <View style={{ flex: 1 }}>
      {tab === 'Home' ? <HomeScreen goPractice={() => setTab('Practice')} goPlans={openPlans} onTask={openTask} openTools={openTools} />
        : tab === 'Practice' ? <PracticeScreen onTask={openTask} openTools={openTools} />
          : tab === 'Mock' ? <MockTestScreen />
            : tab === 'Courses' ? <CoursesScreen />
              : <ProfileScreen goPlans={openPlans} logout={logout} openTools={openTools} />}
    </View>
    <TabBar tabs={TABS} active={tab} onChange={setTab} />
  </View>;
}

function Root() {
  const { ready, status, profile, signOut } = useAuth();
  const [splashDone, setSplashDone] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSplashDone(true), SPLASH_MS); return () => clearTimeout(t); }, []);
  // Session restore + validation runs behind the splash.
  if (!ready || !splashDone) return <Splash />;
  if (status !== 'signedIn') return <AuthFlow />;
  if (!profile) return <ExamSetup />;
  return <Main logout={signOut} />;
}

const BOOT_TIMEOUT_MS = 6000;

/** Waits for fonts and the saved theme choice, so the first frame is already correct. */
function Boot() {
  const { ready: themeReady } = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  const fontsReady = fontsLoaded || !!fontError; // on a load error, fall back to system fonts rather than block the app
  // Safety net: never leave the native splash up longer than BOOT_TIMEOUT_MS, even if a font or storage read hangs.
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => { const t = setTimeout(() => setTimedOut(true), BOOT_TIMEOUT_MS); return () => clearTimeout(t); }, []);
  const ready = (fontsReady && themeReady) || timedOut;
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return null;
  return <SafeAreaProvider><AuthProvider><Root /></AuthProvider></SafeAreaProvider>;
}

export default function App() {
  return <ThemeProvider><Boot /></ThemeProvider>;
}

const styles = StyleSheet.create({
  screen: {flex:1,backgroundColor:colors.canvas},
  pagePad: {padding:20,paddingBottom:32},
  backCircle: {width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center',backgroundColor:colors.white,borderWidth:1,borderColor:colors.line,marginBottom:28},
  primaryText: {fontSize:16,fontWeight:'800',color:colors.white},
  detailHeader: {minHeight:72,paddingHorizontal:18,flexDirection:'row',alignItems:'center',gap:12,backgroundColor:colors.white,borderBottomWidth:1,borderBottomColor:colors.line},
  detailTitle: {fontSize:18,fontWeight:'900'},
  detailSub: {fontSize:11,color:colors.muted,marginTop:2},
  smallIcon: {width:40,height:40,borderRadius:20,backgroundColor:colors.canvas,alignItems:'center',justifyContent:'center'},
  timerTrack: {height:4,backgroundColor:'#DFE7F1'},
  timerFill: {height:'100%',backgroundColor:colors.blue},
  taskPage: {padding:20,paddingBottom:120},
  instruction: {borderRadius:14,padding:14,backgroundColor:colors.ice,flexDirection:'row',gap:10},
  instructionText: {fontSize:13,lineHeight:19,color:colors.navy,flex:1},
  questionLabel: {fontSize:11,fontWeight:'800',letterSpacing:1.4,color:colors.muted,marginTop:25,marginBottom:10},
  promptCard: {borderRadius:18,padding:22,backgroundColor:colors.white,...shadow},
  promptText: {fontSize:19,lineHeight:31,color:colors.ink,fontWeight:'500'},
  prepRow: {marginTop:24,backgroundColor:colors.white,padding:16,borderRadius:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  prepLabel: {fontSize:10,fontWeight:'800',letterSpacing:1,color:colors.muted},
  prepTime: {fontSize:23,fontWeight:'900',marginTop:3},
  wave: {flexDirection:'row',height:40,alignItems:'center',gap:4},
  waveBar: {width:4,borderRadius:2},
  record: {height:58,borderRadius:16,backgroundColor:colors.blue,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10,marginTop:16},
  recording: {backgroundColor:colors.coral},
  recordText: {fontSize:16,fontWeight:'800',color:colors.white},
  feedback: {marginTop:16,padding:17,borderRadius:17,backgroundColor:'#F0F7FF',borderWidth:1,borderColor:'#CFE5FF'},
  feedbackHead: {flexDirection:'row',alignItems:'center',gap:8},
  feedbackTitle: {fontSize:15,fontWeight:'900'},
  feedbackBody: {fontSize:12,lineHeight:18,color:colors.muted,marginTop:8},
  feedbackScores: {flexDirection:'row',justifyContent:'space-between',marginTop:15},
  feedbackScore: {alignItems:'center'},
  feedbackNum: {fontSize:18,fontWeight:'900',color:colors.blue},
  feedbackLabel: {fontSize:10,color:colors.muted,marginTop:2},
  bottomAction: {position:'absolute',bottom:0,left:0,right:0,padding:14,paddingBottom:Platform.OS==='ios'?28:14,backgroundColor:colors.white,borderTopWidth:1,borderTopColor:colors.line,flexDirection:'row',gap:10},
  secondary: {height:50,paddingHorizontal:25,borderRadius:13,borderWidth:1,borderColor:colors.line,alignItems:'center',justifyContent:'center'},
  secondaryText: {fontWeight:'800',color:colors.muted},
  primaryInline: {height:50,borderRadius:13,backgroundColor:colors.blue,flex:1,flexDirection:'row',gap:8,alignItems:'center',justifyContent:'center'},
  plansTitle: {fontSize:28,fontWeight:'900',textAlign:'center',color:colors.ink,marginTop:5},
  plansSub: {fontSize:14,lineHeight:21,color:colors.muted,textAlign:'center',marginTop:9},
  segment: {height:48,borderRadius:15,backgroundColor:'#E5EBF3',flexDirection:'row',padding:4,marginVertical:24},
  segmentItem: {flex:1,borderRadius:11,alignItems:'center',justifyContent:'center'},
  segmentActive: {backgroundColor:colors.navy},
  segmentText: {fontSize:13,fontWeight:'800',color:colors.muted},
  priceCard: {padding:19,borderRadius:20,backgroundColor:colors.white,marginBottom:14,...shadow},
  popular: {position:'absolute',right:14,top:-10,color:colors.white,fontSize:9,fontWeight:'900',paddingHorizontal:10,paddingVertical:5,borderRadius:8,overflow:'hidden'},
  priceHead: {flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:15},
  priceName: {fontSize:21,fontWeight:'900'},
  priceDays: {fontSize:12,color:colors.muted,marginTop:3},
  price: {fontSize:24,fontWeight:'900'},
  currency: {fontSize:12},
  once: {fontSize:9,color:colors.muted},
  feature: {flexDirection:'row',alignItems:'center',gap:8,marginTop:9},
  featureText: {fontSize:13,color:colors.ink},
  buyButton: {height:49,borderRadius:13,alignItems:'center',justifyContent:'center',marginTop:18},
  disclaimer: {fontSize:10,color:colors.muted,textAlign:'center',marginVertical:8},
});
