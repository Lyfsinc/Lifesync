import { useSyncExternalStore } from "react";
import { Languages } from "lucide-react";
const dictionary: Record<string, [string, string]> = {
  "Food diary": ["உணவுப் பதிவு", "भोजन डायरी"],
  "Weekly plan": ["வாரத் திட்டம்", "साप्ताहिक योजना"],
  Supplements: ["சத்துப் பொருட்கள்", "सप्लीमेंट"],
  Trends: ["போக்குகள்", "रुझान"],
  "Diet & targets": ["உணவு இலக்குகள்", "आहार और लक्ष्य"],
  "Plan your week": ["வாரத் திட்டம்", "सप्ताह की योजना"],
  "Nutrition trends": ["ஊட்டச்சத்துப் போக்குகள்", "पोषण के रुझान"],
  "Find a dish, adjust the portion and save your plate.": [
    "உணவைத் தேர்ந்தெடுத்து, அளவை மாற்றிப் பதிவு செய்யுங்கள்.",
    "व्यंजन चुनें, मात्रा बदलें और थाली सहेजें।",
  ],
  "Build a repeating menu and a weekly prep list.": [
    "வார உணவுப் பட்டியலையும் தயாரிப்புப் பட்டியலையும் உருவாக்குங்கள்.",
    "हर सप्ताह के लिए मेनू और तैयारी सूची बनाएँ।",
  ],
  "Keep a private record of your routine.": [
    "உங்கள் வழக்கத்தைத் தனியாகப் பதிவு செய்யுங்கள்.",
    "अपनी दिनचर्या का निजी रिकॉर्ड रखें।",
  ],
  "Review your last seven days of food entries.": [
    "கடந்த ஏழு நாள் உணவுப் பதிவுகளைக் காணுங்கள்.",
    "पिछले सात दिनों की प्रविष्टियाँ देखें।",
  ],
  "Food preference": ["உணவு விருப்பம்", "भोजन पसंद"],
  "Daily targets": ["தினசரி இலக்குகள்", "दैनिक लक्ष्य"],
  Optional: ["விருப்பம்", "वैकल्पिक"],
  Energy: ["ஆற்றல்", "ऊर्जा"],
  Protein: ["புரதம்", "प्रोटीन"],
  Carbs: ["மாவுச்சத்து", "कार्ब्स"],
  Fat: ["கொழுப்பு", "वसा"],
  Fibre: ["நார்ச்சத்து", "फ़ाइबर"],
  Target: ["இலக்கு", "लक्ष्य"],
  All: ["அனைத்தும்", "सभी"],
  Vegetarian: ["சைவம்", "शाकाहारी"],
  "Eggs included": ["முட்டையுடன்", "अंडे सहित"],
  "My plate": ["என் உணவு", "मेरी थाली"],
  "Indian kitchen": ["இந்திய உணவுகள்", "भारतीय रसोई"],
  "Custom food": ["புதிய உணவு", "नया व्यंजन"],
  "Add food": ["சேர்", "जोड़ें"],
  "My foods": ["என் உணவுகள்", "मेरे व्यंजन"],
  Favourites: ["பிடித்தவை", "पसंदीदा"],
  Grains: ["தானியங்கள்", "अनाज"],
  Fruit: ["பழங்கள்", "फल"],
  Vegetables: ["காய்கறிகள்", "सब्ज़ियाँ"],
  Nuts: ["கொட்டைகள்", "मेवे"],
  Dairy: ["பால் பொருட்கள்", "दुग्ध उत्पाद"],
  Sides: ["துணை உணவு", "साथ में"],
  Details: ["விவரம்", "विवरण"],
  foods: ["உணவுகள்", "व्यंजन"],
  "Choose food to build your plate.": [
    "உணவைத் தேர்ந்தெடுக்கவும்.",
    "अपनी थाली के लिए भोजन चुनें।",
  ],
  "Adjust servings or enter grams.": [
    "அளவை மாற்றவும் அல்லது கிராமில் உள்ளிடவும்.",
    "सर्विंग बदलें या ग्राम दर्ज करें।",
  ],
  "Repeat last plate": ["கடந்த உணவை மீண்டும் சேர்", "पिछली थाली दोहराएँ"],
  "Use planned meal": ["திட்டமிட்ட உணவைப் பயன்படுத்து", "योजना से भोजन चुनें"],
  "Save as recipe": ["செய்முறையாகச் சேமி", "रेसिपी सहेजें"],
  "Save plan": ["திட்டத்தைச் சேமி", "योजना सहेजें"],
  "Update plate": ["உணவை மாற்று", "थाली बदलें"],
  "Remove plate": ["உணவை அகற்று", "थाली हटाएँ"],
  "Edit totals": ["மொத்தத்தை மாற்று", "कुल बदलें"],
  "Prep list": ["தயாரிப்புப் பட்டியல்", "तैयारी सूची"],
  "Repeats every week": ["வாரந்தோறும்", "हर सप्ताह"],
  "Planned totals": ["திட்டமிட்ட மொத்தம்", "योजना का कुल"],
  "Planned meals": ["திட்டமிட்ட உணவு", "नियोजित भोजन"],
  "Fill empty slots from previous day": [
    "முந்தைய நாளிலிருந்து நிரப்பு",
    "पिछले दिन से खाली स्थान भरें",
  ],
  Saved: ["சேமிக்கப்பட்டது", "सहेजा गया"],
  "My routine": ["என் வழக்கம்", "मेरी दिनचर्या"],
  "Add supplement": ["சத்துப் பொருள் சேர்", "सप्लीमेंट जोड़ें"],
  "Edit supplement": ["திருத்து", "सप्लीमेंट बदलें"],
  "Supplement name": ["பொருளின் பெயர்", "सप्लीमेंट का नाम"],
  "Amount on label": ["லேபிளில் உள்ள அளவு", "लेबल की मात्रा"],
  Taken: ["எடுத்தேன்", "लिया"],
  Skipped: ["தவிர்த்தேன்", "छोड़ा"],
  "Check-in": ["பதிவு", "चेक-इन"],
  "Servings left": ["மீதமுள்ள அளவுகள்", "बाकी सर्विंग"],
  "servings left": ["மீதம்", "सर्विंग बाकी"],
  "Expiry date": ["காலாவதி தேதி", "समाप्ति तारीख"],
  "Weekdays only": ["திங்கள் முதல் வெள்ளி", "सोमवार से शुक्रवार"],
  "Add a reminder": ["நினைவூட்டலைச் சேர்", "रिमाइंडर जोड़ें"],
  "Last 30 days": ["கடந்த 30 நாட்கள்", "पिछले 30 दिन"],
  "Before you start": ["தொடங்கும் முன்", "शुरू करने से पहले"],
  "Download log": ["பதிவிறக்கு", "लॉग डाउनलोड करें"],
  "Download list": ["பட்டியலைப் பதிவிறக்கு", "सूची डाउनलोड करें"],
  "Log a meal": ["உணவைப் பதிவு செய்", "भोजन दर्ज करें"],
  "meals planned today": ["உணவுகள் திட்டமிடப்பட்டன", "भोजन तय हैं"],
  "Set up routine": ["வழக்கம் அமை", "दिनचर्या बनाएँ"],
  "Previous week": ["கடந்த வாரம்", "पिछला सप्ताह"],
  "Daily average": ["தின சராசரி", "दैनिक औसत"],
  "days recorded": ["நாட்கள் பதிவாகின", "दिन दर्ज"],
  "Print summary": ["அச்சிடு", "प्रिंट करें"],
  Name: ["பெயர்", "नाम"],
  "Serving size": ["அளவு", "सर्विंग की मात्रा"],
  "Per serving": ["ஒரு பங்கிற்கு", "प्रति सर्विंग"],
  "Servings per batch": ["மொத்தப் பங்குகள்", "कुल सर्विंग"],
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
