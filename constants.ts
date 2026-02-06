export const DAILY_LIMITS = {
  content: 5,
  translate: 5,
  tts_gemini: 10,
  thumbnail: 5,
  recap: 3,
  script: 3
};

export const CONTENT_TYPES = {
  'ဆောင်းပါး (Article)': 'article',
  'ဘလော့ဂ် (Blog Post)': 'blog',
  'ဆိုရှယ်မီဒီယာ (Caption)': 'social',
  'အီးမေးလ် (Email)': 'email',
  'ဗီဒီယိုစာသား (Video Script)': 'video_script'
};

export const DURATIONS = {
  'တိုတို (Short ~250 words)': 'short',
  'ပုံမှန် (Medium ~500 words)': 'medium',
  'ရှည်ရှည် (Long ~1000 words)': 'long'
};

export const TONES = {
  'ကျွမ်းကျင်ပညာရှင် (Professional)': 'professional',
  'ပုံမှန် (Casual)': 'casual',
  'ဟာသ (Funny)': 'funny',
  'အရေးကြီး (Urgent)': 'urgent',
  'စိတ်ခွန်အား (Inspirational)': 'inspirational'
};

export const GEMINI_VOICES = {
  'Puck (Male)': 'Puck',
  'Charon (Male)': 'Charon',
  'Kore (Female)': 'Kore',
  'Fenrir (Male)': 'Fenrir',
  'Aoede (Female)': 'Aoede'
};

export const EDGE_VOICES_MOCK = [
  'Thura (Male) - Myanmar',
  'Thandar (Female) - Myanmar',
  'Mike (Male) - English',
  'Emma (Female) - English',
  'Somsak (Male) - Thai',
  'Malee (Female) - Thai',
  'Wei (Male) - Chinese',
  'Li (Female) - Chinese'
];

export const TTS_STYLES = [
  'Normal',
  'Happy',
  'Sad',
  'Angry',
  'Excited',
  'Whisper'
];

export const THUMBNAIL_TEMPLATES = {
  'Cinematic Recap': 'A dramatic cinematic movie recap thumbnail with high contrast, intense emotion, 4k quality',
  'YouTube Explainer': 'Clean, bright YouTube thumbnail with expressive face and text overlay area, 4k quality',
  'Horror Story': 'Dark, mysterious horror atmosphere, shadowy figures, spooky lighting, 4k quality',
  'Tech Review': 'Modern, sleek tech background with gadget focus, blue and neon accents, 4k quality',
  'Vlog Lifestyle': 'Bright, colorful lifestyle vlog thumbnail, natural lighting, happy vibes, 4k quality'
};

export const THUMBNAIL_SIZES_ICONS = {
  '16:9': '🖥️',
  '9:16': '📱',
  '1:1': '🟦',
  '4:3': '📺'
};

export const FONT_STYLES = {
  'Bold Sans': 'Impact, sans-serif',
  'Modern': 'Inter, sans-serif',
  'Padauk (Myanmar)': 'Padauk, sans-serif',
  'Serif': 'Georgia, serif'
};

export const TTS_CHAR_LIMIT = 1000;

export const TEXT_POSITIONS = ["Top", "Bottom", "Middle", "Top Left", "Top Right", "Bottom Left", "Bottom Right"];

export const HELP_TEXTS = {
  content: "ခေါင်းစဉ်၊ အမျိုးအစား၊ ကြာချိန် နှင့် လေသံကို ရွေးချယ်ပါ။ 'Custom Instructions' တွင် အထူးပြုလုပ်ချက်များ (ဥပမာ - နိဒါန်းဘယ်လိုစမယ်၊ နိဂုံးဘယ်လိုချုပ်မယ်) ထည့်ရေးနိုင်ပါသည်။",
  translate: "ဘာသာပြန်လိုသော စာသားကို Paste လုပ်ပါ သို့မဟုတ် ဖိုင် (txt, srt, mp3, mp4) တင်ပါ။ Target Language ရွေးပြီး Translate နှိပ်ပါ။",
  tts: "စာသားရိုက်ထည့်ပါ သို့မဟုတ် Paste လုပ်ပါ။ Browser TTS (Unlimited) သို့မဟုတ် Gemini TTS (More Natural) ကို ရွေးချယ်နိုင်ပါသည်။",
  thumbnail: "Template ရွေးပါ သို့မဟုတ် Prompt ကို ကိုယ်တိုင်ပြင်ရေးပါ။ Reference Images များထည့်သွင်းပြီး ပုံစတိုင်ကို ထိန်းချုပ်နိုင်ပါသည်။ စာလုံးများ (Text Overlays) ကို ပုံပေါ်တွင် နေရာချထားနိုင်ပါသည်။",
  recap: "Video ဖိုင် upload တင်ပါ သို့မဟုတ် YouTube link ထည့်ပါ။ Backend server ချိတ်ထားပါက ဖိုင်ကြီးများ ရပါသည်။ Browser mode တွင် 20MB အောက်သာ ရပါသည်။",
  script: "ရုပ်ရှင် သို့မဟုတ် Video အတွက် Script ရေးသားပေးပါသည်။ Custom Prompt တွင် ဇာတ်လမ်းပုံစံ၊ အဖြတ်အတောက် စသည်တို့ကို ညွှန်ကြားနိုင်ပါသည်။"
};

export const LANGUAGES = [
  'Myanmar (Burmese)',
  'English',
  'Thai',
  'Chinese',
  'Japanese',
  'Korean',
  'Spanish',
  'French'
];