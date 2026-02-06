import React, { useState, useEffect } from 'react';
import { loginUser, registerUser, getUserUsage, incrementUsage, getUnapprovedUsers, getApprovedUsers, approveUser } from './services/supabase';
import { GeminiService, getContentPrompt, getTranslatePrompt } from './services/gemini';
import { User, VideoConfig } from './types';
import { DAILY_LIMITS, CONTENT_TYPES, DURATIONS, TONES, GEMINI_VOICES, EDGE_VOICES_MOCK, TTS_STYLES, THUMBNAIL_TEMPLATES, THUMBNAIL_SIZES_ICONS, FONT_STYLES, TTS_CHAR_LIMIT, HELP_TEXTS, LANGUAGES } from './constants';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'content' | 'translate' | 'tts' | 'thumbnail' | 'recap' | 'script' | 'admin'>('content');
  const [apiKeyType, setApiKeyType] = useState<'app' | 'own'>('app');
  const [ownApiKey, setOwnApiKey] = useState('');
  const [backendUrl, setBackendUrl] = useState('https://oks-ai-studio.up.railway.app');
  const [serverStatus, setServerStatus] = useState<'checking' | 'connected' | 'missing_key' | 'offline'>('checking');
  const [keySource, setKeySource] = useState<string | null>(null);
  const [debugEnvVars, setDebugEnvVars] = useState<string[]>([]);
  
  // App API Key State
  const [appApiKey, setAppApiKey] = useState<string>('');
  const [manualAppKey, setManualAppKey] = useState<string>('');

  // Auth State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState('');

  // Usage Stats
  const [usage, setUsage] = useState({ content: 0, translate: 0, tts_gemini: 0, thumbnail: 0, recap: 0, script: 0 });

  // Admin
  const [adminData, setAdminData] = useState<{pending: any[], approved: any[], online: any[]}>({pending:[], approved:[], online:[]});

  // Feature States - Content
  const [cTitle, setCTitle] = useState('');
  const [cType, setCType] = useState(Object.keys(CONTENT_TYPES)[0]);
  const [cDuration, setCDuration] = useState(Object.keys(DURATIONS)[0]);
  const [cTone, setCTone] = useState(Object.keys(TONES)[0]);
  const [cCustom, setCCustom] = useState('');
  const [cResult, setCResult] = useState('');

  // Feature States - Translate
  const [tInputType, setTInputType] = useState<'text' | 'file' | 'url'>('text');
  const [tText, setTText] = useState('');
  const [tFile, setTFile] = useState<File | null>(null);
  const [tUrl, setTUrl] = useState('');
  const [tLang, setTLang] = useState('Myanmar (Burmese)');
  const [tResult, setTResult] = useState('');
  const [tFormat, setTFormat] = useState<'text' | 'srt'>('text');
  
  // Feature States - TTS
  const [ttsText, setTtsText] = useState('');
  const [ttsEngine, setTtsEngine] = useState<'browser' | 'gemini'>('browser');
  const [ttsVoice, setTtsVoice] = useState(Object.keys(GEMINI_VOICES)[0]);
  const [ttsStyle, setTtsStyle] = useState(TTS_STYLES[0]);
  const [ttsSpeed, setTtsSpeed] = useState(1.0);
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);

  // Feature States - Thumbnail
  const [thumbTemplate, setThumbTemplate] = useState(Object.keys(THUMBNAIL_TEMPLATES)[0]);
  const [thumbPrompt, setThumbPrompt] = useState(THUMBNAIL_TEMPLATES[Object.keys(THUMBNAIL_TEMPLATES)[0]]);
  const [thumbSize, setThumbSize] = useState('16:9');
  const [thumbCaption, setThumbCaption] = useState('');
  const [thumbCaptionPos, setThumbCaptionPos] = useState('Bottom');
  const [thumbCaptionFont, setThumbCaptionFont] = useState(Object.keys(FONT_STYLES)[0]);
  const [thumbSplitCaption, setThumbSplitCaption] = useState(false);
  const [thumbText2, setThumbText2] = useState('');
  const [thumbText2Pos, setThumbText2Pos] = useState('Top Left');
  const [thumbText2Size, setThumbText2Size] = useState('Small');
  const [thumbText3, setThumbText3] = useState('');
  const [thumbText3Pos, setThumbText3Pos] = useState('Top Right');
  const [thumbText3Size, setThumbText3Size] = useState('Small');
  const [thumbImages, setThumbImages] = useState<string[]>([]);
  const [thumbRefImages, setThumbRefImages] = useState<string[]>([]);
  const [thumbCount, setThumbCount] = useState<number>(1);
  
  // Feature States - Recap
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string>('');
  const [blur1Enabled, setBlur1Enabled] = useState(false);
  const [blur2Enabled, setBlur2Enabled] = useState(false);
  const [videoConfig, setVideoConfig] = useState<VideoConfig>({
      blurSubtitles: false,
      blurRect: { x: 10, y: 80, w: 80, h: 15 },
      blurRect2: { x: 10, y: 5, w: 80, h: 15 },
      crop: { x: 0, y: 0, w: 100, h: 100 },
      watermark: { text: '', x: 50, y: 50, opacity: 0.8, size: 20, speed: 0 },
      logo: { image: '', x: 10, y: 10, size: 15, opacity: 1 },
      fairUse: false,
      aspectRatio: '16:9',
      voice: Object.keys(GEMINI_VOICES)[0],
      speed: 1.0
  });
  const [recapResult, setRecapResult] = useState<{script: string, audio?: string, videoUrl?: string, status?: string, message?: string} | null>(null);
  const [recapProcessing, setRecapProcessing] = useState(false);
  const [showCrop, setShowCrop] = useState(false);

  // Feature States - Script
  const [scriptCustomPrompt, setScriptCustomPrompt] = useState('');
  const [scriptResult, setScriptResult] = useState('');

  // Initial Load
  useEffect(() => {
    const storedUser = localStorage.getItem('cm_user');
    if (storedUser) {
      const u = JSON.parse(storedUser);
      setUser(u);
      refreshUsage(u.id);
    }
    const storedBackend = localStorage.getItem('cm_backend_url');
    if (storedBackend) setBackendUrl(storedBackend);

    const storedManualKey = localStorage.getItem('cm_manual_app_key');
    if (storedManualKey) {
        setManualAppKey(storedManualKey);
        setAppApiKey(storedManualKey);
        setKeySource("Manual Override");
        setServerStatus('connected');
    } else {
        initializeApiKey(storedBackend || backendUrl);
    }
  }, []);

  useEffect(() => {
      if (!manualAppKey) {
        initializeApiKey(backendUrl);
      }
  }, [backendUrl]);

  const saveManualKey = (key: string) => {
      setManualAppKey(key);
      setAppApiKey(key);
      setKeySource("Manual Override");
      setServerStatus('connected');
      localStorage.setItem('cm_manual_app_key', key);
  };

  const clearManualKey = () => {
      setManualAppKey('');
      setAppApiKey('');
      setKeySource(null);
      localStorage.removeItem('cm_manual_app_key');
      initializeApiKey(backendUrl);
  };

  const initializeApiKey = async (url: string) => {
      setServerStatus('checking');
      setDebugEnvVars([]);
      // @ts-ignore
      const injectedKey = window.process?.env?.API_KEY || window.process?.env?.GOOGLE_APP_API_KEY;
      if (injectedKey) {
          setAppApiKey(injectedKey);
          checkServerStatus(url); 
          return;
      }
      try {
          const res = await fetch(`${url}/api/config`);
          const data = await res.json();
          if (data.api_key) {
              setAppApiKey(data.api_key);
              setKeySource(data.key_source);
              setServerStatus('connected');
          } else {
              setServerStatus('missing_key');
          }
      } catch (e) {
          setServerStatus('offline');
      }
  };

  const checkServerStatus = async (url: string) => {
      try {
          const res = await fetch(`${url}/api/status?t=${new Date().getTime()}`);
          const data = await res.json();
          if (data.debug_env_vars) setDebugEnvVars(data.debug_env_vars);
          if (data.has_api_key) {
              setServerStatus('connected');
              setKeySource(data.key_source);
              if (!appApiKey) fetch(`${url}/api/config`).then(r => r.json()).then(d => d.api_key && setAppApiKey(d.api_key));
          } else if (!manualAppKey) {
                 setServerStatus('missing_key');
                 setKeySource(null);
          }
      } catch (e) {
          if (!manualAppKey) { setServerStatus('offline'); setKeySource(null); }
      }
  };

  useEffect(() => { if (user?.is_admin && activeTab === 'admin') loadAdminData(); }, [user, activeTab]);
  useEffect(() => {
    if (videoFile) setVideoPreviewUrl(URL.createObjectURL(videoFile));
    else if (videoUrl) {
        const match = videoUrl.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
        setVideoPreviewUrl((match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : '');
    } else setVideoPreviewUrl('');
  }, [videoFile, videoUrl]);

  const loadAdminData = async () => {
      const pending = await getUnapprovedUsers();
      const approved = await getApprovedUsers();
      const now = new Date().getTime();
      const online = approved.filter(u => {
          if (!u.last_active) return false;
          const diff = now - new Date(u.last_active).getTime();
          return diff < 10 * 60 * 1000; 
      });
      setAdminData({ pending, approved, online });
  };
  const handleApprove = async (uid: string) => { await approveUser(uid); loadAdminData(); };
  const refreshUsage = async (uid: string) => { const u = await getUserUsage(uid); if (u) setUsage(u as any); };

  const getApiKey = () => {
    if (apiKeyType === 'own') {
        if (!ownApiKey) throw new Error("Please enter your Gemini API Key in Settings.");
        return ownApiKey;
    }
    if (appApiKey) return appApiKey;
    // @ts-ignore
    const pEnv = (window.process && window.process.env) ? window.process.env : {};
    const key = pEnv.API_KEY || pEnv.GOOGLE_APP_API_KEY;
    if (key) return key;
    throw new Error("App API Key is missing. Server Status: " + serverStatus);
  };

  const checkLimit = (feature: string) => {
    if (apiKeyType === 'own') return true;
    // @ts-ignore
    return (usage[feature] || 0) < DAILY_LIMITS[feature];
  };

  const isLimitReached = (feature: string) => {
      if (apiKeyType === 'own') return false;
      // @ts-ignore
      return (usage[feature] || 0) >= DAILY_LIMITS[feature];
  };

  const handleVoicePreview = async (voiceKey: string, isEdge: boolean) => {
      try {
          const sampleText = "မင်္ဂလာပါ၊ ဝန်ဆောင်မှုပေးရန် အဆင်သင့်ရှိပါတယ်၊ အတူတူစလိုက်ရအောင်";
          if (isEdge) {
              const ut = new SpeechSynthesisUtterance(sampleText);
              ut.rate = ttsSpeed;
              window.speechSynthesis.speak(ut);
          } else {
              const gemini = new GeminiService(getApiKey());
              // @ts-ignore
              const voiceName = GEMINI_VOICES[voiceKey] || 'Puck';
              const audioData = await gemini.generateTTS(sampleText, voiceName, ttsSpeed);
              const binaryString = window.atob(audioData);
              const bytes = new Uint8Array(binaryString.length);
              for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
              const header = getWavHeader(bytes.length, 24000, 1, 16);
              const wavBlob = new Blob([header, bytes], { type: 'audio/wav' });
              new Audio(URL.createObjectURL(wavBlob)).play();
          }
      } catch (e) { console.warn("Voice preview failed", e); }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError('');
    if (authMode === 'login') {
      const { user: u, msg } = await loginUser(email, password);
      if (u) { setUser(u); localStorage.setItem('cm_user', JSON.stringify(u)); refreshUsage(u.id); } else setAuthError(msg);
    } else {
      const { success, msg } = await registerUser(email, password);
      if (success) setAuthError("Registered! Please wait for approval."); else setAuthError(msg);
    }
    setLoading(false);
  };

  const handleCopy = (text: string) => {
      navigator.clipboard.writeText(text);
      alert("Copied to clipboard!");
  };

  const handleDownload = (data: string, filename: string, isUrl: boolean = false) => {
      const a = document.createElement('a');
      if (isUrl) {
          a.href = data;
          a.target = "_blank";
      } else {
          a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(data);
      }
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
  };

  const handleGenerateContent = async () => {
    if (!checkLimit('content')) return;
    if (!cTitle) return alert("Please enter a title");
    setLoading(true);
    try {
      const gemini = new GeminiService(getApiKey());
      const prompt = getContentPrompt(CONTENT_TYPES[cType], cTitle, DURATIONS[cDuration], TONES[cTone], cCustom);
      const text = await gemini.generateContent(prompt, "gemini-3-flash-preview");
      setCResult(text || "No result");
      if (apiKeyType === 'app' && user) { await incrementUsage(user.id, 'content'); refreshUsage(user.id); }
    } catch (e: any) { alert("Error: " + e.message); }
    setLoading(false);
  };

  const handleTranslate = async () => {
    if (!checkLimit('translate')) return;
    let textToTranslate = tText;
    let mediaFile: File | null = null;
    
    if (tInputType === 'file' && tFile) {
        const fileExt = tFile.name.split('.').pop()?.toLowerCase();
        const textExtensions = ['txt', 'srt', 'vtt', 'ass', 'sub'];
        const mediaExtensions = ['mp3', 'mp4', 'wav', 'ogg', 'webm', 'm4a', 'flac', 'aac', 'avi', 'mkv', 'mov'];
        
        if (textExtensions.includes(fileExt || '')) {
            try {
                textToTranslate = await tFile.text();
            } catch (e) {
                return alert("Unable to read file. Please try again.");
            }
        } else if (mediaExtensions.includes(fileExt || '')) {
            mediaFile = tFile;
        } else if (fileExt === 'pdf' || fileExt === 'doc' || fileExt === 'docx') {
            mediaFile = tFile;
        } else {
            return alert("Unsupported file type. Please upload mp4, mp3, txt, srt, word, or pdf files.");
        }
    }
    else if (tInputType === 'url' && tUrl) {
        textToTranslate = '';
    }
    
    if (!textToTranslate && !mediaFile && !tUrl) return alert("No input provided");
    setLoading(true);
    try {
      const gemini = new GeminiService(getApiKey());
      const isSrt = tFormat === 'srt' || (tFile?.name.endsWith('.srt') ?? false);
      
      let result = '';
      
      if (mediaFile) {
          const mediaPart = await fileToGenerativePart(mediaFile);
          const prompt = `You are a professional translator. Your ONLY job is to translate content to ${tLang}.

CRITICAL INSTRUCTIONS:
1. Listen to/read the content carefully from start to finish
2. Extract ALL spoken words, dialogue, or text content
3. Translate EVERYTHING to ${tLang} accurately
4. Keep the original meaning and tone
5. If it's media with speech, transcribe and translate all dialogue
6. ${isSrt ? 'Output in SRT subtitle format with timestamps' : 'Output as plain translated text'}
7. DO NOT add any commentary, explanations, or unrelated content
8. DO NOT make up content - only translate what actually exists in the file

Output ONLY the ${tLang} translation, nothing else.`;
          
          result = await gemini.generateContentWithMedia(prompt, mediaPart);
      } else if (tUrl) {
          const prompt = `You are a professional translator. Access the content at this URL and translate it to ${tLang}.

URL: ${tUrl}

CRITICAL INSTRUCTIONS:
1. Access and analyze the content at this URL carefully
2. If it's a Google Drive link, access the file content
3. If it's audio/video, listen and transcribe all speech
4. If it's a document, read all text content
5. Translate ALL content to ${tLang} accurately
6. Keep the original meaning, tone, and structure
7. ${isSrt ? 'Output in SRT subtitle format' : 'Output as plain translated text'}
8. DO NOT add commentary or unrelated content
9. DO NOT make up content - only translate what actually exists

Output ONLY the ${tLang} translation of the actual content at the URL.`;
          
          result = await gemini.generateContent(prompt, "gemini-3-flash-preview");
      } else {
          const prompt = getTranslatePrompt(tLang, textToTranslate, isSrt);
          result = await gemini.generateContent(prompt, "gemini-3-flash-preview");
      }
      
      setTResult(result || "No result");
      if (apiKeyType === 'app' && user) { await incrementUsage(user.id, 'translate'); refreshUsage(user.id); }
    } catch (e: any) { alert("Error: " + e.message); }
    setLoading(false);
  };

  const getWavHeader = (dataLength: number, sampleRate: number, numChannels: number, bitsPerSample: number) => {
    const buffer = new ArrayBuffer(44);
    const view = new DataView(buffer);
    const writeString = (offset: number, string: string) => { for (let i = 0; i < string.length; i++) view.setUint8(offset + i, string.charCodeAt(i)); };
    writeString(0, 'RIFF'); view.setUint32(4, 36 + dataLength, true); writeString(8, 'WAVE'); writeString(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
    view.setUint16(32, numChannels * (bitsPerSample / 8), true); view.setUint16(34, bitsPerSample, true);
    writeString(36, 'data'); view.setUint32(40, dataLength, true);
    return buffer;
  }

  const handleTTS = async () => {
    if (!ttsText) return alert("Enter text");
    
    if (ttsEngine === 'browser') { 
        setLoading(true);
        try {
            if (backendUrl) {
                const response = await fetch(`${backendUrl}/api/edge-tts`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        text: ttsText,
                        voice: ttsVoice,
                        speed: ttsSpeed
                    })
                });
                
                if (response.ok) {
                    const blob = await response.blob();
                    setTtsAudioUrl(URL.createObjectURL(blob));
                } else {
                    const ut = new SpeechSynthesisUtterance(ttsText); 
                    ut.rate = ttsSpeed;
                    window.speechSynthesis.speak(ut);
                }
            } else {
                const ut = new SpeechSynthesisUtterance(ttsText); 
                ut.rate = ttsSpeed;
                window.speechSynthesis.speak(ut);
            }
        } catch (e) {
            const ut = new SpeechSynthesisUtterance(ttsText); 
            ut.rate = ttsSpeed;
            window.speechSynthesis.speak(ut);
        }
        setLoading(false);
        return; 
    }
    
    if (apiKeyType === 'app') {
        if (!checkLimit('tts_gemini')) return;
        if (ttsText.length > TTS_CHAR_LIMIT) return alert(`App API Limit: ${TTS_CHAR_LIMIT} chars. Use your own API key for unlimited.`);
    }
    setLoading(true);
    try {
      const gemini = new GeminiService(getApiKey());
      const voiceName = GEMINI_VOICES[ttsVoice] || 'Puck';
      const promptWithStyle = `[Voice: ${voiceName}] [Style: ${ttsStyle}] [Maintain consistent voice character throughout] ${ttsText}`;
      const audioData = await gemini.generateTTS(promptWithStyle, voiceName, ttsSpeed);
      const binaryString = window.atob(audioData);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
      const header = getWavHeader(bytes.length, 24000, 1, 16);
      setTtsAudioUrl(URL.createObjectURL(new Blob([header, bytes], { type: 'audio/wav' })));
      if (apiKeyType === 'app' && user) { await incrementUsage(user.id, 'tts_gemini'); refreshUsage(user.id); }
    } catch (e: any) { alert("Error: " + e.message); }
    setLoading(false);
  };

  const handleRefImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
          const files = Array.from(e.target.files);
          if (thumbRefImages.length + files.length > 4) return alert("Max 4 reference images allowed");
          
          for (const file of files) {
              const part = await fileToGenerativePart(file);
              setThumbRefImages(prev => [...prev, `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`]);
          }
      }
  };

  const handleGenerateThumbnail = async () => {
      if (!checkLimit('thumbnail')) return;
      if (!thumbPrompt) return alert("Prompt required");
      setLoading(true);
      try {
          const gemini = new GeminiService(getApiKey());
          
          let captionText = thumbCaption;
          if (thumbSplitCaption && thumbCaption) {
              const len = thumbCaption.length;
              const mid = Math.ceil(len / 2);
              let splitPoint = mid;
              for (let i = mid; i < Math.min(mid + 10, len); i++) {
                  if (thumbCaption[i] === ' ' || thumbCaption[i] === '၊' || thumbCaption[i] === '။') {
                      splitPoint = i + 1;
                      break;
                  }
              }
              captionText = thumbCaption.slice(0, splitPoint).trim() + '\n' + thumbCaption.slice(splitPoint).trim();
          }
          
          let finalPrompt = thumbPrompt;
          
          if (thumbRefImages.length > 0) {
              finalPrompt += `. IMPORTANT: Use the provided reference images as visual inspiration`;
          }
          
          const textInstructions: string[] = [];
          if (captionText) {
              textInstructions.push(`main text "${captionText}" at ${thumbCaptionPos}, font: ${FONT_STYLES[thumbCaptionFont]}`);
          }
          if (thumbText2) {
              textInstructions.push(`${thumbText2Size.toLowerCase()} text "${thumbText2}" at ${thumbText2Pos}`);
          }
          if (thumbText3) {
              textInstructions.push(`${thumbText3Size.toLowerCase()} text "${thumbText3}" at ${thumbText3Pos}`);
          }
          
          if (textInstructions.length > 0) {
              finalPrompt += `. TEXT OVERLAYS (EXACT SPELLING REQUIRED): ${textInstructions.join('; ')}`;
              finalPrompt += `. EXTREMELY IMPORTANT FOR MYANMAR TEXT: You MUST copy the Myanmar text EXACTLY character-by-character as provided. Do NOT modify, rearrange, or change ANY Myanmar characters. Myanmar script is complex - even small changes destroy meaning. Copy the text EXACTLY as given: "${thumbCaption}"`;
          }
          
          finalPrompt += `. CRITICAL: Only include the EXACT text specified above. NO additional text, watermarks, or labels.`;
          
          const images = await gemini.generateImage(finalPrompt, thumbCount, thumbSize, thumbRefImages);
          setThumbImages(images);
          if (apiKeyType === 'app' && user) { await incrementUsage(user.id, 'thumbnail'); refreshUsage(user.id); }
      } catch(e:any) { alert("Error: " + e.message); }
      setLoading(false);
  };

  const fileToGenerativePart = async (file: File) => {
    return new Promise<{inlineData: {data: string, mimeType: string}}>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve({ inlineData: { data: (reader.result as string).split(',')[1], mimeType: file.type } });
      reader.readAsDataURL(file);
    });
  };

  const handleRecap = async () => {
      if (!checkLimit('recap')) return;
      if (!videoFile && !videoUrl) return alert("Provide video");
      setLoading(true);
      setRecapProcessing(true);
      try {
          const apiKey = getApiKey();
          
          const updatedConfig = {
              ...videoConfig,
              blurSubtitles: blur1Enabled || blur2Enabled,
              blurRect: blur1Enabled ? videoConfig.blurRect : { x: 0, y: 0, w: 0, h: 0 },
              blurRect2: blur2Enabled ? videoConfig.blurRect2 : undefined
          };
          
          if (backendUrl) {
              const formData = new FormData();
              if (videoFile) formData.append('file', videoFile);
              if (videoUrl) formData.append('url', videoUrl);
              formData.append('config', JSON.stringify(updatedConfig));
              formData.append('mode', 'full_recap');
              
              setRecapResult({ script: "🎬 Video ကို Process လုပ်နေပါသည်...\n⏳ Step 1/4: Analyzing video content...", status: "processing" });
              
              const response = await fetch(`${backendUrl}/api/generate-recap`, { 
                  method: 'POST', 
                  headers: { 'x-api-key': apiKey }, 
                  body: formData 
              });
              
              const data = await response.json();
              
              if (data.status === 'success') {
                  const fullVideoUrl = data.video_url 
                      ? (data.video_url.startsWith('http') ? data.video_url : `${backendUrl}${data.video_url}`)
                      : undefined;

                  setRecapResult({ 
                      script: data.script || 'Script generated', 
                      audio: data.audio_url || (data.audio_generated ? 'generated' : undefined),
                      videoUrl: fullVideoUrl,
                      status: "success",
                      message: data.message
                  });
              } else {
                  throw new Error(data.message || "Backend processing failed");
              }
          } else {
              if (videoFile && videoFile.size > 20 * 1024 * 1024) throw new Error("File too large for browser mode. Please use backend.");
              
              const gemini = new GeminiService(apiKey);
              setRecapResult({ script: "🎬 Analyzing video...", status: "processing" });
              
              let script = "";
              if (videoFile) {
                  const videoPart = await fileToGenerativePart(videoFile);
                  const prompt = `သင်သည် ကျွမ်းကျင်သော မြန်မာ Movie Recap Script Writer ဖြစ်သည်။ ဤရုပ်ရှင်ကို အစမှအဆုံး သေချာကြည့်ရှုပြီး ပရော်ဖက်ရှင်နယ်ကျသော မြန်မာဘာသာဖြင့် ဇာတ်လမ်းပြန်ပြောချက် script ရေးပါ။

အလွန်အရေးကြီးသော စည်းမျဉ်းများ:
- ရုပ်ရှင်ထဲမှ dialogue များအားလုံးကို သေချာနားထောင်ပြီး ဇာတ်လမ်းပုံစံဖြင့် ပြန်ရေးပါ (dialogue format မသုံးပါနှင့်)
- "ဟုတ်ကဲ့ပါ"၊ "ကောင်းပါပြီ" စသည့် မိတ်ဆက်စကား လုံးဝ မပါရ - ဇာတ်လမ်းကိုပဲ တိုက်ရိုက် စပါ
- [ဇာတ်ဝင်ခန်း]၊ **ခေါင်းစဉ်**၊ နံပါတ်စဉ် လုံးဝ မထည့်ရ
- စာပိုဒ်များဖြင့် ညက်ညက်ညောညော၊ ပြေပြစ်စွာ၊ တဆက်တည်း ရေးပါ
- ဇာတ်လမ်း၏ အဓိကရသ ပေါ်လွင်အောင် ရေးပါ
- ခံစားချက်များ၊ တင်းမာမှုများ ဖော်ပြပါ
- TTS နဲ့ ဖတ်ရလွယ်အောင် သဘာဝကျကျ ရေးပါ (၁၅ မိနစ်စာ)

ပရော်ဖက်ရှင်နယ် မြန်မာ ဇာတ်လမ်း script သာ ထုတ်ပေးပါ။`;
                  script = await gemini.generateMovieScript(videoPart, prompt);
              } else {
                  script = "Browser mode requires video file upload. Google Drive URLs need backend support.";
              }
              
              setRecapResult({ script, status: 'browser_only' }); 
          }
          if (apiKeyType === 'app' && user) { await incrementUsage(user.id, 'recap'); refreshUsage(user.id); }
      } catch (e: any) { 
          setRecapResult({ script: `Error: ${e.message}`, status: 'error' });
      }
      setLoading(false);
      setRecapProcessing(false);
  }

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const reader = new FileReader();
          reader.onloadend = () => {
              setVideoConfig({
                  ...videoConfig,
                  logo: { ...videoConfig.logo!, image: reader.result as string }
              });
          };
          reader.readAsDataURL(file);
      }
  };

  const handleScript = async () => {
      if (!checkLimit('script')) return;
      if (!videoFile && !videoUrl) return alert("Provide video");
      setLoading(true);
      try {
          const apiKey = getApiKey();
          const gemini = new GeminiService(apiKey);
          
          const isMovie = videoFile ? videoFile.size > 100 * 1024 * 1024 : true;
          
          const baseInstruction = isMovie ? 
`သင်သည် ကျွမ်းကျင်သော မြန်မာ Movie Recap Script Writer ဖြစ်သည်။ ဤရုပ်ရှင်ကို အစမှအဆုံးထိ သေချာကြည့်ရှုပြီး ပရော်ဖက်ရှင်နယ်ကျသော ဇာတ်လမ်းပြန်ပြောချက် script ရေးပါ။

ရုပ်ရှင်ဇာတ်လမ်း၏ အဓိကရသ ပေါ်လွင်အောင် အကောင်းဆုံး ရေးသားပေးရမည်။

အလွန်အရေးကြီးသော စည်းမျဉ်းများ:
- ရုပ်ရှင်ထဲမှ dialogue များအားလုံးကို သေချာနားထောင်ပြီး ဇာတ်လမ်းပုံစံဖြင့် ညက်ညက်ညောညော ပြန်ရေးပါ
- Dialogue format (ဥပမာ - "ကိုကို: ..." ) မသုံးပါနှင့်၊ ဇာတ်လမ်းပုံစံဖြင့်သာ ရေးပါ
- "ဟုတ်ကဲ့ပါ"၊ "ကောင်းပါပြီ" စသည့် မိတ်ဆက်/နိဂုံးစကား လုံးဝ မပါရ
- [ဇာတ်ဝင်ခန်း]၊ **ခေါင်းစဉ်**၊ နံပါတ်စဉ် လုံးဝ မထည့်ရ
- စာပိုဒ်များဖြင့် ပြေပြစ်စွာ၊ ညက်ညက်ညောညော တဆက်တည်း ရေးပါ
- အခန်းတိုင်း၊ မြင်ကွင်းတိုင်း အစဉ်လိုက် အသေးစိတ် ဖော်ပြပါ
- ခံစားချက်များ၊ တင်းမာမှုများ ထည့်သွင်းပြီး ဆွဲဆောင်မှုရှိအောင် ရေးပါ
- TTS နဲ့ ဖတ်ရလွယ်အောင် သဘာဝကျကျ ရေးပါ
- ၁၅ မိနစ်စာ script (စာလုံး ၂၀၀၀-၃၀၀၀) ရေးပါ

${scriptCustomPrompt ? `ထပ်ဆောင်း ညွှန်ကြားချက်: ${scriptCustomPrompt}` : ''}

ပရော်ဖက်ရှင်နယ် မြန်မာ ဇာတ်လမ်း script သာ ထုတ်ပေးပါ။` :

`သင်သည် ကျွမ်းကျင်သော မြန်မာ Content Script Writer ဖြစ်သည်။ ဤ video ကို သေချာကြည့်ရှုပြီး ပရော်ဖက်ရှင်နယ်ကျသော script ရေးပါ။

ညွှန်ကြားချက်များ:
- "ဟုတ်ကဲ့ပါ"၊ "ကောင်းပါပြီ" စသည့် မိတ်ဆက်စကား မထည့်ရ
- Video content ကိုပဲ တိုက်ရိုက် ရေးပါ
- Video ကြာချိန်၏ ၂ ဆ script ရေးပါ
- AI commentary ထည့်ပြီး content ကို ချဲ့ပါ
- စာပိုဒ်များဖြင့် ညက်ညက်ညောညော တဆက်တည်း ရေးပါ
- ခေါင်းစဉ်၊ နံပါတ်စဉ် မထည့်ရ

${scriptCustomPrompt ? `ထပ်ဆောင်း: ${scriptCustomPrompt}` : ''}

ပရော်ဖက်ရှင်နယ် မြန်မာ script သာ ထုတ်ပေးပါ။`;

          setScriptResult("📝 AI က Script ရေးပေးနေပါတယ်...");
          
          let script = "";
          
          if (backendUrl && (videoFile || videoUrl)) {
              const formData = new FormData();
              if (videoFile) formData.append('file', videoFile);
              if (videoUrl) formData.append('url', videoUrl);
              formData.append('instruction', baseInstruction);
              
              const response = await fetch(`${backendUrl}/api/generate-script`, { 
                  method: 'POST', 
                  headers: { 'x-api-key': apiKey }, 
                  body: formData 
              });
              const data = await response.json();
              if(data.status === 'success') {
                  script = data.script;
              } else {
                  throw new Error(data.message || "Backend error");
              }
          } else if (videoFile) {
              if (videoFile.size > 20 * 1024 * 1024) throw new Error("File too large for browser mode. Use backend for large files.");
              const videoPart = await fileToGenerativePart(videoFile);
              script = await gemini.generateMovieScript(videoPart, baseInstruction);
          } else if (videoUrl) {
              throw new Error("Google Drive links require backend support. Please ensure backend is connected.");
          }
          
          setScriptResult(script);
          if (apiKeyType === 'app' && user) { await incrementUsage(user.id, 'script'); refreshUsage(user.id); }
      } catch(e:any) { 
          if (e.message.includes('400') || e.message.includes('invalid argument')) {
              setScriptResult(`Error: ဖိုင်အရွယ်အစားကြီးလွန်းပါသည်။ Gemini API တွင် video file size limit ရှိပါသည်။\n\nဖြေရှင်းနည်း:\n1. Video ကို compress လုပ်ပါ (720p သို့ 480p)\n2. Video ကို အပိုင်းခွဲပြီး တင်ပါ\n3. Backend server ကို သုံးပါ`);
          } else {
              setScriptResult(`Error: ${e.message}`);
          }
      }
      setLoading(false);
  }

  const getDaysLeft = (start?: string) => { if(!start) return 30; const daysPassed = Math.floor((new Date().getTime() - new Date(start).getTime()) / (1000 * 3600 * 24)); return Math.max(0, 30 - daysPassed); };
  const handleSaveBackend = (url: string) => { setBackendUrl(url); localStorage.setItem('cm_backend_url', url); initializeApiKey(url); };
  const renderUsageBar = () => { if (!user) return null; return ( <div className="bg-bg-input border border-white/10 rounded-xl p-4 mb-6 text-sm shadow-lg"> <div className="flex flex-col md:flex-row items-center gap-2 mb-3 pb-3 border-b border-white/10"> <span className="text-xl">📊</span> <span className="font-bold text-slate-200">ယနေ့ အသုံးပြုမှု (Daily Usage):</span> {apiKeyType === 'own' && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded ml-auto">Own API: Unlimited</span>} </div> <div className="grid grid-cols-3 sm:grid-cols-6 gap-2"> {Object.entries(DAILY_LIMITS).map(([key, limit]) => { 
      // @ts-ignore
      const used = usage[key] || 0; const isFull = used >= limit && apiKeyType !== 'own'; const label = key.charAt(0).toUpperCase() + key.slice(1); return ( <div key={key} className={`flex flex-col items-center justify-center p-2 rounded-lg border ${isFull ? 'bg-red-500/10 border-red-500/50' : 'bg-white/5 border-white/10'}`}> <span className="text-slate-400 text-[10px] mb-1 truncate w-full text-center">{label}</span> <span className={`font-mono font-bold text-sm ${isFull ? 'text-red-400' : 'text-accent'}`}> {apiKeyType === 'own' ? '∞' : `${used}/${limit}`} </span> </div> ); })} </div> </div> ); };
  const renderHelpBox = (type: string) => { 
      // @ts-ignore
      const helpText = HELP_TEXTS[type]; if (!helpText) return null; return ( <div className="mt-8 p-6 bg-blue-900/10 border border-blue-500/30 rounded-2xl text-slate-300 leading-relaxed shadow-lg"> <h4 className="flex items-center gap-2 font-bold text-blue-400 mb-4 text-lg border-b border-blue-500/20 pb-2"> <span>💡</span> အသုံးပြုပုံ လမ်းညွှန် </h4> <div className="whitespace-pre-wrap text-sm md:text-base font-sans opacity-90">{helpText}</div> </div> ); }

  if (!user) { return ( <div className="min-h-screen flex items-center justify-center p-4"> <div className="max-w-md w-full bg-bg-card border border-white/10 p-8 rounded-2xl shadow-2xl backdrop-blur-xl"> <div className="text-center mb-8"> <h1 className="text-4xl font-bold bg-gradient-to-r from-primary-light to-accent bg-clip-text text-transparent mb-2">🎬 Creator Mate</h1> <p className="text-slate-400">Content Creator's Toolkit</p> </div> <div className="flex gap-4 mb-6"> <button onClick={() => setAuthMode('login')} className={`flex-1 py-2 rounded-lg transition-all ${authMode==='login' ? 'bg-primary text-white' : 'bg-bg-input text-slate-400'}`}>Login</button> <button onClick={() => setAuthMode('register')} className={`flex-1 py-2 rounded-lg transition-all ${authMode==='register' ? 'bg-primary text-white' : 'bg-bg-input text-slate-400'}`}>Register</button> </div> <form onSubmit={handleAuth} className="space-y-4"> <div><label className="block text-sm font-medium text-slate-300 mb-1">Email</label><input type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary focus:outline-none" /></div> <div><label className="block text-sm font-medium text-slate-300 mb-1">Password</label><input type="password" required value={password} onChange={e=>setPassword(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary focus:outline-none" /></div> {authError && <div className="p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-200 text-sm">{authError}</div>} <button disabled={loading} type="submit" className="w-full bg-gradient-to-r from-primary to-purple-600 hover:from-primary-light hover:to-primary text-white font-bold py-3 rounded-xl shadow-lg">{loading ? 'Processing...' : (authMode === 'login' ? 'Login' : 'Register')}</button> </form> </div> </div> ); }

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary-light to-accent bg-clip-text text-transparent">🎬 Creator Mate</h1>
          <p className="text-slate-400">Welcome, {user.email}</p>
        </div>
        <div className="flex gap-2">
            {user.is_admin && <button onClick={() => setActiveTab('admin')} className="px-4 py-2 bg-purple-900/50 hover:bg-purple-800 text-purple-200 rounded-lg border border-purple-500/30">Admin Panel</button>}
            <button onClick={() => { setUser(null); localStorage.removeItem('cm_user'); }} className="px-4 py-2 bg-slate-800 hover:bg-red-900/50 text-slate-300 rounded-lg border border-white/5">Logout</button>
        </div>
      </div>

      {/* Settings & Tabs - Only Visible to Admin */}
      {user.is_admin && (
          <div className="bg-bg-card border border-white/5 rounded-2xl p-6 mb-8 shadow-xl">
             <h3 className="text-lg font-semibold text-white mb-4">⚙️ API & Backend Settings (Admin Only)</h3>
             <div className="flex flex-col gap-4">
                 <div className="flex flex-col md:flex-row gap-4 items-center">
                    <div className="flex bg-bg-input rounded-xl p-1 border border-white/10 shrink-0">
                       <button onClick={() => setApiKeyType('app')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${apiKeyType === 'app' ? 'bg-primary text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}>App API</button>
                       <button onClick={() => setApiKeyType('own')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${apiKeyType === 'own' ? 'bg-primary text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}>Own API</button>
                    </div>
                    {apiKeyType === 'own' && <input type="password" placeholder="Paste your Gemini API Key here..." value={ownApiKey} onChange={(e) => setOwnApiKey(e.target.value)} className="w-full md:flex-1 bg-bg-input border border-white/10 rounded-xl px-4 py-2 text-white focus:border-primary focus:outline-none placeholder-slate-500" />}
                 </div>
                 
                 <div className="flex flex-col md:flex-row gap-4 items-center border-t border-white/5 pt-4">
                    <label className="text-sm font-medium text-slate-300 whitespace-nowrap">🐍 Python Backend URL:</label>
                    <input type="text" value={backendUrl} onChange={(e) => handleSaveBackend(e.target.value)} className="flex-1 w-full bg-bg-input border border-white/10 rounded-xl px-4 py-2 text-white focus:border-primary focus:outline-none placeholder-slate-500" />
                    <button onClick={() => initializeApiKey(backendUrl)} className="p-2 bg-white/10 hover:bg-white/20 rounded-lg text-slate-300 text-xs whitespace-nowrap">↻ Retry</button>
                    <div className={`text-xs px-3 py-1 rounded-full border ${backendUrl ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400'}`}>
                        {backendUrl ? "✅ Connected" : "⚠️ Frontend Only (Max 20MB)"}
                    </div>
                 </div>

                 <div className="flex flex-col gap-1 pt-2 text-xs">
                    <div className="flex items-center gap-2">
                        <span className="text-slate-400">Server API Key Status:</span>
                        {serverStatus === 'connected' && <span className="text-green-400 bg-green-500/10 px-2 py-0.5 rounded border border-green-500/30">✅ Ready (Server Key Loaded)</span>}
                        {serverStatus === 'missing_key' && <span className="text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/30">❌ Missing</span>}
                    </div>
                 </div>
             </div>
          </div>
      )}
      
      {!user.is_admin && (
           <div className="flex items-center justify-end mb-4">
                <div className="flex bg-bg-input rounded-xl p-1 border border-white/10">
                   <button onClick={() => setApiKeyType('app')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${apiKeyType === 'app' ? 'bg-primary text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}>App API</button>
                   <button onClick={() => setApiKeyType('own')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${apiKeyType === 'own' ? 'bg-primary text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}>Own API</button>
                </div>
                {apiKeyType === 'own' && <input type="password" placeholder="Paste Gemini Key..." value={ownApiKey} onChange={(e) => setOwnApiKey(e.target.value)} className="ml-2 bg-bg-input border border-white/10 rounded-xl px-4 py-2 text-white focus:border-primary focus:outline-none placeholder-slate-500" />}
           </div>
      )}

      {renderUsageBar()}

      <div className="flex overflow-x-auto gap-2 mb-6 pb-2 scrollbar-hide">
        {[
            { id: 'content', label: '✍️ Content', color: 'from-purple-500 to-indigo-500' },
            { id: 'translate', label: '🌐 Translate', color: 'from-blue-500 to-cyan-500' },
            { id: 'tts', label: '🎙️ TTS', color: 'from-pink-500 to-rose-500' },
            { id: 'thumbnail', label: '🖼️ Thumbnail', color: 'from-orange-500 to-amber-500' },
            { id: 'recap', label: '🎬 Recap', color: 'from-red-500 to-orange-600' },
            { id: 'script', label: '📜 Script', color: 'from-emerald-500 to-teal-600' }
        ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)} className={`px-4 py-2 text-sm rounded-xl font-medium whitespace-nowrap transition-all ${activeTab === tab.id ? `bg-gradient-to-r ${tab.color} text-white shadow-lg transform scale-105` : 'bg-bg-card text-slate-400 hover:bg-white/5'}`}>{tab.label}</button>
        ))}
      </div>
      
      <div className="bg-bg-card border border-white/5 rounded-3xl p-6 md:p-8 min-h-[500px] shadow-xl backdrop-blur-xl relative">
        {activeTab === 'content' && (
            <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2"><label className="text-sm font-medium text-slate-300">📝 Title</label><input value={cTitle} onChange={e=>setCTitle(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white focus:border-primary focus:outline-none" /></div>
                    <div className="space-y-2"><label className="text-sm font-medium text-slate-300">📂 Type</label><select value={cType} onChange={e=>setCType(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white">{Object.keys(CONTENT_TYPES).map(k => <option key={k} value={k}>{k}</option>)}</select></div>
                    <div className="space-y-2"><label className="text-sm font-medium text-slate-300">⏱️ Duration</label><select value={cDuration} onChange={e=>setCDuration(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white">{Object.keys(DURATIONS).map(k => <option key={k} value={k}>{k}</option>)}</select></div>
                    <div className="space-y-2"><label className="text-sm font-medium text-slate-300">🎨 Tone</label><select value={cTone} onChange={e=>setCTone(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white">{Object.keys(TONES).map(k => <option key={k} value={k}>{k}</option>)}</select></div>
                </div>
                <div className="space-y-2"><label className="text-sm font-medium text-slate-300">🎯 Custom Instructions</label><textarea value={cCustom} onChange={e=>setCCustom(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white h-24" /></div>
                
                {isLimitReached('content') ? (
                     <div className="p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-center text-red-200 font-bold">⚠️ ယနေ့အတွက် Content အသုံးပြုမှု ပြည့်သွားပါပြီ (Daily Limit Reached)</div>
                ) : (
                    <button onClick={handleGenerateContent} disabled={loading} className="w-full py-4 bg-gradient-to-r from-primary to-purple-600 rounded-xl text-white font-bold hover:shadow-lg transition-all">{loading ? 'Generating...' : '✨ Generate Content'}</button>
                )}
                
                {cResult && (
                    <div className="mt-8 space-y-2">
                        <div className="flex justify-end gap-2">
                             <button onClick={() => handleCopy(cResult)} className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded text-xs text-white">Copy</button>
                             <button onClick={() => setCResult('')} className="px-3 py-1 bg-red-500/20 hover:bg-red-500/40 rounded text-xs text-red-200">Clear</button>
                        </div>
                        <div className="bg-bg-input p-6 rounded-2xl border border-white/5 whitespace-pre-wrap text-slate-300 h-80 overflow-y-auto custom-scrollbar">{cResult}</div>
                    </div>
                )}
                {renderHelpBox('content')}
            </div>
        )}
        
        {activeTab === 'translate' && (
             <div className="space-y-6">
                <div className="flex gap-4 mb-4">
                     <label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="tInput" checked={tInputType==='text'} onChange={()=>setTInputType('text')} className="accent-primary" /> 📝 Text Paste</label>
                     <label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="tInput" checked={tInputType==='file'} onChange={()=>setTInputType('file')} className="accent-primary" /> 📁 File Upload</label>
                     <label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="tInput" checked={tInputType==='url'} onChange={()=>setTInputType('url')} className="accent-primary" /> 🔗 URL</label>
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-300">🎯 Target Language</label>
                    <select value={tLang} onChange={e=>setTLang(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white">{LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}</select>
                </div>
                {tInputType === 'text' && <textarea value={tText} onChange={e=>setTText(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white h-40" placeholder="Paste text here..." />}
                {tInputType === 'file' && (
                    <div className="border-2 border-dashed border-white/20 rounded-xl p-8 text-center bg-bg-input/50">
                        <input type="file" onChange={e => setTFile(e.target.files?.[0] || null)} className="hidden" id="t-file-upload" />
                        <label htmlFor="t-file-upload" className="cursor-pointer flex flex-col items-center"><span className="text-3xl mb-2">📂</span><span className="text-slate-300">{tFile ? tFile.name : "Upload File (Max 900MB)"}</span></label>
                    </div>
                )}
                {tInputType === 'url' && <input value={tUrl} onChange={e=>setTUrl(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white" placeholder="Google Drive Link..." />}
                
                {isLimitReached('translate') ? (
                     <div className="p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-center text-red-200 font-bold">⚠️ ယနေ့အတွက် Translate အသုံးပြုမှု ပြည့်သွားပါပြီ (Daily Limit Reached)</div>
                ) : (
                    <button onClick={handleTranslate} disabled={loading} className="w-full py-4 bg-gradient-to-r from-accent to-cyan-600 rounded-xl text-white font-bold hover:shadow-lg transition-all">{loading ? 'Translating...' : '🌐 Translate'}</button>
                )}
                
                {tResult && (
                    <div className="mt-8 space-y-2">
                        <div className="flex justify-end gap-2">
                             <button onClick={() => handleCopy(tResult)} className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded text-xs text-white">Copy</button>
                             <button onClick={() => setTResult('')} className="px-3 py-1 bg-red-500/20 hover:bg-red-500/40 rounded text-xs text-red-200">Clear</button>
                        </div>
                        <div className="bg-bg-input p-6 rounded-2xl border border-white/5 whitespace-pre-wrap text-slate-300 h-80 overflow-y-auto custom-scrollbar">{tResult}</div>
                    </div>
                )}
                {renderHelpBox('translate')}
             </div>
        )}

        {activeTab === 'tts' && (
            <div className="space-y-6">
                 <div className="flex gap-4 p-1 bg-bg-input rounded-xl border border-white/10 w-fit">
                    <button onClick={()=>setTtsEngine('browser')} className={`px-4 py-2 rounded-lg text-sm transition-all ${ttsEngine==='browser' ? 'bg-primary text-white' : 'text-slate-400'}`}>⚡ Edge TTS (Unlimited)</button>
                    <button onClick={()=>setTtsEngine('gemini')} className={`px-4 py-2 rounded-lg text-sm transition-all ${ttsEngine==='gemini' ? 'bg-primary text-white' : 'text-slate-400'}`}>✨ Gemini TTS</button>
                 </div>
                 <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2"><label className="text-sm font-medium text-slate-300">🔊 Voice (Click to Preview)</label><select value={ttsVoice} onChange={e=>{setTtsVoice(e.target.value); handleVoicePreview(e.target.value, ttsEngine==='browser');}} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white">{ttsEngine === 'gemini' ? Object.keys(GEMINI_VOICES).map(k => <option key={k} value={k}>{k}</option>) : EDGE_VOICES_MOCK.map(k => <option key={k} value={k}>{k}</option>)}</select></div>
                    <div className="space-y-2"><label className="text-sm font-medium text-slate-300">🎭 Style</label><select value={ttsStyle} onChange={e=>setTtsStyle(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white">{TTS_STYLES.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                 </div>
                 <div className="space-y-2">
                     <label className="text-sm font-medium text-slate-300">⚡ Speed: {ttsSpeed.toFixed(1)}x</label>
                     <input type="range" min="0.1" max="2.0" step="0.1" value={ttsSpeed} onChange={e=>setTtsSpeed(parseFloat(e.target.value))} className="w-full accent-primary" />
                 </div>
                 <div className="space-y-2">
                     <div className="flex justify-between items-center">
                         <label className="text-sm font-medium text-slate-300">Text</label>
                         {ttsText && <button onClick={() => setTtsText('')} className="px-2 py-1 bg-red-500/20 hover:bg-red-500/40 rounded text-xs text-red-200">Clear Text</button>}
                     </div>
                     <textarea value={ttsText} onChange={e=>setTtsText(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white h-40" placeholder="Enter text to convert to speech..." />
                     <div className="text-right text-xs text-slate-500">
                         {ttsText.length} chars 
                         {ttsEngine === 'gemini' && apiKeyType === 'app' && <span className="text-red-400 ml-2">(App Limit: {TTS_CHAR_LIMIT})</span>}
                         {ttsEngine === 'gemini' && apiKeyType === 'own' && <span className="text-green-400 ml-2">(Unlimited - Own API)</span>}
                         {ttsEngine === 'browser' && <span className="text-green-400 ml-2">(No Limit)</span>}
                     </div>
                 </div>
                 
                 {isLimitReached('tts_gemini') && ttsEngine === 'gemini' && apiKeyType === 'app' ? (
                     <div className="p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-center text-red-200 font-bold">⚠️ ယနေ့အတွက် Gemini TTS အသုံးပြုမှု ပြည့်သွားပါပြီ (Daily Limit Reached)</div>
                 ) : (
                     <button onClick={handleTTS} disabled={loading} className="w-full py-4 bg-gradient-to-r from-pink-500 to-rose-600 rounded-xl text-white font-bold hover:shadow-lg transition-all">{loading ? 'Generating...' : '🎙️ Generate Audio'}</button>
                 )}
                 
                 {ttsAudioUrl && (
                     <div className="mt-6 space-y-2">
                         <div className="flex justify-end gap-2">
                            <button onClick={() => ttsAudioUrl && handleDownload(ttsAudioUrl, "tts_audio.wav", true)} className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded text-xs text-white">Download</button>
                            <button onClick={() => setTtsAudioUrl(null)} className="px-3 py-1 bg-red-500/20 hover:bg-red-500/40 rounded text-xs text-red-200">Clear</button>
                         </div>
                         <div className="p-4 bg-bg-input rounded-xl border border-white/10"><audio controls src={ttsAudioUrl} className="w-full" /></div>
                     </div>
                 )}
                 {renderHelpBox('tts')}
            </div>
        )}

        {activeTab === 'thumbnail' && (
            <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2"><label className="text-sm font-medium text-slate-300">📋 Template</label><select value={thumbTemplate} onChange={e=>{setThumbTemplate(e.target.value); setThumbPrompt(THUMBNAIL_TEMPLATES[e.target.value]);}} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white">{Object.keys(THUMBNAIL_TEMPLATES).map(k => <option key={k} value={k}>{k}</option>)}</select></div>
                    <div className="space-y-2">
                         <label className="text-sm font-medium text-slate-300">📐 Aspect Ratio</label>
                         <div className="flex flex-wrap gap-2">{Object.keys(THUMBNAIL_SIZES_ICONS).map(size => (<button key={size} onClick={()=>setThumbSize(size)} className={`px-3 py-2 rounded-lg border text-sm ${thumbSize===size ? 'bg-primary border-primary text-white' : 'bg-bg-input border-white/10 text-slate-400'}`}>{THUMBNAIL_SIZES_ICONS[size as keyof typeof THUMBNAIL_SIZES_ICONS]} {size}</button>))}</div>
                    </div>
                </div>
                
                {/* Reference Images UI */}
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-300">🖼️ Reference Images (Max 4)</label>
                    <div className="flex gap-2 flex-wrap">
                        {thumbRefImages.map((img, i) => (
                            <div key={i} className="relative w-16 h-16 rounded overflow-hidden border border-white/20 group">
                                <img src={img} alt={`Ref ${i}`} className="w-full h-full object-cover" />
                                <button onClick={() => setThumbRefImages(prev => prev.filter((_, idx) => idx !== i))} className="absolute top-0 right-0 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center">×</button>
                            </div>
                        ))}
                        {thumbRefImages.length < 4 && (
                            <label className="w-16 h-16 rounded border border-dashed border-white/30 flex items-center justify-center cursor-pointer hover:bg-white/5">
                                <span className="text-2xl text-slate-400">+</span>
                                <input type="file" accept="image/*" multiple onChange={handleRefImageUpload} className="hidden" />
                            </label>
                        )}
                    </div>
                </div>

                <div className="space-y-2"><label className="text-sm font-medium text-slate-300">✏️ Prompt</label><textarea value={thumbPrompt} onChange={e=>setThumbPrompt(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white h-24" /></div>
                
                <div className="flex items-center gap-4">
                     <span className="text-sm text-slate-300">Image Count:</span>
                     <button onClick={()=>setThumbCount(1)} className={`px-3 py-1 rounded border ${thumbCount===1 ? 'bg-primary border-primary' : 'bg-transparent border-white/20'}`}>1</button>
                     <button onClick={()=>setThumbCount(2)} className={`px-3 py-1 rounded border ${thumbCount===2 ? 'bg-primary border-primary' : 'bg-transparent border-white/20'}`}>2</button>
                </div>

                <div className="bg-bg-input/30 p-4 rounded-xl border border-white/5 space-y-4">
                    <label className="text-sm font-bold text-slate-300">Text Overlays (စာလုံးများ)</label>
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs text-slate-400"><span>Main Caption (ခေါင်းစဉ်မကြီး)</span><span>Font & Pos</span></div>
                        <div className="flex gap-2 flex-wrap md:flex-nowrap">
                            <input value={thumbCaption} onChange={e=>setThumbCaption(e.target.value)} placeholder="Main Title (e.g. MOVIE RECAP)" className="flex-1 bg-bg-input border border-white/10 rounded-lg px-3 py-2 text-white min-w-[150px]" />
                            <select value={thumbCaptionPos} onChange={e=>setThumbCaptionPos(e.target.value)} className="bg-bg-input border border-white/10 rounded-lg px-2 text-white text-sm w-28">
                                {["Top", "Bottom", "Middle", "Top Left", "Top Right", "Bottom Left", "Bottom Right"].map(p=><option key={p} value={p}>{p}</option>)}
                            </select>
                            <select value={thumbCaptionFont} onChange={e=>setThumbCaptionFont(e.target.value)} className="bg-bg-input border border-white/10 rounded-lg px-2 text-white text-sm w-32">{Object.keys(FONT_STYLES).map(k=><option key={k}>{k}</option>)}</select>
                        </div>
                        <label className="flex items-center gap-2 text-xs text-slate-400 mt-2 cursor-pointer">
                            <input type="checkbox" checked={thumbSplitCaption} onChange={e=>setThumbSplitCaption(e.target.checked)} className="accent-primary" />
                            ✂️ ၂ ကြောင်းခွဲမည် (Split into 2 lines)
                        </label>
                    </div>
                     <div className="space-y-1">
                        <div className="flex gap-2 flex-wrap md:flex-nowrap">
                            <input value={thumbText2} onChange={e=>setThumbText2(e.target.value)} placeholder="e.g. ဖြစ်ရပ်မှန်" className="flex-1 bg-bg-input border border-white/10 rounded-lg px-3 py-2 text-white min-w-[150px]" />
                            <select value={thumbText2Pos} onChange={e=>setThumbText2Pos(e.target.value)} className="bg-bg-input border border-white/10 rounded-lg px-2 text-white text-sm w-28">
                                {["Top Left", "Top Right", "Top", "Bottom Left", "Bottom Right"].map(p=><option key={p} value={p}>{p}</option>)}
                            </select>
                             <select value={thumbText2Size} onChange={e=>setThumbText2Size(e.target.value)} className="bg-bg-input border border-white/10 rounded-lg px-2 text-white text-sm w-24">
                                {["Small", "Medium"].map(s=><option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                    </div>
                     <div className="space-y-1">
                        <div className="flex gap-2 flex-wrap md:flex-nowrap">
                            <input value={thumbText3} onChange={e=>setThumbText3(e.target.value)} placeholder="e.g. တင်ဆက်သူ - မိုး" className="flex-1 bg-bg-input border border-white/10 rounded-lg px-3 py-2 text-white min-w-[150px]" />
                            <select value={thumbText3Pos} onChange={e=>setThumbText3Pos(e.target.value)} className="bg-bg-input border border-white/10 rounded-lg px-2 text-white text-sm w-28">
                                 {["Top Left", "Top Right", "Top", "Bottom Left", "Bottom Right"].map(p=><option key={p} value={p}>{p}</option>)}
                            </select>
                             <select value={thumbText3Size} onChange={e=>setThumbText3Size(e.target.value)} className="bg-bg-input border border-white/10 rounded-lg px-2 text-white text-sm w-24">
                                {["Small", "Medium"].map(s=><option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                    </div>
                </div>
                
                {isLimitReached('thumbnail') ? (
                     <div className="p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-center text-red-200 font-bold">⚠️ ယနေ့အတွက် Thumbnail အသုံးပြုမှု ပြည့်သွားပါပြီ (Daily Limit Reached)</div>
                ) : (
                    <button onClick={handleGenerateThumbnail} disabled={loading} className="w-full py-4 bg-gradient-to-r from-orange-500 to-amber-600 rounded-xl text-white font-bold hover:shadow-lg transition-all">{loading ? 'Generating...' : '✨ Generate Thumbnail'}</button>
                )}
                
                {thumbImages.length > 0 && (
                    <div className="mt-8">
                         <div className="flex justify-end gap-2 mb-2">
                             <button onClick={() => setThumbImages([])} className="px-3 py-1 bg-red-500/20 hover:bg-red-500/40 rounded text-xs text-red-200">Clear</button>
                        </div>
                        <div className="flex flex-wrap justify-center gap-4">
                            {thumbImages.map((img, idx) => (
                                <div key={idx} className="relative group">
                                    <img src={img} alt="Thumbnail" className="rounded-xl border border-white/10 w-full max-w-sm" />
                                    <button onClick={() => handleDownload(img, `thumbnail_${idx}.png`, true)} className="absolute bottom-2 right-2 bg-black/50 hover:bg-black/80 text-white px-2 py-1 rounded text-xs backdrop-blur-sm">Download</button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                {renderHelpBox('thumbnail')}
            </div>
        )}

        {activeTab === 'recap' && (
             <div className="space-y-6">
                <div className="border-2 border-dashed border-white/20 rounded-xl p-8 text-center bg-bg-input/50 transition-all hover:bg-bg-input hover:border-primary/50">
                    <input type="file" accept="video/*" onChange={e => setVideoFile(e.target.files?.[0] || null)} className="hidden" id="recap-video-upload" />
                    <label htmlFor="recap-video-upload" className="cursor-pointer flex flex-col items-center">
                        <span className="text-4xl mb-4">🎬</span>
                        <span className="text-slate-300 font-medium text-lg">{videoFile ? videoFile.name : "Upload Video (Click to Browse)"}</span>
                        <span className="text-slate-500 text-sm mt-2">{backendUrl ? "Limited Size 888 MB" : "Max 20MB (Browser Mode)"}</span>
                    </label>
                </div>
                <input value={videoUrl} onChange={e=>setVideoUrl(e.target.value)} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-3 text-white" placeholder="Google Drive Link..." />
                
                {/* Video Preview with Overlays */}
                {(videoPreviewUrl) && (
                    <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-white/10 mx-auto w-full max-w-2xl">
                        {videoFile ? (
                            <video src={videoPreviewUrl} controls className="w-full h-full object-contain" />
                        ) : (
                            <iframe src={videoPreviewUrl} className="w-full h-full" allowFullScreen />
                        )}
                        {/* Blur Box 1 - Centered horizontally */}
                        {blur1Enabled && (
                            <div 
                                className="absolute bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-[10px] text-white/50"
                                style={{
                                    left: `${(100 - videoConfig.blurRect.w) / 2}%`, 
                                    top: `${videoConfig.blurRect.y}%`,
                                    width: `${videoConfig.blurRect.w}%`, 
                                    height: `${videoConfig.blurRect.h}%`
                                }}
                            >Blur 1</div>
                        )}
                         {/* Blur Box 2 - Centered horizontally */}
                        {blur2Enabled && videoConfig.blurRect2 && (
                            <div 
                                className="absolute bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-[10px] text-white/50"
                                style={{
                                    left: `${(100 - videoConfig.blurRect2.w) / 2}%`, 
                                    top: `${videoConfig.blurRect2.y}%`,
                                    width: `${videoConfig.blurRect2.w}%`, 
                                    height: `${videoConfig.blurRect2.h}%`
                                }}
                            >Blur 2</div>
                        )}
                        {/* Watermark Preview */}
                        {videoConfig.watermark?.text && (
                            <div 
                                className="absolute bg-blue-500/30 border border-blue-400/50 flex items-center justify-center text-xs text-white px-2 py-1"
                                style={{
                                    left: `${videoConfig.watermark.x}%`, top: `${videoConfig.watermark.y}%`,
                                    opacity: videoConfig.watermark.opacity,
                                    fontSize: `${videoConfig.watermark.size * 0.5}px`
                                }}
                            >{videoConfig.watermark.text}</div>
                        )}
                        {/* Logo Preview */}
                        {videoConfig.logo?.image && (
                            <div 
                                className="absolute"
                                style={{
                                    left: `${videoConfig.logo.x}%`, top: `${videoConfig.logo.y}%`,
                                    width: `${videoConfig.logo.size}%`
                                }}
                            >
                                <img src={videoConfig.logo.image} alt="Logo" className="w-full h-auto rounded" />
                            </div>
                        )}
                        {/* Crop Box Preview (simplified) */}
                        {showCrop && videoConfig.crop && (
                             <div 
                                className="absolute border-2 border-red-500 bg-transparent pointer-events-none"
                                style={{
                                    left: `${videoConfig.crop.x}%`, top: `${videoConfig.crop.y}%`,
                                    width: `${videoConfig.crop.w}%`, height: `${videoConfig.crop.h}%`
                                }}
                            />
                        )}
                    </div>
                )}

                <div className="bg-bg-input/30 p-6 rounded-2xl border border-white/5 space-y-4">
                    <h3 className="text-white font-semibold flex justify-between">
                        <span>Settings</span>
                        <button onClick={()=>setShowCrop(!showCrop)} className={`text-xs px-2 py-1 rounded ${showCrop ? 'bg-red-500 text-white' : 'bg-white/10 text-slate-300'}`}>Toggle Crop View</button>
                    </h3>
                    
                    {/* Blur Settings - Separate Toggles */}
                    <div className="space-y-3 border-b border-white/5 pb-4">
                        <span className="text-slate-300 text-sm font-medium">Blur Subtitles</span>
                        
                        {/* Blur Box 1 */}
                        <div className="bg-bg-input/50 p-3 rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs text-slate-400">Blur Area 1 (Bottom)</span>
                                <input type="checkbox" checked={blur1Enabled} onChange={e=>setBlur1Enabled(e.target.checked)} className="accent-primary w-4 h-4" />
                            </div>
                            {blur1Enabled && (
                                <div className="grid grid-cols-3 gap-2 text-xs">
                                    <div><label className="text-[10px] text-slate-500">Y Position</label><input type="range" min="0" max="100" value={videoConfig.blurRect.y} onChange={e=>setVideoConfig({...videoConfig, blurRect:{...videoConfig.blurRect, y: parseInt(e.target.value)}})} className="w-full accent-primary h-1" /></div>
                                    <div><label className="text-[10px] text-slate-500">Height</label><input type="range" min="1" max="50" value={videoConfig.blurRect.h} onChange={e=>setVideoConfig({...videoConfig, blurRect:{...videoConfig.blurRect, h: parseInt(e.target.value)}})} className="w-full accent-primary h-1" /></div>
                                    <div><label className="text-[10px] text-slate-500">Width</label><input type="range" min="10" max="100" value={videoConfig.blurRect.w} onChange={e=>setVideoConfig({...videoConfig, blurRect:{...videoConfig.blurRect, w: parseInt(e.target.value)}})} className="w-full accent-primary h-1" /></div>
                                </div>
                            )}
                        </div>
                        
                        {/* Blur Box 2 */}
                        <div className="bg-bg-input/50 p-3 rounded-lg">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs text-slate-400">Blur Area 2 (Top)</span>
                                <input type="checkbox" checked={blur2Enabled} onChange={e=>setBlur2Enabled(e.target.checked)} className="accent-primary w-4 h-4" />
                            </div>
                            {blur2Enabled && videoConfig.blurRect2 && (
                                <div className="grid grid-cols-3 gap-2 text-xs">
                                    <div><label className="text-[10px] text-slate-500">Y Position</label><input type="range" min="0" max="100" value={videoConfig.blurRect2.y} onChange={e=>setVideoConfig({...videoConfig, blurRect2:{...videoConfig.blurRect2!, y: parseInt(e.target.value)}})} className="w-full accent-primary h-1" /></div>
                                    <div><label className="text-[10px] text-slate-500">Height</label><input type="range" min="1" max="50" value={videoConfig.blurRect2.h} onChange={e=>setVideoConfig({...videoConfig, blurRect2:{...videoConfig.blurRect2!, h: parseInt(e.target.value)}})} className="w-full accent-primary h-1" /></div>
                                    <div><label className="text-[10px] text-slate-500">Width</label><input type="range" min="10" max="100" value={videoConfig.blurRect2.w} onChange={e=>setVideoConfig({...videoConfig, blurRect2:{...videoConfig.blurRect2!, w: parseInt(e.target.value)}})} className="w-full accent-primary h-1" /></div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Crop Settings */}
                    <div className="space-y-2 border-b border-white/5 pb-4">
                        <span className="text-slate-300 text-sm">Crop Video</span>
                        {videoConfig.crop && (
                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>X: <input type="range" min="0" max="100" value={videoConfig.crop.x} onChange={e=>setVideoConfig({...videoConfig, crop:{...videoConfig.crop!, x: parseInt(e.target.value)}})} className="w-full h-1 accent-red-500" /></div>
                                <div>Y: <input type="range" min="0" max="100" value={videoConfig.crop.y} onChange={e=>setVideoConfig({...videoConfig, crop:{...videoConfig.crop!, y: parseInt(e.target.value)}})} className="w-full h-1 accent-red-500" /></div>
                                <div>W: <input type="range" min="10" max="100" value={videoConfig.crop.w} onChange={e=>setVideoConfig({...videoConfig, crop:{...videoConfig.crop!, w: parseInt(e.target.value)}})} className="w-full h-1 accent-red-500" /></div>
                                <div>H: <input type="range" min="10" max="100" value={videoConfig.crop.h} onChange={e=>setVideoConfig({...videoConfig, crop:{...videoConfig.crop!, h: parseInt(e.target.value)}})} className="w-full h-1 accent-red-500" /></div>
                            </div>
                        )}
                    </div>

                    {/* Watermark Text Settings */}
                    <div className="space-y-3 border-b border-white/5 pb-4">
                        <span className="text-slate-300 text-sm font-medium">Watermark Text</span>
                        <input 
                            type="text" 
                            value={videoConfig.watermark?.text || ''} 
                            onChange={e=>setVideoConfig({...videoConfig, watermark:{...videoConfig.watermark!, text: e.target.value}})} 
                            placeholder="Enter watermark text (e.g. @YourChannel)"
                            className="w-full bg-bg-input border border-white/10 rounded-lg px-3 py-2 text-white text-sm"
                        />
                        {videoConfig.watermark && (
                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>X Position: <input type="range" min="0" max="100" value={videoConfig.watermark.x} onChange={e=>setVideoConfig({...videoConfig, watermark:{...videoConfig.watermark!, x: parseInt(e.target.value)}})} className="w-full h-1" /></div>
                                <div>Y Position: <input type="range" min="0" max="100" value={videoConfig.watermark.y} onChange={e=>setVideoConfig({...videoConfig, watermark:{...videoConfig.watermark!, y: parseInt(e.target.value)}})} className="w-full h-1" /></div>
                                <div>Opacity: <input type="range" min="0" max="1" step="0.1" value={videoConfig.watermark.opacity} onChange={e=>setVideoConfig({...videoConfig, watermark:{...videoConfig.watermark!, opacity: parseFloat(e.target.value)}})} className="w-full h-1" /></div>
                                <div>Size: <input type="range" min="10" max="100" value={videoConfig.watermark.size} onChange={e=>setVideoConfig({...videoConfig, watermark:{...videoConfig.watermark!, size: parseInt(e.target.value)}})} className="w-full h-1" /></div>
                            </div>
                        )}
                    </div>

                    {/* Logo Settings - Separate Section */}
                    <div className="space-y-3 border-b border-white/5 pb-4">
                        <span className="text-slate-300 text-sm font-medium">Logo Image</span>
                        <div className="flex items-center gap-3">
                            <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" id="logo-upload" />
                            <label htmlFor="logo-upload" className="px-4 py-2 bg-bg-input border border-white/10 rounded-lg text-sm text-slate-300 cursor-pointer hover:bg-white/5">
                                📷 Upload Logo
                            </label>
                            {videoConfig.logo?.image && (
                                <>
                                    <img src={videoConfig.logo.image} alt="Logo" className="w-10 h-10 rounded object-cover border border-white/20" />
                                    <button onClick={()=>setVideoConfig({...videoConfig, logo:{...videoConfig.logo!, image:''}})} className="text-red-400 text-xs">Remove</button>
                                </>
                            )}
                        </div>
                        {videoConfig.logo?.image && (
                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>X Position: <input type="range" min="0" max="100" value={videoConfig.logo.x} onChange={e=>setVideoConfig({...videoConfig, logo:{...videoConfig.logo!, x: parseInt(e.target.value)}})} className="w-full h-1" /></div>
                                <div>Y Position: <input type="range" min="0" max="100" value={videoConfig.logo.y} onChange={e=>setVideoConfig({...videoConfig, logo:{...videoConfig.logo!, y: parseInt(e.target.value)}})} className="w-full h-1" /></div>
                                <div>Size: <input type="range" min="5" max="50" value={videoConfig.logo.size} onChange={e=>setVideoConfig({...videoConfig, logo:{...videoConfig.logo!, size: parseInt(e.target.value)}})} className="w-full h-1" /></div>
                            </div>
                        )}
                    </div>

                    {/* Aspect Ratio Selector */}
                    <div className="space-y-2">
                        <label className="text-sm text-slate-400">📐 Video Aspect Ratio</label>
                        <div className="flex gap-2">
                            {['16:9', '9:16', '1:1', '4:3'].map(ratio => (
                                <button 
                                    key={ratio}
                                    onClick={() => setVideoConfig({...videoConfig, aspectRatio: ratio})}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${videoConfig.aspectRatio === ratio ? 'bg-primary text-white' : 'bg-bg-input text-slate-300 border border-white/10'}`}
                                >
                                    {ratio}
                                </button>
                            ))}
                        </div>
                        <p className="text-xs text-slate-500">
                            {videoConfig.aspectRatio === '16:9' && 'YouTube, Facebook (Landscape)'}
                            {videoConfig.aspectRatio === '9:16' && 'TikTok, Reels, Shorts (Portrait)'}
                            {videoConfig.aspectRatio === '1:1' && 'Instagram, Facebook (Square)'}
                            {videoConfig.aspectRatio === '4:3' && 'Traditional TV'}
                        </p>
                    </div>

                    <div className="space-y-2"><label className="text-sm text-slate-400">🎙️ Voice (Click to Preview)</label><select value={videoConfig.voice} onChange={e=>{setVideoConfig({...videoConfig, voice: e.target.value}); handleVoicePreview(e.target.value, !Object.keys(GEMINI_VOICES).includes(e.target.value));}} className="w-full bg-bg-input border border-white/10 rounded-xl px-4 py-2 text-white">{Object.keys(GEMINI_VOICES).concat(EDGE_VOICES_MOCK).map(k=><option key={k} value={k}>{k}</option>)}</select></div>
                </div>

                {isLimitReached('recap') ? (
                     <div className="p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-center text-red-200 font-bold">⚠️ ယနေ့အတွက် Recap အသုံးပြုမှု ပြည့်သွားပါပြီ (Daily Limit Reached)</div>
                ) : (
                    <button onClick={handleRecap} disabled={loading || recapProcessing} className="w-full py-4 bg-gradient-to-r from-red-500 to-orange-600 rounded-xl text-white font-bold hover:shadow-lg transition-all">
                        {loading || recapProcessing ? '🔄 Processing... (Script → TTS → Video Sync)' : '🎬 Generate Recap Video'}
                    </button>
                )}
                
                {recapResult && (
                    <div className="mt-8 space-y-4">
                        {/* Status indicator */}
                        {recapResult.status === 'processing' && (
                            <div className="p-3 bg-blue-500/20 border border-blue-500/50 rounded-lg text-blue-200 text-sm animate-pulse">
                                ⏳ Video ကို Process လုပ်နေပါသည်...
                            </div>
                        )}
                        
                        {/* Error message if video failed but script ok */}
                        {recapResult.message && !recapResult.videoUrl && (
                             <div className="p-2 bg-yellow-500/20 border border-yellow-500/50 rounded-lg text-yellow-200 text-sm">
                                 ⚠️ {recapResult.message}
                             </div>
                        )}
                        
                        {/* Download buttons */}
                        <div className="flex flex-wrap justify-end gap-2">
                            <button onClick={() => handleCopy(recapResult.script)} className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded text-xs text-white">📋 Copy Script</button>
                            <button onClick={() => handleDownload(recapResult.script, "recap_script.txt")} className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded text-xs text-white">📄 Download Script</button>
                            {recapResult.audio && (
                                <button onClick={() => handleDownload(recapResult.audio!, "recap_audio.wav", true)} className="px-3 py-1 bg-green-500/20 hover:bg-green-500/40 rounded text-xs text-green-200">🎵 Download Audio</button>
                            )}
                            {recapResult.videoUrl && (
                                <button onClick={() => handleDownload(recapResult.videoUrl!, "recap_video.mp4", true)} className="px-3 py-1 bg-primary/80 hover:bg-primary rounded text-xs text-white font-bold">🎬 Download Recap Video</button>
                            )}
                            <button onClick={() => setRecapResult(null)} className="px-3 py-1 bg-red-500/20 hover:bg-red-500/40 rounded text-xs text-red-200">❌ Clear</button>
                        </div>
                        
                        {/* Script preview */}
                        <div className="bg-bg-input p-4 rounded-xl border border-white/10 text-slate-300 whitespace-pre-wrap max-h-60 overflow-y-auto custom-scrollbar">{recapResult.script}</div>
                    </div>
                )}
                {renderHelpBox('recap')}
             </div>
        )}

        {/* Admin Tab */}
        {activeTab === 'admin' && user?.is_admin && (
             <div className="space-y-8">
                <div>
                    <h2 className="text-xl font-bold text-green-400 mb-4">Online Users ({adminData.online.length})</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{adminData.online.map((u:any) => <div key={u.id} className="bg-bg-input p-3 rounded-lg border border-green-500/30 text-center">{u.email.split('@')[0]}</div>)}</div>
                </div>
                <div>
                    <h2 className="text-xl font-bold text-yellow-400 mb-4">Pending Approval ({adminData.pending.length})</h2>
                    {adminData.pending.map((u:any) => (
                        <div key={u.id} className="flex justify-between items-center bg-bg-input p-4 rounded-xl border border-white/10 mb-2">
                            <span>{u.email}</span>
                            <button onClick={()=>handleApprove(u.id)} className="px-3 py-1 bg-green-600 rounded text-sm">Approve</button>
                        </div>
                    ))}
                </div>
                <div>
                    <h2 className="text-xl font-bold text-blue-400 mb-4">Approved Users ({adminData.approved.length})</h2>
                    <div className="bg-bg-input rounded-xl overflow-hidden">
                        <table className="w-full text-left">
                            <thead className="bg-white/5 text-slate-300"><tr><th className="p-4">Email</th><th className="p-4">Days Left</th></tr></thead>
                            <tbody className="divide-y divide-white/5">
                                {adminData.approved.map((u:any) => (
                                    <tr key={u.id} className="text-slate-300">
                                        <td className="p-4">{u.email}</td>
                                        <td className="p-4 text-accent font-mono">{getDaysLeft(u.membership_start)} / 30</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
             </div>
        )}

      </div>
    </div>
  );
};

export default App;