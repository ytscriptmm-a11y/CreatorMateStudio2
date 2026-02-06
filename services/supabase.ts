import { User } from '../types';

// Mock Supabase Client for Frontend Demo
export const supabase = {
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
  }
};

const MOCK_DELAY = 500;

// Mock User Data
const getLocalUsers = (): User[] => {
  const users = localStorage.getItem('cm_mock_users');
  return users ? JSON.parse(users) : [];
};

const saveLocalUsers = (users: User[]) => {
  localStorage.setItem('cm_mock_users', JSON.stringify(users));
};

export const loginUser = async (email: string, password: string): Promise<{ user: User | null; msg: string }> => {
  await new Promise(r => setTimeout(r, MOCK_DELAY));
  
  // Admin bypass
  if (email === 'admin@gmail.com' && password === 'admin123') {
    const admin: User = {
      id: 'admin-id',
      email,
      is_admin: true,
      last_active: new Date().toISOString(),
      membership_start: new Date().toISOString(),
      approved: true,
      usage_content: 0,
      usage_translate: 0,
      usage_tts: 0,
      usage_thumbnail: 0,
      last_usage_date: new Date().toISOString()
    };
    return { user: admin, msg: 'Success' };
  }

  const users = getLocalUsers();
  const user = users.find(u => u.email === email);
  
  if (user) {
    if (!user.approved) return { user: null, msg: 'Account waiting for approval' };
    user.last_active = new Date().toISOString();
    saveLocalUsers(users); // Update last active
    return { user, msg: 'Success' };
  }
  
  return { user: null, msg: 'Invalid credentials (try admin@gmail.com / admin123)' };
};

export const registerUser = async (email: string, password: string): Promise<{ success: boolean; msg: string }> => {
  await new Promise(r => setTimeout(r, MOCK_DELAY));
  const users = getLocalUsers();
  if (users.find(u => u.email === email)) {
    return { success: false, msg: 'Email already exists' };
  }
  
  const newUser: User = {
    id: crypto.randomUUID(),
    email,
    is_admin: false,
    approved: false,
    last_active: new Date().toISOString(),
    membership_start: new Date().toISOString(),
    usage_content: 0,
    usage_translate: 0,
    usage_tts: 0,
    usage_thumbnail: 0,
    last_usage_date: new Date().toISOString()
  };
  
  users.push(newUser);
  saveLocalUsers(users);
  
  return { success: true, msg: 'Registration successful' };
};

export const getUserUsage = async (userId: string) => {
  const users = getLocalUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return null;
  
  // Reset daily limits if new day
  const today = new Date().toISOString().split('T')[0];
  const lastDate = user.last_usage_date ? user.last_usage_date.split('T')[0] : '';
  
  if (today !== lastDate) {
    user.usage_content = 0;
    user.usage_translate = 0;
    user.usage_tts = 0;
    user.usage_thumbnail = 0;
    user.last_usage_date = new Date().toISOString();
    saveLocalUsers(users);
  }
  
  return {
    content: user.usage_content || 0,
    translate: user.usage_translate || 0,
    tts_gemini: user.usage_tts || 0,
    thumbnail: user.usage_thumbnail || 0
  };
};

export const incrementUsage = async (userId: string, feature: string) => {
  const users = getLocalUsers();
  const user = users.find(u => u.id === userId);
  if (user) {
    if (feature === 'content') user.usage_content = (user.usage_content || 0) + 1;
    if (feature === 'translate') user.usage_translate = (user.usage_translate || 0) + 1;
    if (feature === 'tts_gemini') user.usage_tts = (user.usage_tts || 0) + 1;
    if (feature === 'thumbnail') user.usage_thumbnail = (user.usage_thumbnail || 0) + 1;
    user.last_usage_date = new Date().toISOString();
    saveLocalUsers(users);
  }
};

export const getUnapprovedUsers = async () => {
  await new Promise(r => setTimeout(r, MOCK_DELAY));
  return getLocalUsers().filter(u => !u.approved && !u.is_admin);
};

export const getApprovedUsers = async () => {
  await new Promise(r => setTimeout(r, MOCK_DELAY));
  return getLocalUsers().filter(u => u.approved || u.is_admin);
};

export const approveUser = async (userId: string) => {
  const users = getLocalUsers();
  const user = users.find(u => u.id === userId);
  if (user) {
    user.approved = true;
    saveLocalUsers(users);
  }
};