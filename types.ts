export enum AppTab {
  CONTENT = 'content',
  TRANSLATE = 'translate',
  TTS = 'tts',
  THUMBNAIL = 'thumbnail',
  RECAP = 'recap',
  SCRIPT = 'script'
}

export interface User {
  id: string;
  email: string;
  is_admin: boolean;
  last_active?: string;
  membership_start?: string;
  approved?: boolean;
  usage_content?: number;
  usage_translate?: number;
  usage_tts?: number;
  usage_thumbnail?: number;
  last_usage_date?: string;
}

export interface UserSettings {
  useOwnApi: boolean;
  apiKey: string;
  backendUrl: string;
}

export enum ContentType {
  ARTICLE = 'ဆောင်းပါး (Article)',
  BLOG_POST = 'ဘလော့ဂ် (Blog Post)',
  SOCIAL_CAPTION = 'ဆိုရှယ်မီဒီယာ (Caption)',
  EMAIL = 'အီးမေးလ် (Email)',
  VIDEO_SCRIPT = 'ဗီဒီယိုစာသား (Video Script)'
}

export enum ToneType {
  PROFESSIONAL = 'ကျွမ်းကျင်ပညာရှင် (Professional)',
  CASUAL = 'ပုံမှန် (Casual)',
  FUNNY = 'ဟာသ (Funny)',
  URGENT = 'အရေးကြီး (Urgent)',
  INSPIRATIONAL = 'စိတ်ခွန်အား (Inspirational)'
}

export enum DurationType {
  SHORT = 'တိုတို (Short ~250 words)',
  MEDIUM = 'ပုံမှန် (Medium ~500 words)',
  LONG = 'ရှည်ရှည် (Long ~1000 words)'
}

export interface ContentFormData {
  title: string;
  type: string;
  duration: string;
  tone: string;
  instructions: string;
}

export interface RecapResponse {
  status: string;
  script: string;
  video_url?: string;
  message?: string;
  tts_error?: string;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WatermarkConfig {
  text: string;
  x: number;
  y: number;
  opacity: number;
  size: number;
  speed: number;
}

export interface LogoConfig {
  image: string;
  x: number;
  y: number;
  size: number;
  opacity: number;
}

export interface VideoConfig {
  blurSubtitles: boolean;
  blurRect: Rect;
  blurRect2?: Rect;
  crop?: Rect;
  watermark?: WatermarkConfig;
  logo?: LogoConfig;
  fairUse: boolean;
  aspectRatio: string;
  voice: string;
  speed: number;
}