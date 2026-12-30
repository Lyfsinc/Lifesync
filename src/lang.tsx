import { useSyncExternalStore } from "react";
import { Languages } from "lucide-react";
const dictionary: Record<string, [string, string]> = {
  Weekly: ["வாரம்", "साप्ताहिक"],
  Monthly: ["மாதம்", "मासिक"],
  Annual: ["ஆண்டு", "वार्षिक"],
  Compare: ["ஒப்பிடு", "तुलना करें"],
  "Daily habits": ["தினசரி பழக்கங்கள்", "रोज़ की आदतें"],
  "My awards": ["என் பரிசுகள்", "मेरे इनाम"],
  "Monthly challenge": ["மாதச் சவால்", "मासिक चुनौती"],
  "Leave challenge": ["வெளியேறு", "चुनौती छोड़ें"],
  "Join challenge": ["பங்கேற்கவும்", "चुनौती में जुड़ें"],
  Today: ["இன்று", "आज"],
  History: ["வரலாறு", "इतिहास"],
  Performance: ["முன்னேற்றம்", "प्रगति"],
  Rewards: ["பரிசுகள்", "इनाम"],
  Profile: ["சுயவிவரம்", "प्रोफ़ाइल"],
  Settings: ["அமைப்புகள்", "सेटिंग्स"],
  Coach: ["பயிற்சி", "कोच"],
  Meals: ["உணவு", "भोजन"],
  Family: ["குடும்பம்", "परिवार"],
  Hello: ["வணக்கம்", "नमस्ते"],
  Features: ["அம்சங்கள்", "सुविधाएँ"],
  Pricing: ["கட்டணம்", "कीमत"],
  "Log in": ["உள்நுழைக", "लॉग इन"],
  "Pilot access": ["அணுகல்", "प्रवेश"],
  "Open tracker": ["பதிவைத் திற", "ट्रैकर खोलें"],
  "Sample tracker": ["மாதிரி பதிவு", "नमूना देखें"],
  "Welcome back.": ["மீண்டும் வருக.", "फिर से स्वागत है।"],
  "Sign in": ["உள்நுழைக", "साइन इन"],
  "Email address": ["மின்னஞ்சல்", "ईमेल पता"],
  Password: ["கடவுச்சொல்", "पासवर्ड"],
  "Forgot password?": ["கடவுச்சொல் மறந்துவிட்டதா?", "पासवर्ड भूल गए?"],
  "Quick log": ["விரைவு பதிவு", "झटपट दर्ज करें"],
  "Add entry": ["புதிய பதிவு", "दर्ज करें"],
  "Quick actions": ["விரைவு செயல்கள்", "त्वरित कार्य"],
  Customise: ["மாற்றுக", "बदलें"],
  "Start walk": ["நடக்கத் தொடங்கு", "चलना शुरू करें"],
  Morning: ["காலை", "सुबह"],
  Evening: ["மாலை", "शाम"],
  "This week": ["இந்த வாரம்", "इस सप्ताह"],
  "How are you today?": ["இன்று எப்படி இருக்கிறீர்கள்?", "आज आप कैसे हैं?"],
  Steps: ["அடிகள்", "कदम"],
  Water: ["தண்ணீர்", "पानी"],
  Sleep: ["தூக்கம்", "नींद"],
  Mood: ["மனநிலை", "मनोदशा"],
  "Active time": ["செயலில் இருந்த நேரம்", "सक्रिय समय"],
  Habits: ["பழக்கங்கள்", "आदतें"],
  Movement: ["இயக்கம்", "गतिविधि"],
  Hydration: ["நீரேற்றம்", "पानी"],
  Nutrition: ["ஊட்டச்சத்து", "पोषण"],
  Training: ["உடற்பயிற்சி", "व्यायाम"],
  Symptoms: ["அறிகுறிகள்", "लक्षण"],
  Cycle: ["மாதவிடாய்", "मासिक चक्र"],
  Measurements: ["அளவீடுகள்", "माप"],
  Journal: ["நாட்குறிப்பு", "डायरी"],
  "Screen time": ["திரை நேரம்", "स्क्रीन समय"],
  "Edit profile": ["விவரங்களைத் திருத்து", "प्रोफ़ाइल बदलें"],
  Appearance: ["தோற்றம்", "रूप"],
  Avatar: ["படம்", "अवतार"],
  "Habit art": ["பழக்கப் படங்கள்", "आदत के चित्र"],
  Reminders: ["நினைவூட்டல்கள்", "रिमाइंडर"],
  Email: ["மின்னஞ்சல்", "ईमेल"],
  Walk: ["நடை", "चहलकदमी"],
  Strength: ["வலிமை", "शक्ति"],
  Rest: ["ஓய்வு", "आराम"],
  Start: ["தொடங்கு", "शुरू"],
  Pause: ["இடைநிறுத்து", "रोकें"],
  Reset: ["மீட்டமை", "रीसेट"],
  Save: ["சேமி", "सहेजें"],
  Remove: ["நீக்கு", "हटाएँ"],
  Breakfast: ["காலை உணவு", "नाश्ता"],
  Lunch: ["மதிய உணவு", "दोपहर का भोजन"],
  Dinner: ["இரவு உணவு", "रात का भोजन"],
  Snack: ["சிற்றுண்டி", "हल्का नाश्ता"],
  Search: ["தேடு", "खोजें"],
  Create: ["உருவாக்கு", "बनाएँ"],
  Join: ["சேர்", "जुड़ें"],
  Nickname: ["புனைப்பெயர்", "उपनाम"],
  Challenge: ["சவால்", "चुनौती"],
  "Invite code": ["அழைப்புக் குறியீடு", "आमंत्रण कोड"],
  "Check in": ["பதிவு செய்", "हाज़िरी लगाएँ"],
  Undo: ["திரும்பப் பெறு", "वापस लें"],
  Refresh: ["புதுப்பி", "रीफ़्रेश"],
  Leave: ["வெளியேறு", "छोड़ें"],
  Copy: ["நகலெடு", "कॉपी करें"],
};
function current() {
  try {
    return localStorage.getItem("ls-language") || "en";
  } catch {
    return "en";
  }
}
function subscribe(fn: () => void) {
  window.addEventListener("ls-lang", fn);
  return () => window.removeEventListener("ls-lang", fn);
}
export function useLang() {
  const lang = useSyncExternalStore(subscribe, current);
  const t = (en: string, ta?: string, hi?: string) =>
    lang === "ta"
      ? ta || dictionary[en]?.[0] || en
      : lang === "hi"
        ? hi || dictionary[en]?.[1] || en
        : en;
  return { t, lang };
}
document.documentElement.lang = current();
export function Language() {
  const { lang } = useLang();
  return (
    <label className="language">
      <Languages size={18} />
      <b>{lang.toUpperCase()}</b>
      <select
        aria-label="Language"
        value={lang}
        onChange={(e) => {
          const v = e.target.value;
          localStorage.setItem("ls-language", v);
          document.documentElement.lang = v;
          window.dispatchEvent(new Event("ls-lang"));
        }}
      >
        <option value="en">English</option>
        <option value="ta">தமிழ்</option>
        <option value="hi">हिन्दी</option>
      </select>
    </label>
  );
}
