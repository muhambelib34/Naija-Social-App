/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, GenerateContentResponse, Modality } from "@google/genai";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  Send, 
  Copy, 
  Check, 
  Sparkles, 
  Facebook, 
  Instagram, 
  Music2, 
  RefreshCw,
  Layout,
  MessageSquare,
  Hash,
  AlertCircle,
  Upload,
  Image as ImageIcon,
  Video as VideoIcon,
  X,
  BarChart3,
  ThumbsUp,
  Share2,
  Users,
  MessageCircle,
  ShieldCheck,
  Link as LinkIcon,
  Heart,
  Globe,
  TrendingUp,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  LayoutDashboard,
  Bookmark,
  Settings,
  Bell,
  User,
  Lock,
  Moon,
  Sun,
  Contrast,
  Sliders,
  Maximize2,
  Zap,
  Loader2,
  Palette,
  History as HistoryIcon,
  Lightbulb,
  Info,
  ArrowRight,
  HelpCircle,
  Library,
  Calendar,
  PieChart as PieChartIcon,
  AlertTriangle,
  Trash2,
  Mic,
  Volume2,
  Square,
  Play,
  Newspaper,
  Flame,
  Pause,
  Eraser,
  ImageOff,
  Scissors,
  Mail,
  Search,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  signInWithPopup,
  sendEmailVerification,
  updateProfile,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  serverTimestamp,
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  deleteDoc,
  updateDoc,
  getDocFromServer
} from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

// Initialize Gemini API
// genAI is now initialized inside functions to ensure up-to-date API keys

type Platform = 'Facebook' | 'Instagram' | 'TikTok' | 'WhatsApp' | 'All';
type Language = 'Hausa' | 'Engausa' | 'English' | 'Pidgin' | 'Yoruba' | 'Igbo';

interface NewsItem {
  title: string;
  summary: string;
  url: string;
  source: string;
  category: string;
  timestamp: string;
}

interface Headline {
  text: string;
  category: string;
}

interface GeneratedContent {
  title: string;
  body: string;
  hashtags: string;
  voiceNoteUrl?: string;
}

interface Analytics {
  likes: number;
  shares: number;
  comments: number;
  reach: number;
}

interface ReviewResult {
  culturalAppropriateness: {
    score: number;
    feedback: string;
  };
  grammarAndClarity: {
    score: number;
    feedback: string;
  };
  engagementPotential: {
    score: number;
    feedback: string;
  };
  suggestions: string[];
}

interface SavedPost extends GeneratedContent {
  id: string;
  savedAt: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
}

interface UserSettings {
  name: string;
  email: string;
  bio: string;
  defaultLanguage: Language;
  defaultPlatforms: Platform[];
  notificationPrefs: {
    email: boolean;
    push: boolean;
    sms: boolean;
  };
  appearance: 'light' | 'dark' | 'system';
  autoSave: boolean;
  defaultVoice: string;
}

interface HistoryItem extends GeneratedContent {
  id: string;
  generatedAt: string;
  topic: string;
}

interface MediaItem {
  id: string;
  url: string;
  type: 'image' | 'video';
  name: string;
  createdAt: string;
  size?: string;
  dimensions?: string;
}

interface ScheduledPost extends GeneratedContent {
  id: string;
  scheduledAt: string;
  platforms: Platform[];
  language: Language;
  status: 'scheduled' | 'published';
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  analytics?: Analytics;
  createdAt: string;
}

const TOPICS = [
  "Nigerian Entertainment & Lifestyle",
  "Food & Recipes (Hausa, Yoruba, Igbo)",
  "Technology Trends",
  "Life Hacks & Tips",
  "Business & Entrepreneurship",
  "Education & Self-Improvement",
  "Motivation & Quotes",
  "Current Trends in Nigeria"
];

const TEMPLATES = [
  {
    id: 'promo',
    name: 'Promotion',
    desc: 'Tallace-tallace',
    prompt: 'Promote a special discount on a product. Mention limited time offer and how to order.',
    icon: '🏷️'
  },
  {
    id: 'announcement',
    name: 'Announcement',
    desc: 'Sanarwa',
    prompt: 'Make a big announcement about a new opening, a change, or an upcoming event.',
    icon: '📢'
  },
  {
    id: 'event',
    name: 'Event Highlight',
    desc: 'Bikin/Taro',
    prompt: 'Share highlights, key moments, and the atmosphere of a recent event or gathering.',
    icon: '🎉'
  },
  {
    id: 'testimonial',
    name: 'Testimonial',
    desc: 'Shaida',
    prompt: 'Share a positive review or success story from a customer or client.',
    icon: '⭐'
  },
  {
    id: 'engagement',
    name: 'Engagement',
    desc: 'Tattaunawa',
    prompt: 'Ask a thought-provoking question to your audience to start a conversation.',
    icon: '💬'
  },
  {
    id: 'behind-scenes',
    name: 'Behind the Scenes',
    desc: 'Bayan Fage',
    prompt: 'Show the process behind your work, your team, or your daily routine to build trust and authenticity.',
    icon: '🎬'
  },
  {
    id: 'demo',
    name: 'Product Demo',
    desc: 'Nunin Samfuri',
    prompt: 'Demonstrate how a product works, its key features, and the specific benefits it provides to users.',
    icon: '📱'
  },
  {
    id: 'q-a',
    name: 'Q&A Session',
    desc: 'Tambaya da Amsa',
    prompt: 'Answer common questions from your audience or invite them to ask anything in the comments.',
    icon: '❓'
  }
];

const LANGUAGES: { id: Language; name: string; desc: string }[] = [
  { id: 'Hausa', name: 'Hausa', desc: 'Standard Hausa' },
  { id: 'Engausa', name: 'Engausa', desc: 'Modern Hausa-English Mix' },
  { id: 'Yoruba', name: 'Yoruba', desc: 'Standard Yoruba' },
  { id: 'Igbo', name: 'Igbo', desc: 'Standard Igbo' },
  { id: 'English', name: 'English', desc: 'Standard English' },
  { id: 'Pidgin', name: 'Pidgin', desc: 'Nigerian Pidgin' }
];

const AI_VOICES = [
  { id: 'Kore', name: 'Kore (Balanced)', desc: 'Versatile and clear' },
  { id: 'Fenrir', name: 'Fenrir (Deep)', desc: 'Smooth and authoritative' },
  { id: 'Puck', name: 'Puck (Bright)', desc: 'Youthful and energetic' },
  { id: 'Charon', name: 'Charon (Steady)', desc: 'Calm and professional' },
  { id: 'Zephyr', name: 'Zephyr (Airy)', desc: 'Light and ethereal' }
];

const TONES = [
  { id: 'professional', name: 'Professional', icon: '👔' },
  { id: 'humorous', name: 'Humorous (Barkwanci)', icon: '😂' },
  { id: 'informative', name: 'Informative (Bayani)', icon: '📚' },
  { id: 'inspirational', name: 'Inspirational (Karfafa Gwiwa)', icon: '✨' }
];

const IMAGE_STYLES = [
  { id: 'realistic', name: 'Realistic', icon: '📸' },
  { id: '3d', name: '3D Render', icon: '🎨' },
  { id: 'minimalist', name: 'Minimalist', icon: '⬜' },
  { id: 'vibrant', name: 'Vibrant', icon: '🌈' },
  { id: 'artistic', name: 'Artistic', icon: '🎭' },
  { id: 'cinematic', name: 'Cinematic', icon: '🎬' },
  { id: 'illustration', name: 'Illustration', icon: '✏️' },
  { id: 'pop-art', name: 'Pop Art', icon: '💥' }
];

const AI_IMAGE_EDITS = [
  { 
    id: 'remove', 
    label: 'Object Removal', 
    icon: <Eraser size={14} />, 
    color: 'text-orange-600', 
    bg: 'bg-orange-50',
    borderColor: 'border-orange-100',
    placeholder: 'What should we remove? (e.g., "microphone", "watermark", "the cat")' 
  },
  { 
    id: 'background', 
    label: 'BG Swap', 
    icon: <ImageOff size={14} />, 
    color: 'text-blue-600', 
    bg: 'bg-blue-50',
    borderColor: 'border-blue-100',
    placeholder: 'Describe the new background... (e.g., "a luxury beach in Lagos at sunset")' 
  },
  { 
    id: 'style', 
    label: 'Refine Style', 
    icon: <Palette size={14} />, 
    color: 'text-purple-600', 
    bg: 'bg-purple-50',
    borderColor: 'border-purple-100',
    placeholder: 'Enter a style or reference (e.g., "Modern Abstract", "Sketch Art")' 
  },
] as const;

const CTA_TYPES = [
  { id: 'comment', name: 'Comment', icon: <MessageCircle size={14} />, desc: 'Encourage discussion' },
  { id: 'share', name: 'Share', icon: <Share2 size={14} />, desc: 'Spread the word' },
  { id: 'tag', name: 'Tag a Friend', icon: <Users size={14} />, desc: 'Expand reach' },
  { id: 'link', name: 'Visit Link', icon: <LinkIcon size={14} />, desc: 'Drive traffic' },
  { id: 'like', name: 'Like/React', icon: <Heart size={14} />, desc: 'Boost engagement' }
];

const POST_LENGTHS = [
  { id: 'short', name: 'Short', desc: 'Concise & punchy', icon: '⚡' },
  { id: 'medium', name: 'Medium', desc: 'Balanced detail', icon: '📝' },
  { id: 'long', name: 'Long', desc: 'Comprehensive & deep', icon: '📚' },
];

const NewsTicker: React.FC<{ 
  headlines: Headline[], 
  isLoading: boolean,
  onSelect: (topic: string) => void 
}> = ({ headlines, isLoading, onSelect }) => {
  if (isLoading && headlines.length === 0) return (
    <div className="bg-emerald-600 h-8 flex items-center px-4 overflow-hidden">
      <div className="flex items-center gap-2 text-white/50 text-[10px] uppercase font-bold tracking-widest animate-pulse">
        <RefreshCw size={12} className="animate-spin" />
        Sourcing real-time events...
      </div>
    </div>
  );
  
  // Double the headlines for seamless loop
  const displayHeadlines = [...headlines, ...headlines];
  
  return (
    <div className="bg-emerald-600 overflow-hidden py-1.5 px-4 flex items-center gap-4 relative z-40 border-b border-white/10 shadow-sm">
      <div className="flex items-center gap-1.5 flex-shrink-0 text-white font-black text-[10px] uppercase tracking-tighter italic border-r border-white/20 pr-4">
        <Flame size={12} className="text-red-300 animate-pulse" />
        Breaking Now
      </div>
      <div className="flex-1 overflow-hidden">
        <div className="flex animate-marquee hover:[animation-play-state:paused] whitespace-nowrap gap-12 items-center">
          {displayHeadlines.length > 0 ? (
            displayHeadlines.map((item, i) => (
              <button
                key={i}
                onClick={() => onSelect(item.text)}
                className="text-[11px] text-white font-medium hover:text-white transition-colors flex items-center gap-3 group"
              >
                <span className="bg-black/20 text-white/90 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest">{item.category}</span>
                <span className="group-hover:underline decoration-white/30 decoration-2 underline-offset-4">{item.text}</span>
                <Sparkles size={10} className="text-emerald-300 opacity-50" />
              </button>
            ))
          ) : (
             <span className="text-[11px] text-white/70">Initializing global news pulse...</span>
          )}
        </div>
      </div>
    </div>
  );
};

const ThemeToggle: React.FC<{ theme: 'light' | 'dark', onToggle: () => void }> = ({ theme, onToggle }) => (
  <button 
    onClick={onToggle}
    className="relative flex items-center gap-2 p-1.5 bg-gray-100 dark:bg-zinc-800 rounded-xl transition-all border border-black/5 dark:border-white/5"
  >
    <div className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black tracking-widest transition-all flex items-center gap-1.5 ${theme === 'light' ? 'bg-white text-emerald-600 shadow-sm' : 'text-gray-400'}`}>
      <Sun size={12} /> LIGHT
    </div>
    <div className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black tracking-widest transition-all flex items-center gap-1.5 ${theme === 'dark' ? 'bg-zinc-700 text-emerald-400 shadow-sm' : 'text-gray-400'}`}>
      <Moon size={12} /> DARK
    </div>
  </button>
);

const DashboardContent: React.FC<{ posts: ScheduledPost[] }> = ({ posts }) => {
  const totalLikes = posts.reduce((acc, p) => acc + (p.analytics?.likes || 0), 0);
  const totalShares = posts.reduce((acc, p) => acc + (p.analytics?.shares || 0), 0);
  const totalComments = posts.reduce((acc, p) => acc + (p.analytics?.comments || 0), 0);
  const totalEngagement = totalLikes + totalShares + totalComments;
  const totalReach = posts.reduce((acc, p) => acc + (p.analytics?.reach || 0), 0);

  // Platform Distribution
  const platformCounts: Record<string, number> = {};
  posts.forEach(p => {
    p.platforms.forEach(plat => {
      platformCounts[plat] = (platformCounts[plat] || 0) + 1;
    });
  });
  const platformData = Object.entries(platformCounts).map(([name, value], idx) => ({ 
    name, 
    value,
    color: ['#059669', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'][idx % 5]
  }));

  // Engagement Trend (Last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d.toISOString().split('T')[0];
  }).reverse();

  const trendData = last7Days.map(date => {
    const dayPosts = posts.filter(p => p.createdAt.startsWith(date));
    return {
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      engagement: dayPosts.reduce((acc, p) => acc + (p.analytics?.likes || 0) + (p.analytics?.shares || 0) + (p.analytics?.comments || 0), 0),
      reach: dayPosts.reduce((acc, p) => acc + (p.analytics?.reach || 0), 0)
    };
  });

  return (
    <div className="space-y-8 pb-20">
      {/* HUD Bar */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] dark:text-zinc-500">System Live // Metrics Active</span>
        </div>
        <div className="text-[10px] font-mono text-gray-400 dark:text-zinc-600">
          Uptime: {(Math.random() * 100).toFixed(2)}% | Last Refreshed: {new Date().toLocaleTimeString()}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Engagement', val: totalEngagement, icon: <TrendingUp size={16} />, color: 'emerald' },
          { label: 'Total Reach', val: totalReach, icon: <Users size={16} />, color: 'blue' },
          { label: 'Active Library', val: posts.length, icon: <Library size={16} />, color: 'amber' },
          { label: 'Avg Pulse', val: posts.length > 0 ? (totalEngagement / posts.length).toFixed(1) : 0, icon: <Zap size={16} />, color: 'purple' }
        ].map((stat, i) => (
          <div key={i} className="premium-card p-6 flex flex-col justify-between group cursor-help">
            <div className="flex items-center justify-between mb-6">
              <div className={`w-10 h-10 bg-${stat.color}-50 dark:bg-${stat.color}-500/10 text-${stat.color}-600 dark:text-${stat.color}-400 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110`}>
                {stat.icon}
              </div>
              <div className="text-[10px] font-mono text-gray-300 dark:text-zinc-700">ID: 0{i+1}</div>
            </div>
            <div>
              <div className="text-3xl font-black mb-1 group-hover:text-emerald-600 transition-colors dark:text-white font-mono tracking-tighter">
                {typeof stat.val === 'number' ? stat.val.toLocaleString() : stat.val}
              </div>
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Engagement Trend Chart */}
        <div className="lg:col-span-2 premium-card p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold dark:text-white">Engagement Velocity</h3>
              <p className="text-xs text-gray-500 dark:text-zinc-400 uppercase tracking-widest font-bold">Activity levels across the network</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Engagement</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-400" />
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Reach</span>
              </div>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorEng" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#059669" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorReach" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 'bold' }} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 'bold' }} 
                />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '20px', 
                    border: 'none', 
                    boxShadow: '0 10px 30px -10px rgba(0,0,0,0.1)',
                    fontSize: '12px',
                    fontWeight: 'bold'
                  }} 
                />
                <Area type="monotone" dataKey="engagement" stroke="#059669" strokeWidth={3} fillOpacity={1} fill="url(#colorEng)" />
                <Area type="monotone" dataKey="reach" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorReach)" strokeDasharray="5 5" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Platform Breakdown */}
        <div className="premium-card p-8 flex flex-col items-center">
          <div className="text-center mb-8 w-full border-b border-black/5 dark:border-white/5 pb-4">
            <h3 className="text-xl font-bold dark:text-white">Channel Intel</h3>
            <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest mt-1">Platform share distribution</p>
          </div>
          <div className="h-64 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={platformData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {platformData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-black dark:text-white">{posts.length}</span>
              <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Total Nodes</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-6 w-full">
            {platformData.map((p, i) => (
              <div key={i} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-zinc-800 rounded-xl border border-black/[0.03] dark:border-white/5">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-600 dark:text-zinc-400">{p.name}</span>
                <span className="ml-auto text-[10px] font-mono text-gray-400">{p.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export default function App() {
  const [topic, setTopic] = useState('');
  const [platforms, setPlatforms] = useState<Platform[]>(['Facebook']);
  const [language, setLanguage] = useState<Language>('Engausa');
  const [imageStyle, setImageStyle] = useState('realistic');
  const [ctaType, setCtaType] = useState('comment');
  const [postLength, setPostLength] = useState('medium');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GeneratedContent[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [justGenerated, setJustGenerated] = useState(false);
  const [sharingPost, setSharingPost] = useState<GeneratedContent | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [firestoreStatus, setFirestoreStatus] = useState<'connecting' | 'online' | 'offline'>('connecting');

  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
        console.log("Firestore connection successful");
        setFirestoreStatus('online');
      } catch (error) {
        console.error("Firestore connection error:", error);
        if (error instanceof Error && error.message.includes('the client is offline')) {
          setFirestoreStatus('offline');
          setError("Firestore is offline. Please check your Firebase configuration and ensure you have accepted the terms.");
        } else {
          // If it's not an offline error, it might be a permission error or something else
          // but at least we reached the server
          setFirestoreStatus('online');
        }
      }
    };
    testConnection();
  }, []);

  // Persistence Helpers
  const safeSetItem = (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      if (e instanceof DOMException && (
        e.code === 22 || 
        e.code === 1014 || 
        e.name === 'QuotaExceededError' || 
        e.name === 'NS_ERROR_DOM_QUOTA_REACHED'
      )) {
        console.error('LocalStorage quota exceeded for key:', key);
        // Try to clear some space by pruning history and media library
        if (key === 'naija_social_library') {
          setMediaLibrary(prev => prev.slice(0, Math.max(0, prev.length - 5)));
        } else if (key === 'naija_social_history') {
          setHistory(prev => prev.slice(0, Math.max(0, prev.length - 10)));
        } else if (key === 'naija_social_saved') {
          setSavedPosts(prev => prev.slice(0, Math.max(0, prev.length - 5)));
        } else {
          // If it's another key, try to prune history as it's usually the largest
          setHistory(prev => prev.slice(0, Math.max(0, prev.length - 10)));
        }
        setError("Storage is almost full! We've automatically removed some older items to make room.");
      } else {
        console.error('LocalStorage error', e);
      }
    }
  };
  
  // Scheduling states
  const [showScheduler, setShowScheduler] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [activeTab, setActiveTab] = useState<'generate' | 'scheduled' | 'trending' | 'library' | 'dashboard' | 'saved' | 'settings' | 'history'>('generate');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [headlines, setHeadlines] = useState<Headline[]>([]);
  const [isFetchingNews, setIsFetchingNews] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSpeechSupported(true);
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      
      const langMap: Record<Language, string> = {
        'Hausa': 'ha-NG',
        'Engausa': 'ha-NG',
        'Yoruba': 'yo-NG',
        'Igbo': 'ig-NG',
        'English': 'en-NG',
        'Pidgin': 'en-NG'
      };
      
      recognitionRef.current.lang = langMap[language] || 'en-NG';

      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setTopic(prev => prev + (prev ? ' ' : '') + finalTranscript);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [language]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (err) {
        console.error('Failed to start speech recognition', err);
        setError("Could not start voice input. Please check your microphone permissions.");
      }
    }
  };
  const [isFetchingHeadlines, setIsFetchingHeadlines] = useState(false);
  const [imageBrightness, setImageBrightness] = useState(100);
  const [imageContrast, setImageContrast] = useState(100);
  const [isUpscaling, setIsUpscaling] = useState(false);
  const [isEditingImage, setIsEditingImage] = useState(false);
  const [editPrompt, setEditPrompt] = useState('');
  const [activeEditType, setActiveEditType] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    const checkApiKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      }
    };
    checkApiKey();
  }, []);

  const handleOpenKeyDialog = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'generate', label: 'Generate Content', icon: <Sparkles size={20} /> },
    { id: 'trending', label: 'Naija News', icon: <Globe size={20} />, badge: true },
    { id: 'library', label: 'Media Library', icon: <ImageIcon size={20} /> },
    { id: 'saved', label: 'Saved Posts', icon: <Bookmark size={20} /> },
    { id: 'history', label: 'Generation History', icon: <HistoryIcon size={20} /> },
    { id: 'scheduled', label: 'Scheduled Posts', icon: <CalendarIcon size={20} />, count: scheduledPosts.length },
    { id: 'settings', label: 'App Settings', icon: <Settings size={20} /> },
  ] as const;

  const currentTabLabel = navItems.find(item => item.id === activeTab)?.label || 'Dashboard';

  // Dashboard & Saved states
  const [savedPosts, setSavedPosts] = useState<SavedPost[]>(() => {
    const saved = localStorage.getItem('naija_social_saved');
    return saved ? JSON.parse(saved) : [];
  });
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    const saved = localStorage.getItem('naija_social_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [userSettings, setUserSettings] = useState<UserSettings>(() => {
    const saved = localStorage.getItem('naija_social_settings');
    return saved ? JSON.parse(saved) : {
      name: 'Naija Creator',
      email: '',
      bio: 'Digital storyteller and content strategist.',
      defaultLanguage: 'Engausa',
      defaultPlatforms: ['Facebook'],
      notificationPrefs: {
        email: true,
        push: true,
        sms: false
      },
      appearance: 'light',
      autoSave: true,
      defaultVoice: 'Kore'
    };
  });

  // Onboarding & Suggestions states
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [promptSuggestions, setPromptSuggestions] = useState<string[]>([]);
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
  const [showLibraryModal, setShowLibraryModal] = useState(false);

  const ONBOARDING_STEPS = [
    {
      title: "Welcome to Naija Social Pro! 🚀",
      desc: "Your AI-powered companion for creating viral West African content. Let's take a quick tour.",
      target: "header"
    },
    {
      title: "Content Generation",
      desc: "Choose your language, platform, and topic. Our AI understands the nuances of Naija culture, from Pidgin to Engausa.",
      target: "generate-tab"
    },
    {
      title: "Live News & Trends",
      desc: "Stay ahead of the curve! Fetch real-time news and trending headlines to create relevant content instantly.",
      target: "news-tab"
    },
    {
      title: "Media Library",
      desc: "Upload your own assets or use AI to generate stunning images and videos tailored to your posts.",
      target: "library-tab"
    },
    {
      title: "Smart Scheduling",
      desc: "Plan your content calendar. Schedule posts for peak engagement times in Nigeria.",
      target: "scheduled-tab"
    },
    {
      title: "Personalized Dashboard",
      desc: "Track your growth and manage your saved content assets in one place.",
      target: "dashboard-tab"
    }
  ];

  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem('naija_social_onboarding');
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
    }
  }, []);

  const completeOnboarding = () => {
    safeSetItem('naija_social_onboarding', 'true');
    setShowOnboarding(false);
  };

  // Confirmation Modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
    confirmText?: string;
    isDestructive?: boolean;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const askConfirmation = (
    title: string, 
    message: string, 
    onConfirm: () => void, 
    confirmText: string = 'Confirm',
    isDestructive: boolean = true,
    onCancel?: () => void
  ) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      },
      onCancel: () => {
        if (onCancel) onCancel();
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
      },
      confirmText,
      isDestructive
    });
  };

  // Media states
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video' | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const audioChunksRef = React.useRef<Blob[]>([]);
  const recordingIntervalRef = React.useRef<NodeJS.Timeout | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
  const [showReview, setShowReview] = useState(false);
  
  // Auth states
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('app-theme') as 'light' | 'dark' | null;
    return saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('app-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');
  const [loginMethod, setLoginMethod] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<React.ReactNode>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  // Auth Effects
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setAuthLoading(false);
    });

    // Test Firestore connection
    const testConnection = async () => {
      try {
        const { getDocFromServer } = await import('firebase/firestore');
        await getDocFromServer(doc(db, 'test', 'connection'));
        console.log("Firestore connection successful");
      } catch (error: any) {
        if (error.message?.includes('offline')) {
          console.error("Firestore is offline. Check your configuration.");
        }
      }
    };
    testConnection();

    return () => unsubscribe();
  }, []);

  // Firestore Sync for Scheduled Posts
  useEffect(() => {
    if (!user) {
      setScheduledPosts([]);
      return;
    }

    const q = query(
      collection(db, 'scheduled_posts'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const posts: ScheduledPost[] = [];
      snapshot.forEach((doc) => {
        posts.push({ id: doc.id, ...doc.data() } as ScheduledPost);
      });
      // Sort by scheduled date
      posts.sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
      setScheduledPosts(posts);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'scheduled_posts');
    });

    return () => unsubscribe();
  }, [user]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    try {
      if (authMode === 'login') {
        const identifier = loginMethod === 'email' ? email : `${phone.replace(/\D/g, '')}@phone.internal`;
        await signInWithEmailAndPassword(auth, identifier, password);
      } else {
        // Signup Validation
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match");
        }
        if (password.length < 6) {
          throw new Error("Password should be at least 6 characters");
        }
        if (!displayName.trim()) {
          throw new Error("Display name is required");
        }

        const identifier = loginMethod === 'email' ? email : `${phone.replace(/\D/g, '')}@phone.internal`;
        const userCredential = await createUserWithEmailAndPassword(auth, identifier, password);
        
        // Update Firebase Auth Profile
        await updateProfile(userCredential.user, {
          displayName: displayName
        });

        // Send Email Verification if using email
        if (loginMethod === 'email') {
          await sendEmailVerification(userCredential.user);
          setAuthSuccess("Account created! Please check your email for verification.");
        }

        // Create user profile in Firestore
        try {
          await setDoc(doc(db, 'users', userCredential.user.uid), {
            uid: userCredential.user.uid,
            email: loginMethod === 'email' ? email : null,
            phoneNumber: loginMethod === 'phone' ? phone : null,
            displayName: displayName,
            createdAt: new Date().toISOString(),
            lastLogin: serverTimestamp()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${userCredential.user.uid}`);
        }
      }
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        setAuthError(
          <span className="flex items-center gap-1">
            Email/Password is not enabled. 
            <a 
              href="https://console.firebase.google.com/project/gen-lang-client-0278841724/authentication/providers" 
              target="_blank" 
              referrerPolicy="no-referrer"
              className="underline font-black decoration-2 underline-offset-2"
            >
              Enable it here
            </a>
          </span>
        );
      } else {
        setAuthError(err.message);
      }
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      // Check if user exists in Firestore
      let userDoc;
      try {
        userDoc = await getDoc(doc(db, 'users', user.uid));
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      }

      if (userDoc && !userDoc.exists()) {
        try {
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            createdAt: new Date().toISOString(),
            lastLogin: serverTimestamp()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
        }
      }
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        setAuthError("Google sign-in is not enabled. Please enable it in your Firebase Console.");
      } else {
        setAuthError(err.message);
      }
    }
  };

  const handleLogout = () => signOut(auth);

  const [mediaLibrary, setMediaLibrary] = useState<MediaItem[]>(() => {
    const saved = localStorage.getItem('naija_social_library');
    return saved ? JSON.parse(saved) : [];
  });
  const [showMediaSelector, setShowMediaSelector] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [cropRatio, setCropRatio] = useState<'1:1' | '16:9' | '9:16'>('1:1');

  // Persistence Effects
  useEffect(() => {
    safeSetItem('naija_social_settings', JSON.stringify(userSettings));
  }, [userSettings]);

  useEffect(() => {
    const root = window.document.documentElement;
    const isDark = userSettings.appearance === 'dark' || 
      (userSettings.appearance === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [userSettings.appearance]);

  useEffect(() => {
    if (user && !userSettings.email) {
      updateSettings({ email: user.email || '' });
    }
  }, [user]);

  useEffect(() => {
    safeSetItem('naija_social_library', JSON.stringify(mediaLibrary));
  }, [mediaLibrary]);

  useEffect(() => {
    safeSetItem('naija_social_saved', JSON.stringify(savedPosts));
  }, [savedPosts]);

  useEffect(() => {
    safeSetItem('naija_social_history', JSON.stringify(history));
  }, [history]);

  const addToLibrary = (url: string, type: 'image' | 'video', name: string) => {
    const newItem: MediaItem = {
      id: Math.random().toString(36).substring(7),
      url,
      type,
      name,
      createdAt: new Date().toISOString(),
    };
    setMediaLibrary(prev => [newItem, ...prev].slice(0, 20)); // Keep only last 20 items to save space
  };

  const selectFromLibrary = (item: MediaItem) => {
    setMediaPreview(item.url);
    setMediaType(item.type);
    setMediaFile(null);
    setGeneratedImages([]);
    setActiveTab('generate');
  };

  const deleteFromLibrary = (id: string) => {
    askConfirmation(
      'Remove from Library?',
      'This will permanently remove this item from your media library.',
      () => setMediaLibrary(prev => prev.filter(item => item.id !== id)),
      'Remove'
    );
  };

  const savePost = (post: GeneratedContent) => {
    const newSavedPost: SavedPost = {
      ...post,
      id: Math.random().toString(36).substring(7),
      savedAt: new Date().toISOString(),
      mediaUrl: mediaPreview || undefined,
      mediaType: mediaType || undefined
    };
    setSavedPosts(prev => [newSavedPost, ...prev].slice(0, 30)); // Keep only last 30 saved posts to save space
  };

  const deleteSavedPost = (id: string) => {
    askConfirmation(
      'Delete Saved Post?',
      'Are you sure you want to delete this saved post? This action cannot be undone.',
      () => setSavedPosts(prev => prev.filter(p => p.id !== id)),
      'Delete'
    );
  };

  const upscaleImage = async () => {
    if (!mediaPreview || mediaType !== 'image') return;
    
    // Check for API key selection for gemini-3.1-flash-image-preview
    if (!hasApiKey) {
      const confirmed = await new Promise<boolean>(resolve => {
        askConfirmation(
          'API Key Required',
          'Upscaling to 4K requires a paid Gemini API key. Would you like to select one now?',
          () => resolve(true),
          'Select Key',
          false,
          () => resolve(false)
        );
      });
      
      if (confirmed) {
        await handleOpenKeyDialog();
      } else {
        return;
      }
    }

    setIsUpscaling(true);
    setError(null);
    
    try {
      const googleAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Convert current preview to base64 if it's not already
      let base64Data = mediaPreview;
      if (base64Data.startsWith('data:')) {
        base64Data = base64Data.split(',')[1];
      }

      const response = await googleAI.models.generateContent({
        model: 'gemini-3.1-flash-image-preview',
        contents: {
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: 'image/png'
              }
            },
            {
              text: 'Upscale this image to high resolution (4K), maintaining all details and improving clarity. Ensure it remains culturally resonant for a Nigerian audience.'
            }
          ]
        },
        config: {
          imageConfig: {
            aspectRatio: imageAspectRatio,
            imageSize: '4K'
          }
        }
      });

      let upscaledUrl = null;
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            upscaledUrl = `data:image/png;base64,${part.inlineData.data}`;
            break;
          }
        }
      }

      if (upscaledUrl) {
        setMediaPreview(upscaledUrl);
        setGeneratedImages(prev => prev.map(img => img === mediaPreview ? upscaledUrl! : img));
        addToLibrary(upscaledUrl, 'image', `Upscaled Image ${new Date().toLocaleTimeString()}`);
      } else {
        throw new Error("Failed to upscale image. No image data received.");
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to upscale image. This may require a paid Gemini API key or the image might be too large.");
    } finally {
      setIsUpscaling(false);
    }
  };

  const handleAIEdit = async () => {
    if (!mediaPreview) return;
    setIsEditingImage(true);
    setError(null);
    try {
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
      const googleAI = new GoogleGenAI({ apiKey });
      
      let prompt = "";
      if (activeEditType === 'remove') {
        prompt = `Remove the following object from this image: ${editPrompt}. Heal the area to match the surrounding texture and lighting perfectly. Maintain high quality.`;
      } else if (activeEditType === 'background') {
        prompt = `Keep the foreground subjects exactly as they are, but replace the entire background with: ${editPrompt}. Ensure realistic shadow and light blending.`;
      } else if (activeEditType === 'style') {
        prompt = `Re-render this image in the following style: ${editPrompt}. Maintain the original composition, poses, and core identity of the subjects.`;
      } else {
        prompt = editPrompt;
      }

      let base64Data = "";
      let currentMimeType = "image/png";

      if (mediaPreview.startsWith('data:')) {
        base64Data = mediaPreview.split(',')[1];
        currentMimeType = mediaPreview.split(',')[0].split(':')[1].split(';')[0];
      } else {
        // Fetch external image (e.g. from Piccum or external URLs)
        const fetchResponse = await fetch(mediaPreview);
        const blob = await fetchResponse.blob();
        currentMimeType = blob.type;
        base64Data = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
          reader.readAsDataURL(blob);
        });
      }

      const response = await googleAI.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: currentMimeType,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      });

      let editedImageFound = false;
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            const newImage = `data:image/png;base64,${part.inlineData.data}`;
            setMediaPreview(newImage);
            addToLibrary(newImage, 'image', `AI Edited (${activeEditType || 'custom'}) ${new Date().toLocaleTimeString()}`);
            editedImageFound = true;
            break;
          }
        }
      }

      if (!editedImageFound) {
        throw new Error("No edited image returned. The AI might have provided a text response instead.");
      }

      setActiveEditType(null);
      setEditPrompt('');
    } catch (err: any) {
      console.error("AI Edit error:", err);
      setError("AI Editing failed. This can happen due to safety filters, low resolution, or complex scenes.");
    } finally {
      setIsEditingImage(false);
    }
  };

  const resetImageEdits = () => {
    setImageBrightness(100);
    setImageContrast(100);
  };

  const resetAllData = () => {
    askConfirmation(
      'Reset All Data?',
      'This will permanently delete all your saved posts, history, media library, and settings. This action is irreversible.',
      () => {
        localStorage.clear();
        window.location.reload();
      },
      'Reset Everything'
    );
  };

  const updateSettings = (newSettings: Partial<UserSettings>) => {
    setUserSettings(prev => ({ ...prev, ...newSettings }));
  };
  
  // Image generation states
  const [imageAspectRatio, setImageAspectRatio] = useState<'1:1' | '16:9' | '9:16'>('1:1');
  const [visualContext, setVisualContext] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [imageCount, setImageCount] = useState(2);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);

  // Calendar states
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  // Load scheduled posts from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('hausa_scheduled_posts');
    if (saved) {
      try {
        setScheduledPosts(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load scheduled posts", e);
      }
    }
  }, []);

  // Save scheduled posts to localStorage
  useEffect(() => {
    safeSetItem('hausa_scheduled_posts', JSON.stringify(scheduledPosts));
  }, [scheduledPosts]);

  const fetchPromptSuggestions = async () => {
    if (!topic) return;
    setIsFetchingSuggestions(true);
    try {
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
      const googleAI = new GoogleGenAI({ apiKey });
      const response = await googleAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [{ text: `Based on the topic "${topic}" and the language "${language}", suggest 4 creative and engaging content angles or "prompts" that a social media creator could use to generate a post. Keep them short and specific to the Nigerian context. Return as a JSON array of strings.` }] }],
        config: {
          responseMimeType: "application/json"
        }
      });
      const suggestions = JSON.parse(response.text || "[]");
      setPromptSuggestions(suggestions);
    } catch (err) {
      console.error("Error fetching suggestions:", err);
    } finally {
      setIsFetchingSuggestions(false);
    }
  };

  const generateContent = async (selectedTopic?: string) => {
    const activeTopic = selectedTopic || topic;
    setLoading(true);
    setError(null);
    setResults([]);
    setActiveIndex(0);
    setJustGenerated(false);
    setShowScheduler(false);
    setShowReview(false);
    setReviewResult(null);

    try {
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
      const googleAI = new GoogleGenAI({ apiKey });
      const model = "gemini-3-flash-preview";
      const platformList = platforms.includes('All') ? 'all major social media platforms' : platforms.join(', ');
      const selectedCTA = CTA_TYPES.find(c => c.id === ctaType);
      const selectedLength = POST_LENGTHS.find(l => l.id === postLength);
      
      const prompt = `
        You are an expert Social Media Content Manager specializing in the West African market, particularly Nigeria.
        Generate 3 distinct variations of a social media post optimized for ${platformList}.
        
        Target Language: ${language}
        Topic: ${activeTopic || 'Generate a creative trending topic in Nigeria'}
        Primary Call to Action: ${selectedCTA?.name} (${selectedCTA?.desc})
        Desired Length: ${selectedLength?.name} (${selectedLength?.desc})
        
        Variations should have these specific tones:
        1. Professional & Formal
        2. Humorous & Relatable
        3. Informative & Educational
        
        Guidelines for each variation:
        1. Language & Tone: Write in ${language}. 
           - If Hausa: Use standard Hausa.
           - If Engausa: Use a natural mix of Hausa and English as common in modern digital spaces.
           - If Yoruba: Use standard Yoruba.
           - If Igbo: Use standard Igbo.
           - If Pidgin: Use authentic Nigerian Pidgin.
           - If English: Use standard English.
        2. Engagement: Include a strong Call to Action (CTA) in ${language} that focuses on "${selectedCTA?.name}". 
           Tailor the CTA phrasing to be compelling for ${platformList}. 
        3. Length: The post body should be ${selectedLength?.id === 'short' ? 'concise (around 50 words)' : selectedLength?.id === 'long' ? 'comprehensive and detailed (300+ words)' : 'balanced (around 150 words)'}.
        4. Structure: Provide the output as a JSON array of objects, each with the following keys: "title", "body", "hashtags".
        5. Safety: Avoid offensive content, political extremism, or hate speech. Respect cultural and religious values.
        6. Hashtags: Include 5-8 relevant trending hashtags.

        Return ONLY the JSON array.
      `;

      const response = await googleAI.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
        }
      });

      const text = response.text;
      if (text) {
        const parsed = JSON.parse(text) as GeneratedContent[];
        const resultsArray = Array.isArray(parsed) ? parsed : [parsed];
        setResults(resultsArray);

        // Add to history
        const newHistoryItems: HistoryItem[] = resultsArray.map(item => ({
          ...item,
          id: Math.random().toString(36).substring(7),
          generatedAt: new Date().toISOString(),
          topic: activeTopic
        }));
        setHistory(prev => [...newHistoryItems, ...prev].slice(0, 30)); // Keep last 30 (reduced from 50 to save space)
        setJustGenerated(true);
        setTimeout(() => setJustGenerated(false), 5000); // Hide after 5 seconds
      }
    } catch (err: any) {
      console.error(err);
      const errorMessage = err.message || String(err);
      if (errorMessage.includes("PERMISSION_DENIED") || errorMessage.includes("403")) {
        setError("Permission denied. This feature may require a paid Gemini API key.");
      } else {
        setError("An error occurred while generating content. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSchedule = async () => {
    if (results.length === 0 || !scheduleDate || !scheduleTime || !user) return;
    const result = results[activeIndex];

    // Generate mock analytics
    const mockAnalytics: Analytics = {
      likes: Math.floor(Math.random() * 500) + 50,
      shares: Math.floor(Math.random() * 100) + 10,
      comments: Math.floor(Math.random() * 50) + 5,
      reach: Math.floor(Math.random() * 5000) + 1000,
    };

    const scheduledAt = `${scheduleDate}T${scheduleTime}`;

    try {
      await addDoc(collection(db, 'scheduled_posts'), {
        userId: user.uid,
        title: result.title,
        body: result.body,
        hashtags: result.hashtags,
        scheduledAt: scheduledAt,
        platforms: [...platforms],
        language,
        status: 'scheduled',
        mediaUrl: mediaPreview || null,
        mediaType: mediaType || null,
        voiceNoteUrl: result.voiceNoteUrl || null,
        analytics: mockAnalytics,
        createdAt: new Date().toISOString()
      });

      setShowScheduler(false);
      setScheduleDate('');
      setScheduleTime('');
      setResults([]);
      setTopic('');
      setMediaFile(null);
      setMediaPreview(null);
      setMediaType(null);
      setActiveTab('scheduled');
      
      // Show success message
      setConfirmModal({
        isOpen: true,
        title: "Post Scheduled!",
        message: `Your post has been scheduled for ${new Date(scheduledAt).toLocaleString()}. You can manage it in the Scheduled tab.`,
        onConfirm: () => {},
        confirmText: "Great!",
        isDestructive: false
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'scheduled_posts');
      setAuthError("Failed to schedule post. Please try again.");
    }
  };

  const deleteScheduledPost = async (postId: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Scheduled Post?",
      message: "Are you sure you want to delete this scheduled post? This action cannot be undone.",
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'scheduled_posts', postId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `scheduled_posts/${postId}`);
        }
      },
      confirmText: "Delete",
      isDestructive: true
    });
  };

  const togglePublishStatus = async (postId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === 'published' ? 'scheduled' : 'published';
      await updateDoc(doc(db, 'scheduled_posts', postId), {
        status: newStatus
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `scheduled_posts/${postId}`);
    }
  };

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');

    if (!isImage && !isVideo) {
      setError("Please upload an image or video file.");
      return;
    }

    setMediaFile(file);
    setMediaType(isImage ? 'image' : 'video');

    const reader = new FileReader();
    reader.onloadend = () => {
      const url = reader.result as string;
      setMediaPreview(url);
      addToLibrary(url, isImage ? 'image' : 'video', file.name);
    };
    reader.readAsDataURL(file);
  };

  const removeMedia = () => {
    setMediaFile(null);
    setMediaPreview(null);
    setMediaType(null);
    setGeneratedImages([]);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const audioUrl = URL.createObjectURL(audioBlob);
        
        setResults(prev => {
          const newResults = [...prev];
          if (newResults[activeIndex]) {
            newResults[activeIndex] = { ...newResults[activeIndex], voiceNoteUrl: audioUrl };
          }
          return newResults;
        });
        
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      setError("Could not access microphone. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
  };

  const generateVoiceNote = async () => {
    const currentPost = results[activeIndex];
    if (!currentPost) return;

    setIsGeneratingVoice(true);
    setError(null);

    try {
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
      const googleAI = new GoogleGenAI({ apiKey });

      // Improved prompt for better TTS results with regional nuance
      const prompt = `Convert the following social media post into a natural, engaging voiceover in ${language}. 
      Tonal context: ${['Professional', 'Humorous', 'Informative'][activeIndex]}.
      
      Post Title: ${currentPost.title}
      Post Body: ${currentPost.body}`;

      const response = await googleAI.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: userSettings.defaultVoice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const audioUrl = `data:audio/wav;base64,${base64Audio}`;
        setResults(prev => {
          const newResults = [...prev];
          if (newResults[activeIndex]) {
            newResults[activeIndex] = { ...newResults[activeIndex], voiceNoteUrl: audioUrl };
          }
          return newResults;
        });
      } else {
        throw new Error("No audio data received from Gemini");
      }
    } catch (err: any) {
      console.error("Voice generation error:", err);
      setError("Failed to generate voice note. Please try again.");
    } finally {
      setIsGeneratingVoice(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const generateAIImage = async (customPrompt?: string) => {
    const currentPost = results[activeIndex];
    let activeTopic = customPrompt || (currentPost ? `${currentPost.title}. ${currentPost.body.substring(0, 150)}` : topic);
    
    if (!activeTopic) {
      setError("Please enter a topic or generate content first to create an AI image.");
      return;
    }

    setIsGeneratingImage(true);
    setError(null);
    setGeneratedImages([]);

    try {
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
      const googleAI = new GoogleGenAI({ apiKey });

      // Step 1: If we have a post, generate a better visual description first
      if (currentPost && !customPrompt) {
        try {
          const visualDescResponse = await googleAI.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: [{ 
              role: 'user', 
              parts: [{ 
                text: `Create a detailed visual description for an AI image generator based on this social media post. 
                Focus on:
                - A single, clear, and powerful central subject.
                - Culturally relevant Nigerian/West African details (clothing, environment, lighting).
                - An atmosphere that matches the tone of the post.
                - NO TEXT or letters in the image.
                ${visualContext ? `- ADDITIONAL CONTEXT: ${visualContext}` : ''}
                
                POST TITLE: ${currentPost.title}
                POST BODY: ${currentPost.body}
                
                Return only the visual description, no other text.` 
              }] 
            }],
          });
          if (visualDescResponse.text) {
            activeTopic = visualDescResponse.text;
          }
        } catch (descErr) {
          console.error("Error generating visual description:", descErr);
          // Fallback to original activeTopic
        }
      } else if (visualContext && !customPrompt) {
        activeTopic = `${activeTopic}. ${visualContext}`;
      }

      const selectedStyle = IMAGE_STYLES.find(s => s.id === imageStyle)?.name || 'Realistic';
      const prompt = `Create a high-quality, professional social media image.
      
      VISUAL SCENE: "${activeTopic}"
      
      VISUAL STYLE: ${selectedStyle}. 
      
      CONTEXT: The image is for a West African (specifically Nigerian) audience. 
      It should be modern, clean, and culturally resonant. 
      Ensure the composition is optimized for high social media engagement. 
      IMPORTANT: Do not include any text, letters, or words in the image. Focus on visual storytelling.
      ${negativePrompt ? `NEGATIVE PROMPT (AVOID): ${negativePrompt}` : ''}`;
      
      const imagePromises = Array.from({ length: imageCount }).map(() => 
        googleAI.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: [{ parts: [{ text: prompt }] }],
          config: {
            imageConfig: {
              aspectRatio: imageAspectRatio
            }
          }
        })
      );

      const responses = await Promise.all(imagePromises);
      const newImages: string[] = [];

      responses.forEach(response => {
        if (response.candidates?.[0]?.content?.parts) {
          for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
              const base64EncodeString = part.inlineData.data;
              newImages.push(`data:image/png;base64,${base64EncodeString}`);
              break;
            }
          }
        }
      });

      if (newImages.length > 0) {
        setGeneratedImages(newImages);
        setMediaPreview(newImages[0]);
        setMediaType('image');
        setMediaFile(null);
        newImages.forEach((img, idx) => {
          addToLibrary(img, 'image', `AI Image ${new Date().toLocaleTimeString()} (${idx + 1})`);
        });
      } else {
        throw new Error("No image data received from AI.");
      }
    } catch (err: any) {
      console.error(err);
      const errorMessage = err.message || String(err);
      if (errorMessage.includes("PERMISSION_DENIED") || errorMessage.includes("403")) {
        setError("Permission denied. Image generation may require a paid Gemini API key. Please check your API configuration.");
      } else {
        setError("An error occurred while generating the AI image. Please try again.");
      }
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleReview = async () => {
    if (results.length === 0) return;
    const current = results[activeIndex];
    setIsReviewing(true);
    setReviewResult(null);
    setShowReview(true);

    try {
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
      const googleAI = new GoogleGenAI({ apiKey });
      const response = await googleAI.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [{ role: 'user', parts: [{ text: `Review the following social media post for a West African audience (specifically Nigerian context). 
        Language: ${language}.
        Platforms: ${platforms.join(', ')}.
        
        Post Title: ${current.title}
        Post Body: ${current.body}
        
        Provide a detailed review in JSON format with the following structure:
        {
          "culturalAppropriateness": { "score": number (1-10), "feedback": "string" },
          "grammarAndClarity": { "score": number (1-10), "feedback": "string" },
          "engagementPotential": { "score": number (1-10), "feedback": "string" },
          "suggestions": ["suggestion 1", "suggestion 2"]
        }` }] }],
        config: {
          responseMimeType: "application/json"
        }
      });

      const result = JSON.parse(response.text || "{}");
      setReviewResult(result);
    } catch (err: any) {
      console.error("Review error:", err);
      const errorMessage = err.message || String(err);
      if (errorMessage.includes("PERMISSION_DENIED") || errorMessage.includes("403")) {
        setError("Permission denied. Content review may require a paid Gemini API key. Please check your API configuration.");
      } else {
        setError("Failed to review content. Please try again.");
      }
    } finally {
      setIsReviewing(false);
    }
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days = [];
    
    // Add padding for previous month
    const firstDayOfWeek = firstDay.getDay();
    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push(null);
    }
    
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(year, month, i));
    }
    
    return days;
  };

  const isSameDay = (d1: Date, d2: Date) => {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  };

  const refreshAnalytics = async (postId: string) => {
    try {
      const post = scheduledPosts.find(p => p.id === postId);
      if (!post) return;

      const newAnalytics = {
        likes: (post.analytics?.likes || 0) + Math.floor(Math.random() * 20),
        shares: (post.analytics?.shares || 0) + Math.floor(Math.random() * 5),
        comments: (post.analytics?.comments || 0) + Math.floor(Math.random() * 3),
        reach: (post.analytics?.reach || 0) + Math.floor(Math.random() * 100),
      };

      await updateDoc(doc(db, 'scheduled_posts', postId), {
        analytics: newAnalytics
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `scheduled_posts/${postId}`);
    }
  };

  const copyToClipboard = (content: GeneratedContent) => {
    const fullText = `[Title: ${content.title}]\n\n[Body: ${content.body}]\n\n[Hashtags: ${content.hashtags}]`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async (post: GeneratedContent) => {
    const shareData = {
      title: post.title,
      text: `${post.title}\n\n${post.body}\n\n${post.hashtags}`,
      url: window.location.href
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error("Share error:", err);
        } else {
          return; // User cancelled
        }
      }
    }
    
    // Fallback to modal
    setSharingPost(post);
    setShowShareModal(true);
  };

  const currentResult = results[activeIndex];

  const fetchTrendingNews = async () => {
    setIsFetchingNews(true);
    setError(null);
    try {
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
      const googleAI = new GoogleGenAI({ apiKey });
      const model = "gemini-3-flash-preview";
      const prompt = `
        Find the top 6 trending breaking news stories happening right now. 
        Focus on: 
        1. Major global news
        2. Important Nigerian national news
        3. Significant news from across Nigeria (including Northern, Western, and Eastern regions)
        
        For each story, provide:
        1. A catchy title
        2. A brief 1-2 sentence summary
        3. A source name
        4. A real URL if possible, otherwise a placeholder
        5. A category (e.g., GLOBAL, NIGERIA, SPORTS, etc.)
        6. A timestamp string (relative, like '2h ago')
        
        Return the data as a JSON array of objects with keys: "title", "summary", "source", "url", "category", "timestamp".
      `;

      const response = await googleAI.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
        }
      });

      const text = response.text;
      if (text) {
        const parsed = JSON.parse(text) as NewsItem[];
        setNewsItems(parsed);
      }
    } catch (err) {
      console.error("News fetch error:", err);
      setError("Failed to fetch trending news. Please try again.");
    } finally {
      setIsFetchingNews(false);
    }
  };

  const fetchHeadlines = async () => {
    setIsFetchingHeadlines(true);
    try {
      const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY || "";
      const googleAI = new GoogleGenAI({ apiKey });
      const model = "gemini-3-flash-preview";
      const prompt = `
        Search for the top 8 most significant breaking news events happening RIGTH NOW (within the last 2 hours).
        Focus area: Nigeria (Politics, Economy, Sports, Entertainment) and major Global events.
        Include details about Naija's current major happenings.
        Provide punchy, short headlines.
        Return as a JSON array of objects with keys: "text", "category".
        Categories must be one of: POLITICS, TECH, ECONOMY, SPORTS, NAIJA STYLE, WORLD.
      `;

      const response = await googleAI.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
        }
      });

      const text = response.text;
      if (text) {
        const parsed = JSON.parse(text) as Headline[];
        setHeadlines(parsed);
      }
    } catch (err) {
      console.error("Headlines fetch error:", err);
    } finally {
      setIsFetchingHeadlines(false);
    }
  };

  useEffect(() => {
    fetchHeadlines();
    // Refresh headlines every 10 minutes
    const interval = setInterval(fetchHeadlines, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (activeTab === 'trending' && newsItems.length === 0) {
      fetchTrendingNews();
    }
  }, [activeTab]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-app-bg">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 font-medium animate-pulse">Initializing Naija Social Pro...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-app-bg dark:bg-[#080808] flex items-center justify-center p-4 selection:bg-emerald-500 selection:text-white">
        {/* Decorative background elements */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/10 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/10 rounded-full blur-[120px] animate-pulse [animation-delay:2s]" />
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-xl w-full bg-white dark:bg-zinc-900 rounded-[40px] shadow-2xl shadow-emerald-500/5 p-8 md:p-12 border border-black/5 dark:border-white/5 relative z-10"
        >
          <div className="flex flex-col items-center mb-12">
            <motion.div 
              whileHover={{ rotate: 15 }}
              className="w-20 h-20 bg-emerald-600 rounded-3xl flex items-center justify-center text-white shadow-2xl shadow-emerald-600/30 mb-8"
            >
              <Sparkles size={40} />
            </motion.div>
            <h1 className="text-4xl font-black tracking-tight text-center mb-2 dark:text-white">Naija Social <span className="text-emerald-600 italic">Pro</span></h1>
            <p className="text-gray-500 dark:text-zinc-400 text-center font-medium max-w-xs">
              The ultimate AI command center for West African content creators.
            </p>
          </div>

          <div className="flex p-1.5 bg-gray-100 dark:bg-zinc-800 rounded-2xl mb-10">
            <button 
              onClick={() => setAuthMode('login')}
              className={`flex-1 py-3 text-sm font-black rounded-xl transition-all ${authMode === 'login' ? 'bg-white dark:bg-zinc-700 text-emerald-700 dark:text-emerald-400 shadow-md scale-[1.02]' : 'text-gray-500 hover:text-gray-700 dark:hover:text-zinc-300'}`}
            >
              LOG IN
            </button>
            <button 
              onClick={() => setAuthMode('signup')}
              className={`flex-1 py-3 text-sm font-black rounded-xl transition-all ${authMode === 'signup' ? 'bg-white dark:bg-zinc-700 text-emerald-700 dark:text-emerald-400 shadow-md scale-[1.02]' : 'text-gray-500 hover:text-gray-700 dark:hover:text-zinc-300'}`}
            >
              SIGN UP
            </button>
          </div>

          <div className="flex gap-2 mb-10">
            <button 
              onClick={() => setLoginMethod('email')}
              className={`flex-1 py-3 rounded-2xl text-[10px] font-black tracking-widest border transition-all flex items-center justify-center gap-2 ${loginMethod === 'email' ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 shadow-sm' : 'bg-white dark:bg-zinc-800 border-gray-100 dark:border-white/5 text-gray-400'}`}
            >
              <Mail size={14} />
              EMAIL
            </button>
            <button 
              onClick={() => setLoginMethod('phone')}
              className={`flex-1 py-3 rounded-2xl text-[10px] font-black tracking-widest border transition-all flex items-center justify-center gap-2 ${loginMethod === 'phone' ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 shadow-sm' : 'bg-white dark:bg-zinc-800 border-gray-100 dark:border-white/5 text-gray-400'}`}
            >
              <Hash size={14} />
              PHONE
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-6">
            {authMode === 'signup' && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Full Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    type="text" 
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Wole Soyinka"
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-zinc-800 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all text-sm font-bold dark:text-white placeholder:text-gray-300 dark:placeholder:text-zinc-600"
                    required
                  />
                </div>
              </div>
            )}
            
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Identity</label>
              <div className="relative">
                {loginMethod === 'email' ? (
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                ) : (
                  <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                )}
                <input 
                  type={loginMethod === 'email' ? 'email' : 'tel'} 
                  value={loginMethod === 'email' ? email : phone}
                  onChange={(e) => loginMethod === 'email' ? setEmail(e.target.value) : setPhone(e.target.value)}
                  placeholder={loginMethod === 'email' ? 'name@example.com' : '+234...'}
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-zinc-800 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all text-sm font-bold dark:text-white placeholder:text-gray-300 dark:placeholder:text-zinc-600"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center ml-1">
                <label className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.2em]">Password</label>
                <button type="button" className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest hover:underline">Forgot?</button>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-zinc-800 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all text-sm font-bold dark:text-white placeholder:text-gray-300 dark:placeholder:text-zinc-600"
                  required
                />
              </div>
            </div>

            {authMode === 'signup' && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Confirm Secret</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    type="password" 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-zinc-800 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all text-sm font-bold dark:text-white placeholder:text-gray-300 dark:placeholder:text-zinc-600"
                    required
                  />
                </div>
              </div>
            )}

            {authError && (
              <motion.div 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-2xl flex items-center gap-3 text-red-600 dark:text-red-400 text-xs font-bold"
              >
                <AlertCircle size={16} />
                {authError}
              </motion.div>
            )}

            <button 
              type="submit"
              className="w-full py-5 bg-emerald-600 text-white rounded-[24px] font-black tracking-widest text-sm hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-500/20 active:scale-[0.98]"
            >
              {authMode === 'login' ? 'ACCESS DASHBOARD' : 'INITIALIZE ACCOUNT'}
            </button>
          </form>

          <div className="relative my-10">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-100 dark:border-zinc-800"></div>
            </div>
            <div className="relative flex justify-center text-[10px] uppercase">
              <span className="bg-white dark:bg-zinc-900 px-6 text-gray-400 dark:text-zinc-500 font-black tracking-[0.3em]">Quick Entry</span>
            </div>
          </div>

          <button 
            onClick={handleGoogleLogin}
            className="w-full py-5 bg-white dark:bg-zinc-800 border border-black/5 dark:border-white/5 text-gray-900 dark:text-white rounded-[24px] font-black tracking-widest text-sm hover:bg-gray-50 dark:hover:bg-zinc-750 transition-all flex items-center justify-center gap-4 shadow-sm"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M23.5 12.2c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.7-2.3 3.5v2.9h3.8c2.2-2 3.5-5 3.5-8.5z" fill="#4285F4"/>
              <path d="M12 24c3.2 0 6-1.1 8-2.9l-3.8-2.9c-1.1.7-2.5 1.2-4.2 1.2-3.2 0-5.9-2.2-6.9-5.2H1.3v3c2 4 6.1 6.8 10.7 6.8z" fill="#34A853"/>
              <path d="M5.1 14.2c-.3-.8-.4-1.6-.4-2.2s.1-1.4.4-2.2v-3H1.3c-.8 1.6-1.3 3.4-1.3 5.2s.5 3.6 1.3 5.2l3.8-3z" fill="#FBBC05"/>
              <path d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.4 0 3.3 2.8 1.3 6.8l3.8 3c1-3 3.7-5 6.9-5z" fill="#EA4335"/>
            </svg>
            GOOGLE AUTH
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-app-bg text-[#1A1A1A] font-sans selection:bg-emerald-100">
      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-[100] w-72 glass-effect flex flex-col transition-transform duration-500 cubic-bezier(0.4, 0, 0.2, 1) md:relative md:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Sidebar Header */}
        <div className="p-8 flex items-center gap-4 border-b border-black/5 dark:border-white/5">
          <motion.div 
            whileHover={{ scale: 1.05, rotate: 5 }}
            className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-500/20"
          >
            <Sparkles size={26} />
          </motion.div>
          <div>
            <h1 className="font-black text-lg tracking-tight leading-tight dark:text-white">Naija Social</h1>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Enterprise v2.5</p>
            </div>
          </div>
          <button 
            onClick={() => setSidebarOpen(false)}
            className="md:hidden ml-auto p-2 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          <div>
            <div className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.25em] px-4 mb-4">Core Operative</div>
            <div className="space-y-1">
              {navItems.filter(item => ['dashboard', 'generate', 'trending', 'library'].includes(item.id)).map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id as any);
                    setSidebarOpen(false);
                  }}
                  className={`
                    w-full flex items-center gap-3.5 px-4 py-3.5 text-xs font-black transition-all relative group rounded-2xl
                    ${activeTab === item.id 
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' 
                      : 'text-gray-500 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white'}
                  `}
                >
                  <span className={`transition-transform group-hover:scale-110 ${activeTab === item.id ? 'text-white' : 'text-gray-400 dark:text-zinc-500 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'}`}>
                    {item.id === 'dashboard' ? <LayoutDashboard size={18} /> : 
                     item.id === 'generate' ? <Sparkles size={18} /> : 
                     item.id === 'trending' ? <Newspaper size={18} /> : 
                     <ImageIcon size={18} />}
                  </span>
                  <span className="flex-1 text-left uppercase tracking-wider">{item.label}</span>
                  
                  {'badge' in item && item.badge && (
                    <span className={`w-2 h-2 rounded-full animate-pulse border-2 ${activeTab === item.id ? 'bg-white border-emerald-600' : 'bg-red-500 border-white dark:border-zinc-900'}`} />
                  )}

                  {activeTab === item.id && (
                    <motion.div 
                      layoutId="active-indicator"
                      className="absolute left-0 w-1 h-6 bg-white rounded-r-full"
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.25em] px-4 mb-4">Archive & Intel</div>
            <div className="space-y-1">
              {navItems.filter(item => ['saved', 'history', 'scheduled'].includes(item.id)).map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id as any);
                    setSidebarOpen(false);
                  }}
                  className={`
                    w-full flex items-center gap-3.5 px-4 py-3.5 text-xs font-black transition-all relative group rounded-2xl
                    ${activeTab === item.id 
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20' 
                      : 'text-gray-500 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white'}
                  `}
                >
                  <span className={`transition-transform group-hover:scale-110 ${activeTab === item.id ? 'text-white' : 'text-gray-400 dark:text-zinc-500 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'}`}>
                    {item.id === 'saved' ? <Bookmark size={18} /> : 
                     item.id === 'history' ? <HistoryIcon size={18} /> : 
                     <CalendarIcon size={18} />}
                  </span>
                  <span className="flex-1 text-left uppercase tracking-wider">{item.label}</span>
                  
                  {'count' in item && item.count !== undefined && item.count > 0 && (
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${activeTab === item.id ? 'bg-white/20 text-white' : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.25em] px-4 mb-4">Appearance</div>
            <div className="px-2">
              <ThemeToggle theme={theme} onToggle={toggleTheme} />
            </div>
          </div>
        </nav>

        {/* Sidebar Footer */}
        <div className="p-6 border-t border-black/5 dark:border-white/5 space-y-4">
          <div className="flex items-center gap-3 p-3 bg-black/5 dark:bg-white/5 rounded-2xl border border-black/5 dark:border-white/5">
            <div className="w-10 h-10 bg-white dark:bg-zinc-800 rounded-xl border border-black/5 dark:border-white/5 flex items-center justify-center text-gray-400">
              <User size={20} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black text-gray-700 dark:text-zinc-200 truncate uppercase tracking-tight">
                {user.displayName || user.email?.split('@')[0] || 'User'}
              </p>
              <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 truncate uppercase tracking-tighter">
                {user.email ? 'PRO LICENSE' : 'FREE ACCOUNT'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button 
              onClick={() => { setOnboardingStep(0); setShowOnboarding(true); }}
              className="flex flex-col items-center justify-center gap-1 p-3 bg-black/5 dark:bg-white/5 rounded-2xl text-gray-500 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-all group"
            >
              <HelpCircle size={18} className="group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-widest">Help</span>
            </button>
            <button 
              onClick={handleLogout}
              className="flex flex-col items-center justify-center gap-1 p-3 bg-black/5 dark:bg-white/5 rounded-2xl text-gray-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all group"
            >
              <ExternalLink size={18} className="group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-widest">Exit</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative">

        {/* Mobile Top Bar */}
        <header className="md:hidden h-16 bg-white border-b border-black/5 flex items-center justify-between px-4 sticky top-0 z-50">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-xl transition-all"
            >
              <LayoutDashboard size={24} />
            </button>
            <h2 className="font-bold text-sm tracking-tight">{currentTabLabel}</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white shadow-sm">
              <Sparkles size={18} />
            </div>
          </div>
        </header>

        {/* Desktop Header */}
        <header className="hidden md:block sticky top-0 z-50 glass-effect border-b border-black/5 dark:border-white/5">
        <div className="max-w-7xl mx-auto px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-12">
            <div className="flex flex-col">
              <h1 className="font-black text-2xl tracking-tighter text-gray-900 dark:text-white uppercase">
                {currentTabLabel === 'Generate Content' ? 'Command Center' : 
                 currentTabLabel === 'Saved Posts' ? 'Archive Alpha' :
                 currentTabLabel === 'Media Library' ? 'Asset Vault' :
                 currentTabLabel}
              </h1>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-[0.2em]">Operational Frequency: 2.4GHz</p>
              </div>
            </div>

            {/* Global Search */}
            <div className="hidden xl:flex items-center bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 rounded-[20px] px-4 py-2.5 w-80 focus-within:ring-2 focus-within:ring-emerald-500/30 focus-within:bg-white dark:focus-within:bg-zinc-800 transition-all">
              <Search size={16} className="text-gray-400 mr-3" />
              <input 
                type="text" 
                placeholder="Search resources..." 
                className="bg-transparent border-none text-[11px] font-black uppercase tracking-widest focus:outline-none w-full placeholder:text-gray-400 dark:text-white"
              />
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded border border-black/10 dark:border-white/10 text-[9px] font-mono text-gray-400">⌘K</kbd>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <button 
              className="relative p-2.5 bg-black/5 dark:bg-white/5 rounded-xl text-gray-500 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-all"
            >
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-zinc-900" />
            </button>

            <div className="h-8 w-px bg-black/5 dark:bg-white/5" />

            <div className="flex items-center gap-4">
              <div className="flex flex-col items-end">
                <p className="text-xs font-black dark:text-white tracking-tight uppercase">{user.displayName || 'Creator'}</p>
                <p className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Naija Social Pro</p>
              </div>
              <motion.div 
                whileHover={{ scale: 1.05 }}
                className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white font-black shadow-lg shadow-emerald-500/20"
              >
                {user.displayName?.charAt(0) || user.email?.charAt(0).toUpperCase() || 'U'}
              </motion.div>
            </div>
          </div>
        </div>
      </header>

        {/* Scrollable Content */}
        <NewsTicker 
          headlines={headlines} 
          isLoading={isFetchingHeadlines} 
          onSelect={(topic) => {
            setTopic(topic);
            setActiveTab('generate');
          }}
        />
        <main className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="max-w-5xl mx-auto px-4 py-8 md:py-12">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' ? (
            <motion.div 
              key="dashboard-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <DashboardContent posts={scheduledPosts} />
            </motion.div>
          ) : activeTab === 'saved' ? (
            <motion.div 
              key="saved-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-black/5">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Saved Posts</h2>
                    <p className="text-gray-500 text-sm">Your collection of generated content ideas</p>
                  </div>
                </div>

                {savedPosts.length === 0 ? (
                  <div className="text-center py-20 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                    <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Bookmark size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">No saved posts yet</h3>
                    <p className="text-gray-500 text-sm max-w-xs mx-auto">
                      Click the "Save" button on any generated content to keep it here.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {savedPosts.map((post) => (
                      <motion.div
                        key={post.id}
                        layoutId={post.id}
                        className="bg-gray-50/50 rounded-2xl border border-gray-100 overflow-hidden flex flex-col"
                      >
                        {post.mediaUrl && (
                          <div className="aspect-video relative overflow-hidden">
                            {post.mediaType === 'image' ? (
                              <img src={post.mediaUrl} alt={post.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <video src={post.mediaUrl} className="w-full h-full object-cover" />
                            )}
                          </div>
                        )}
                        <div className="p-6 space-y-4 flex-1">
                          <h3 className="font-bold text-gray-900">{post.title}</h3>
                          <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">{post.body}</p>
                          <div className="flex items-center gap-2 pt-4 mt-auto">
                            <button 
                              onClick={() => {
                                setTopic(post.title);
                                setResults([post]);
                                setActiveIndex(0);
                                setActiveTab('generate');
                              }}
                              className="flex-1 bg-white text-emerald-700 py-2 rounded-xl text-xs font-bold border border-emerald-100 hover:bg-emerald-50 transition-all"
                            >
                              Edit & Use
                            </button>
                            <button 
                              onClick={() => handleShare(post)}
                              className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                              title="Share this post"
                            >
                              <Share2 size={18} />
                            </button>
                            <button 
                              onClick={() => deleteSavedPost(post.id)}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ) : activeTab === 'history' ? (
            <motion.div 
              key="history-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-black/5">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Generation History</h2>
                    <p className="text-gray-500 text-sm">Review your past AI-generated content</p>
                  </div>
                  <button 
                    onClick={() => askConfirmation(
                      'Clear History?',
                      'This will permanently delete all your generation history. This action cannot be undone.',
                      () => setHistory([]),
                      'Clear All'
                    )}
                    className="text-xs font-bold text-red-500 hover:text-red-600 transition-colors"
                  >
                    Clear History
                  </button>
                </div>

                {history.length === 0 ? (
                  <div className="text-center py-20 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                    <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                      <HistoryIcon size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">No history yet</h3>
                    <p className="text-gray-500 text-sm max-w-xs mx-auto">
                      Start generating content to see your history here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {history.map((item) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:border-emerald-200 transition-all group"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase">
                                {item.topic}
                              </span>
                              <span className="text-[10px] text-gray-400 font-medium">
                                {new Date(item.generatedAt).toLocaleString()}
                              </span>
                            </div>
                            <h3 className="font-bold text-gray-900 text-sm">{item.title}</h3>
                            <p className="text-xs text-gray-500 line-clamp-2">{item.body}</p>
                          </div>
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={() => {
                                setTopic(item.topic);
                                setResults([item]);
                                setActiveIndex(0);
                                setActiveTab('generate');
                              }}
                              className="p-2 bg-white text-emerald-600 rounded-xl border border-emerald-100 hover:bg-emerald-50 shadow-sm"
                              title="Reuse this content"
                            >
                              <RefreshCw size={14} />
                            </button>
                            <button 
                              onClick={() => savePost(item)}
                              className="p-2 bg-white text-blue-600 rounded-xl border border-blue-100 hover:bg-blue-50 shadow-sm"
                              title="Save to collection"
                            >
                              <Bookmark size={14} />
                            </button>
                            <button 
                              onClick={() => handleShare(item)}
                              className="p-2 bg-white text-emerald-600 rounded-xl border border-emerald-100 hover:bg-emerald-50 shadow-sm"
                              title="Share this content"
                            >
                              <Share2 size={14} />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ) : activeTab === 'settings' ? (
            <motion.div 
              key="settings-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto space-y-8"
            >
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-black/5">
                <h2 className="text-2xl font-bold text-gray-900 mb-8">Settings</h2>
                
                <div className="space-y-8">
                  <section>
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <User size={14} /> Profile Information
                    </h3>
                    <div className="space-y-4">
                      <div className="p-4 bg-gray-50 rounded-2xl space-y-4">
                        <div>
                          <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">Display Name</label>
                          <input 
                            type="text" 
                            value={userSettings.name}
                            onChange={(e) => updateSettings({ name: e.target.value })}
                            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500/20"
                            placeholder="Your Name"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">Email Address</label>
                          <input 
                            type="email" 
                            value={userSettings.email}
                            onChange={(e) => updateSettings({ email: e.target.value })}
                            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500/20"
                            placeholder="your@email.com"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-gray-400 font-bold uppercase mb-1">Bio / Role</label>
                          <textarea 
                            value={userSettings.bio}
                            onChange={(e) => updateSettings({ bio: e.target.value })}
                            className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500/20 h-20 resize-none"
                            placeholder="Tell us about your content style..."
                          />
                        </div>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <ShieldCheck size={14} /> Database Status
                    </h3>
                    <div className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between">
                      <div>
                        <div className="text-sm font-bold">Firestore Connection</div>
                        <div className="text-[10px] text-gray-500">Real-time database for your content</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${
                          firestoreStatus === 'online' ? 'bg-emerald-500 animate-pulse' : 
                          firestoreStatus === 'connecting' ? 'bg-amber-500 animate-pulse' : 'bg-red-500'
                        }`} />
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${
                          firestoreStatus === 'online' ? 'text-emerald-600' : 
                          firestoreStatus === 'connecting' ? 'text-amber-600' : 'text-red-600'
                        }`}>
                          {firestoreStatus}
                        </span>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Lock size={14} /> API Configuration
                    </h3>
                    <div className="space-y-4">
                      <div className="p-4 bg-gray-50 rounded-2xl space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-bold">Gemini API Key</div>
                            <div className="text-[10px] text-gray-500">Required for high-quality 4K upscaling</div>
                          </div>
                          <button 
                            onClick={handleOpenKeyDialog}
                            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase transition-all ${
                              hasApiKey ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-emerald-600 text-white shadow-lg shadow-emerald-100'
                            }`}
                          >
                            {hasApiKey ? 'Change Key' : 'Select Key'}
                          </button>
                        </div>
                        {hasApiKey && (
                          <div className="flex items-center gap-2 text-[10px] text-emerald-600 font-bold uppercase">
                            <Check size={12} /> Key Selected
                          </div>
                        )}
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Palette size={14} /> Defaults & Appearance
                    </h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                        <div>
                          <div className="text-sm font-bold">Default Language</div>
                          <div className="text-[10px] text-gray-500">Language used for new generations</div>
                        </div>
                        <select 
                          value={userSettings.defaultLanguage}
                          onChange={(e) => updateSettings({ defaultLanguage: e.target.value as Language })}
                          className="bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-bold outline-none"
                        >
                          {LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                        </select>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                        <div>
                          <div className="text-sm font-bold">Default Platforms</div>
                          <div className="text-[10px] text-gray-500">Pre-select these for every new post</div>
                        </div>
                        <div className="flex gap-1">
                          {['Facebook', 'Instagram', 'TikTok', 'WhatsApp'].map(p => (
                            <button
                              key={p}
                              onClick={() => {
                                const current = userSettings.defaultPlatforms;
                                const next = current.includes(p as Platform) 
                                  ? current.filter(x => x !== p)
                                  : [...current, p as Platform];
                                updateSettings({ defaultPlatforms: next });
                              }}
                              className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${
                                userSettings.defaultPlatforms.includes(p as Platform)
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white text-gray-400 border border-gray-200'
                              }`}
                            >
                              {p === 'Facebook' && <Facebook size={12} />}
                              {p === 'Instagram' && <Instagram size={12} />}
                              {p === 'TikTok' && <Music2 size={12} />}
                              {p === 'WhatsApp' && <MessageCircle size={12} />}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                        <div>
                          <div className="text-sm font-bold">Theme Mode</div>
                          <div className="text-[10px] text-gray-500">Choose your preferred color scheme</div>
                        </div>
                        <select 
                          value={userSettings.appearance}
                          onChange={(e) => updateSettings({ appearance: e.target.value as any })}
                          className="bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-bold outline-none"
                        >
                          <option value="light">Light Mode</option>
                          <option value="dark">Dark Mode</option>
                          <option value="system">System Default</option>
                        </select>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                        <div>
                          <div className="text-sm font-bold">Auto-Save Content</div>
                          <div className="text-[10px] text-gray-500">Automatically save all generated variations</div>
                        </div>
                        <button 
                          onClick={() => updateSettings({ autoSave: !userSettings.autoSave })}
                          className={`w-10 h-5 rounded-full transition-all relative ${userSettings.autoSave ? 'bg-emerald-600' : 'bg-gray-300'}`}
                        >
                          <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${userSettings.autoSave ? 'left-6' : 'left-1'}`} />
                        </button>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Volume2 size={14} /> AI Voice Preferences
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {AI_VOICES.map(voice => (
                        <button
                          key={voice.id}
                          onClick={() => updateSettings({ defaultVoice: voice.id })}
                          className={`flex flex-col items-start p-4 rounded-2xl border transition-all ${
                            userSettings.defaultVoice === voice.id
                              ? 'bg-emerald-50 border-emerald-500 shadow-sm'
                              : 'bg-white border-gray-100 hover:border-emerald-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <Volume2 size={14} className={userSettings.defaultVoice === voice.id ? 'text-emerald-600' : 'text-gray-400'} />
                            <span className={`text-sm font-bold ${userSettings.defaultVoice === voice.id ? 'text-emerald-900' : 'text-gray-700'}`}>
                              {voice.name}
                            </span>
                          </div>
                          <span className="text-[10px] text-gray-400">{voice.desc}</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Bell size={14} /> Notification Preferences
                    </h3>
                    <div className="space-y-4">
                      {[
                        { id: 'email', label: 'Email Notifications', desc: 'Receive updates via email' },
                        { id: 'push', label: 'Push Notifications', desc: 'Receive alerts on your device' },
                        { id: 'sms', label: 'SMS Alerts', desc: 'Receive critical updates via text' }
                      ].map(pref => (
                        <div key={pref.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                          <div>
                            <div className="text-sm font-bold">{pref.label}</div>
                            <div className="text-[10px] text-gray-500">{pref.desc}</div>
                          </div>
                          <button 
                            onClick={() => updateSettings({ 
                              notificationPrefs: { 
                                ...userSettings.notificationPrefs, 
                                [pref.id]: !userSettings.notificationPrefs[pref.id as keyof typeof userSettings.notificationPrefs] 
                              } 
                            })}
                            className={`w-10 h-5 rounded-full transition-all relative ${userSettings.notificationPrefs[pref.id as keyof typeof userSettings.notificationPrefs] ? 'bg-emerald-600' : 'bg-gray-300'}`}
                          >
                            <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${userSettings.notificationPrefs[pref.id as keyof typeof userSettings.notificationPrefs] ? 'left-6' : 'left-1'}`} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Lock size={14} /> Security
                    </h3>
                    <button className="w-full flex items-center justify-between p-4 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-all">
                      <div className="text-sm font-bold">Manage API Keys</div>
                      <ChevronRight size={16} className="text-gray-400" />
                    </button>
                  </section>

                  <div className="pt-8 border-t border-gray-100 flex items-center justify-between text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    <span>Naija Social Pro v1.2.0</span>
                    <button 
                      onClick={resetAllData}
                      className="text-red-500 hover:underline"
                    >
                      Reset All Data
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'generate' ? (
            <motion.div 
              key="generate-tab"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* Input Section */}
              <div className="lg:col-span-5 space-y-6">
                <section className="bg-white rounded-2xl p-6 shadow-sm border border-black/5">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-4 flex items-center gap-2">
                    <Layout size={14} /> Configuration
                  </h2>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <label className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Linguistic node</label>
                        <div className="grid grid-cols-1 gap-2">
                          {LANGUAGES.map((l) => (
                            <button
                              key={l.id}
                              onClick={() => setLanguage(l.id)}
                              className={`flex items-center justify-between p-4 rounded-2xl text-left transition-all border shadow-sm ${
                                language === l.id 
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xl shadow-emerald-600/20' 
                                  : 'bg-gray-50 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 border-black/5 dark:border-white/5 hover:bg-white dark:hover:bg-zinc-750'
                              }`}
                            >
                              <div>
                                <p className="text-xs font-black uppercase tracking-wider">{l.name}</p>
                                <p className={`text-[9px] font-bold ${language === l.id ? 'text-emerald-100' : 'text-gray-400'}`}>{l.desc}</p>
                              </div>
                              {language === l.id && <Check size={14} />}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <label className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Deploy channels</label>
                        <div className="grid grid-cols-2 gap-2">
                          {(['Facebook', 'Instagram', 'TikTok', 'WhatsApp', 'All'] as Platform[]).map((p) => {
                            const isSelected = platforms.includes(p);
                            return (
                              <button
                                key={p}
                                onClick={() => {
                                  if (p === 'All') {
                                    setPlatforms(['All']);
                                  } else {
                                    setPlatforms(prev => {
                                      const filtered = prev.filter(item => item !== 'All');
                                      if (isSelected) {
                                        const next = filtered.filter(item => item !== p);
                                        return next.length === 0 ? ['All'] : next;
                                      } else {
                                        return [...filtered, p];
                                      }
                                    });
                                  }
                                }}
                                className={`flex items-center justify-center h-12 rounded-xl text-[10px] font-black tracking-widest transition-all border ${
                                  isSelected 
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-500/20' 
                                    : 'bg-gray-50 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400 border-black/5 dark:border-white/5 hover:bg-white'
                                }`}
                              >
                                {p.toUpperCase()}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Call to Action Matrix</label>
                      <div className="grid grid-cols-2 lg:grid-cols-2 gap-3">
                        {CTA_TYPES.map((cta) => (
                          <button
                            key={cta.id}
                            onClick={() => setCtaType(cta.id)}
                            className={`flex items-center gap-4 p-4 rounded-2xl text-left transition-all border ${
                              ctaType === cta.id 
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xl shadow-emerald-600/20' 
                                : 'bg-gray-50 dark:bg-zinc-800 text-gray-600 dark:text-zinc-400 border-black/5 dark:border-white/5 hover:bg-white'
                            }`}
                          >
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${ctaType === cta.id ? 'bg-white/20' : 'bg-white dark:bg-zinc-700 shadow-sm'}`}>
                              <span className={ctaType === cta.id ? 'text-white' : 'text-emerald-600'}>
                                {cta.icon}
                              </span>
                            </div>
                            <div>
                              <p className="text-xs font-black uppercase tracking-wider">{cta.name}</p>
                              <p className={`text-[9px] font-bold ${ctaType === cta.id ? 'text-emerald-100' : 'text-gray-400'}`}>{cta.desc}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Strategic Objective / Idea</label>
                      <div className="relative group/input">
                        <div className="absolute inset-0 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-[28px] blur-xl opacity-0 group-focus-within/input:opacity-100 transition-opacity" />
                        <textarea
                          value={topic}
                          onChange={(e) => setTopic(e.target.value)}
                          placeholder="What's the play? E.g., The best spots for Jollof in Abuja..."
                          className="relative w-full h-40 bg-gray-50 dark:bg-zinc-800 border border-black/5 dark:border-white/5 rounded-[28px] p-6 text-sm font-bold dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all resize-none z-10 custom-scrollbar"
                        />
                        <div className="absolute bottom-4 right-4 flex gap-2 z-20">
                          {isSpeechSupported && (
                            <button 
                              onClick={toggleListening}
                              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                                isListening 
                                  ? 'bg-red-500 text-white animate-pulse' 
                                  : 'bg-white dark:bg-zinc-700 text-gray-400 shadow-sm hover:text-emerald-600'
                              }`}
                              title={isListening ? "Secure Line: Active" : "Voice Intel"}
                            >
                              <Mic size={16} />
                            </button>
                          )}
                          <button 
                            onClick={fetchPromptSuggestions}
                            disabled={isFetchingSuggestions || !topic}
                            className="w-10 h-10 bg-emerald-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-emerald-600/20 hover:scale-105 transition-all disabled:opacity-50"
                            title="AI Enhancement"
                          >
                            {isFetchingSuggestions ? <RefreshCw size={16} className="animate-spin" /> : <Zap size={16} />}
                          </button>
                        </div>
                      </div>

                      <AnimatePresence>
                        {promptSuggestions.length > 0 && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            className="mt-4 space-y-3"
                          >
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Suggested Angles</p>
                            <div className="flex flex-wrap gap-2">
                              {promptSuggestions.map((s, i) => (
                                <button
                                  key={i}
                                  onClick={() => setTopic(s)}
                                  className="text-[10px] font-black uppercase tracking-widest bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-4 py-2 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Image Style</label>
                      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                        {IMAGE_STYLES.map((s) => (
                          <button
                            key={s.id}
                            onClick={() => setImageStyle(s.id)}
                            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                              imageStyle === s.id 
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-100' 
                                : 'bg-white text-gray-600 border-gray-200 hover:border-emerald-200 hover:bg-emerald-50/30'
                            }`}
                          >
                            <span>{s.icon}</span>
                            {s.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Aspect Ratio</label>
                        <select 
                          value={imageAspectRatio}
                          onChange={(e) => setImageAspectRatio(e.target.value as any)}
                          className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                        >
                          <option value="1:1">1:1 (Square)</option>
                          <option value="16:9">16:9 (Landscape)</option>
                          <option value="9:16">9:16 (Portrait)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Image Count</label>
                        <select 
                          value={imageCount}
                          onChange={(e) => setImageCount(Number(e.target.value))}
                          className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all font-medium"
                        >
                          {[1, 2, 3, 4].map(n => (
                            <option key={n} value={n}>{n} {n === 1 ? 'Image' : 'Images'}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Visual Context / Scene</label>
                      <textarea 
                        value={visualContext}
                        onChange={(e) => setVisualContext(e.target.value)}
                        placeholder="e.g. A busy Lagos market at sunset, vibrant colors, people in traditional attire"
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2 text-xs outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all resize-none h-16"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Negative Prompt (Avoid)</label>
                      <input 
                        type="text"
                        value={negativePrompt}
                        onChange={(e) => setNegativePrompt(e.target.value)}
                        placeholder="e.g. blurry, text, low quality"
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2 text-xs outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Post Length</label>
                      <div className="grid grid-cols-3 gap-2">
                        {POST_LENGTHS.map((l) => (
                          <button
                            key={l.id}
                            onClick={() => setPostLength(l.id)}
                            className={`flex flex-col items-center gap-1 p-2 rounded-xl text-xs font-medium transition-all border ${
                              postLength === l.id 
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-100' 
                                : 'bg-white text-gray-600 border-gray-200 hover:border-emerald-200 hover:bg-emerald-50/30'
                            }`}
                          >
                            <span className="text-lg">{l.icon}</span>
                            {l.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Attach Media (Optional)</label>
                      {!mediaPreview ? (
                        <div className="grid grid-cols-2 gap-2">
                          <label className="flex flex-col items-center justify-center p-4 bg-gray-50 border border-dashed border-gray-300 rounded-2xl hover:bg-gray-100 transition-all cursor-pointer group">
                            <Upload size={20} className="text-gray-400 group-hover:text-emerald-500 transition-all mb-1" />
                            <span className="text-[10px] font-bold text-gray-500 uppercase">Upload</span>
                            <input type="file" className="hidden" accept="image/*,video/*" onChange={handleMediaUpload} />
                          </label>
                          <button 
                            onClick={() => setShowLibraryModal(true)}
                            className="flex flex-col items-center justify-center p-4 bg-gray-50 border border-dashed border-gray-300 rounded-2xl hover:bg-gray-100 transition-all group"
                          >
                            <Library size={20} className="text-gray-400 group-hover:text-emerald-500 transition-all mb-1" />
                            <span className="text-[10px] font-bold text-gray-500 uppercase">Library</span>
                          </button>
                          <button
                            onClick={() => generateAIImage()}
                            disabled={isGeneratingImage || loading}
                            className="flex-1 flex items-center justify-center gap-2 p-3 bg-emerald-50 text-emerald-700 rounded-2xl text-[10px] font-bold uppercase border border-emerald-100 hover:bg-emerald-100 transition-all disabled:opacity-50"
                          >
                            {isGeneratingImage ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
                            Magic Image
                          </button>
                        </div>
                      ) : (
                        <div className="relative w-full h-48 rounded-xl overflow-hidden border border-gray-200 group">
                          {mediaType === 'image' ? (
                            <img src={mediaPreview} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <video src={mediaPreview} className="w-full h-full object-cover" />
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <button 
                              onClick={() => setCropMode(!cropMode)}
                              className={`p-2 rounded-full transition-all shadow-lg ${cropMode ? 'bg-emerald-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                              title="Crop/Resize"
                            >
                              <Layout size={18} />
                            </button>
                            <button 
                              onClick={removeMedia}
                              className="p-2 bg-white text-red-600 rounded-full hover:bg-red-50 transition-all shadow-lg"
                              title="Remove Media"
                            >
                              <X size={18} />
                            </button>
                            <button 
                              onClick={() => generateAIImage()}
                              disabled={isGeneratingImage}
                              className="p-2 bg-white text-emerald-600 rounded-full hover:bg-emerald-50 transition-all shadow-lg disabled:opacity-50 flex items-center gap-2 px-3"
                              title="Regenerate AI Image"
                            >
                              {isGeneratingImage ? <RefreshCw size={18} className="animate-spin" /> : <RefreshCw size={18} />}
                              {imageCount > 1 && !isGeneratingImage && <span className="text-[10px] font-bold">{imageCount}</span>}
                            </button>
                          </div>
                        </div>
                      )}
                      
                      {mediaPreview && cropMode && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          className="mt-2 p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Crop Ratio</span>
                            <button onClick={() => setCropMode(false)} className="text-gray-400 hover:text-gray-600">
                              <X size={14} />
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            {(['1:1', '16:9', '9:16'] as const).map((ratio) => (
                              <button
                                key={ratio}
                                onClick={() => {
                                  setCropRatio(ratio);
                                  setImageAspectRatio(ratio);
                                }}
                                className={`py-1.5 rounded-lg text-[10px] font-bold transition-all border ${
                                  cropRatio === ratio 
                                    ? 'bg-emerald-600 border-emerald-600 text-white' 
                                    : 'bg-white border-gray-200 text-gray-500 hover:border-emerald-200'
                                }`}
                              >
                                {ratio}
                              </button>
                            ))}
                          </div>
                          <p className="text-[10px] text-gray-400 italic">
                            * Note: This will affect the aspect ratio of future AI generations based on this media.
                          </p>
                        </motion.div>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => generateContent()}
                        disabled={loading}
                        className={`transition-all py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 shadow-lg ${
                          results.length > 0 ? 'w-2/3 bg-gray-100 text-gray-900 shadow-gray-200 hover:bg-gray-200' : 'w-full bg-[#1A1A1A] text-white shadow-black/10 hover:bg-black'
                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {loading ? (
                          <RefreshCw size={18} className="animate-spin" />
                        ) : (
                          <>
                            <Send size={18} />
                            {results.length > 0 ? 'Regenerate' : 'Generate 3 Variations'}
                          </>
                        )}
                      </button>

                      {results.length > 0 && !loading && (
                        <button
                          onClick={() => copyToClipboard(results[activeIndex])}
                          className="w-1/3 bg-emerald-600 text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                        >
                          {copied ? <Check size={18} /> : <Copy size={18} />}
                          {copied ? 'Copied' : 'Copy'}
                        </button>
                      )}
                    </div>
                  </div>
                </section>

                <section className="bg-white rounded-2xl p-6 shadow-sm border border-black/5">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-4 flex items-center gap-2">
                    <Layout size={14} /> Content Templates
                  </h2>
                  <div className="grid grid-cols-1 gap-2">
                    {TEMPLATES.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setTopic(t.prompt);
                        }}
                        className="flex items-center gap-3 p-3 rounded-xl text-left transition-all border border-gray-100 hover:border-emerald-200 hover:bg-emerald-50/30 group"
                      >
                        <span className="text-xl group-hover:scale-110 transition-transform">{t.icon}</span>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-gray-700">{t.name}</span>
                          <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">{t.desc}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="bg-white rounded-2xl p-6 shadow-sm border border-black/5">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400 mb-4 flex items-center gap-2">
                    <Sparkles size={14} /> Quick Inspiration
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {TOPICS.map((t) => (
                      <button
                        key={t}
                        onClick={() => {
                          setTopic(t);
                          generateContent(t);
                        }}
                        className="text-xs bg-gray-50 text-gray-600 px-3 py-2 rounded-lg border border-gray-200 hover:border-emerald-500 hover:text-emerald-600 hover:bg-emerald-50 transition-all"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </section>
              </div>

              {/* Output Section */}
              <div className="lg:col-span-7">
                <AnimatePresence mode="wait">
                  {loading ? (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="bg-white rounded-2xl p-12 shadow-sm border border-black/5 flex flex-col items-center justify-center text-center space-y-4 h-full min-h-[400px]"
                    >
                      <div className="relative">
                        <div className="w-16 h-16 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin" />
                        <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-600" size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg">Muna shirya muku variations...</h3>
                        <p className="text-sm text-gray-500">Creating 3 different tones in {language}.</p>
                      </div>
                    </motion.div>
                  ) : results.length > 0 ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="space-y-4"
                    >
                      {/* Generation Success Signal */}
                      <AnimatePresence>
                        {justGenerated && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="bg-emerald-600 rounded-2xl p-4 flex items-center justify-between shadow-lg shadow-emerald-200 mb-2">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-white">
                                  <Sparkles size={16} />
                                </div>
                                <div>
                                  <div className="text-white text-xs font-black uppercase tracking-widest">Signal Locked</div>
                                  <div className="text-emerald-100 text-[10px]">3 tactical variations deployed</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <button 
                                  onClick={() => copyToClipboard(results[activeIndex])}
                                  className="bg-white text-emerald-600 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm hover:bg-emerald-50 transition-all flex items-center gap-2"
                                >
                                  {copied ? <Check size={14} /> : <Copy size={14} />}
                                  {copied ? 'Copied' : 'Quick Copy'}
                                </button>
                                <button 
                                  onClick={() => handleShare(results[activeIndex])}
                                  className="bg-emerald-500 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm hover:bg-emerald-400 transition-all flex items-center gap-2"
                                >
                                  <Share2 size={14} />
                                  Share
                                </button>
                                <button 
                                  onClick={() => setJustGenerated(false)}
                                  className="p-2 text-white/60 hover:text-white"
                                >
                                  <X size={16} />
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Variation Selector */}
                      <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-black/5 overflow-x-auto no-scrollbar">
                        {['Professional', 'Humorous', 'Informative'].map((tone, idx) => (
                          <button
                            key={tone}
                            onClick={() => {
                              setActiveIndex(idx);
                              setShowScheduler(false);
                              setShowReview(false);
                              setReviewResult(null);
                            }}
                            className={`flex-1 min-w-[100px] py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                              activeIndex === idx 
                                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-100' 
                                : 'text-gray-500 hover:bg-gray-50'
                            }`}
                          >
                            <span className="opacity-70">{idx + 1}.</span>
                            {tone}
                          </button>
                        ))}
                      </div>

                      <div className="bg-white rounded-2xl shadow-sm border border-black/5 overflow-hidden">
                        <div className="bg-emerald-50/50 px-6 py-4 border-b border-black/5 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                            <MessageSquare size={16} /> Variation {activeIndex + 1} ({language})
                          </div>
                          <div className="flex items-center gap-4">
                            <button
                              onClick={() => {
                                const allContent = results.map((r, i) => `--- Variation ${i + 1} (${r.title}) ---\n\n${r.body}\n\n${r.hashtags}`).join('\n\n\n');
                                navigator.clipboard.writeText(allContent);
                                setCopied(true);
                                setTimeout(() => setCopied(false), 2000);
                              }}
                              className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-emerald-600 hover:text-emerald-700 transition-colors"
                              title="Copy all 3 variations to clipboard"
                            >
                              <Copy size={12} />
                              Copy All
                            </button>
                            <button
                              onClick={() => generateAIImage()}
                              disabled={isGeneratingImage}
                              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 hover:text-emerald-700 transition-colors disabled:opacity-50"
                            >
                              {isGeneratingImage ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
                              {imageCount > 1 ? `Generate ${imageCount} Images` : 'Magic Image'}
                            </button>
                            <button
                              onClick={isRecording ? stopRecording : startRecording}
                              className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider transition-all ${isRecording ? 'text-red-600 animate-pulse' : 'text-gray-400 hover:text-emerald-600'}`}
                            >
                              {isRecording ? <Square size={14} fill="currentColor" /> : <Mic size={14} />}
                              {isRecording ? `Recording ${formatTime(recordingTime)}` : 'Record Voice'}
                            </button>
                            <button
                              onClick={generateVoiceNote}
                              disabled={isGeneratingVoice}
                              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-600 hover:text-emerald-700 transition-colors disabled:opacity-50 group"
                              title={`Voice: ${userSettings.defaultVoice}`}
                            >
                              {isGeneratingVoice ? <RefreshCw size={14} className="animate-spin" /> : <Volume2 size={14} />}
                              <span>AI Voiceover</span>
                              <span className="text-[9px] opacity-60">({userSettings.defaultVoice})</span>
                            </button>
                            <button
                              onClick={handleReview}
                              disabled={isReviewing}
                              className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider transition-colors ${showReview ? 'text-emerald-600' : 'text-gray-400 hover:text-emerald-600'}`}
                            >
                              {isReviewing ? <RefreshCw size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
                              Review
                            </button>
                            <button
                              onClick={() => setShowScheduler(!showScheduler)}
                              className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider transition-colors ${showScheduler ? 'text-emerald-600' : 'text-gray-400 hover:text-emerald-600'}`}
                            >
                              <CalendarIcon size={14} />
                              {showScheduler ? 'Cancel' : 'Schedule'}
                            </button>
                            <button
                              onClick={() => savePost(currentResult)}
                              className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider transition-colors ${savedPosts.some(p => p.title === currentResult.title) ? 'text-emerald-700' : 'text-gray-400 hover:text-emerald-700'}`}
                            >
                              <Bookmark size={14} fill={savedPosts.some(p => p.title === currentResult.title) ? 'currentColor' : 'none'} />
                              {savedPosts.some(p => p.title === currentResult.title) ? 'Saved' : 'Save'}
                            </button>
                            <button
                              onClick={() => copyToClipboard(currentResult)}
                              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 hover:text-emerald-800 transition-colors"
                            >
                              {copied ? (
                                <><Check size={14} /> Copied!</>
                              ) : (
                                <><Copy size={14} /> Copy Post</>
                              )}
                            </button>
                            <button
                              onClick={() => handleShare(currentResult)}
                              className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 hover:text-emerald-800 transition-colors group"
                            >
                              <Share2 size={14} className="group-hover:rotate-12 transition-transform" />
                              Share
                            </button>
                          </div>
                        </div>
                        
                        <div className="p-6 space-y-6">
                          {showScheduler && (
                            <motion.div 
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 space-y-4 mb-4"
                            >
                              <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Schedule Publication</div>
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-[10px] text-emerald-600 font-bold uppercase mb-1">Date</label>
                                  <input 
                                    type="date" 
                                    value={scheduleDate}
                                    onChange={(e) => setScheduleDate(e.target.value)}
                                    className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500/20"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] text-emerald-600 font-bold uppercase mb-1">Time</label>
                                  <input 
                                    type="time" 
                                    value={scheduleTime}
                                    onChange={(e) => setScheduleTime(e.target.value)}
                                    className="w-full bg-white border border-emerald-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500/20"
                                  />
                                </div>
                              </div>
                              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                                {[
                                  { label: 'Today', date: new Date().toISOString().split('T')[0] },
                                  { label: 'Tomorrow', date: new Date(Date.now() + 86400000).toISOString().split('T')[0] },
                                  { label: 'Next Monday', date: (() => {
                                    const d = new Date();
                                    d.setDate(d.getDate() + (1 + 7 - d.getDay()) % 7 || 7);
                                    return d.toISOString().split('T')[0];
                                  })() }
                                ].map(q => (
                                  <button
                                    key={q.label}
                                    onClick={() => setScheduleDate(q.date)}
                                    className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all whitespace-nowrap ${
                                      scheduleDate === q.date 
                                        ? 'bg-emerald-600 text-white border-emerald-600' 
                                        : 'bg-white text-emerald-600 border-emerald-200 hover:bg-emerald-50'
                                    }`}
                                  >
                                    {q.label}
                                  </button>
                                ))}
                              </div>
                              <button 
                                onClick={handleSchedule}
                                disabled={!scheduleDate || !scheduleTime}
                                className="w-full bg-emerald-600 text-white py-2 rounded-lg text-sm font-bold hover:bg-emerald-700 transition-all disabled:opacity-50"
                              >
                                Confirm Schedule
                              </button>
                            </motion.div>
                          )}

                          <div className="space-y-2">
                            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">Title / Hook</div>
                            <h3 className="text-xl font-bold leading-tight text-[#1A1A1A]">
                              {currentResult.title}
                            </h3>
                          </div>

                          <div className="space-y-2">
                            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">Body Content</div>
                            <div className="text-base leading-relaxed text-gray-700 whitespace-pre-wrap">
                              {currentResult.body}
                            </div>
                          </div>

                          {currentResult.voiceNoteUrl && (
                            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 flex items-center gap-4">
                              <div className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-lg">
                                <Volume2 size={24} />
                              </div>
                              <div className="flex-1">
                                <div className="text-[10px] font-bold text-emerald-700 uppercase mb-1">Voice Note / Audio</div>
                                <audio src={currentResult.voiceNoteUrl} controls className="w-full h-8" />
                              </div>
                              <button 
                                onClick={() => {
                                  setResults(prev => {
                                    const newResults = [...prev];
                                    if (newResults[activeIndex]) {
                                      newResults[activeIndex] = { ...newResults[activeIndex], voiceNoteUrl: undefined };
                                    }
                                    return newResults;
                                  });
                                }}
                                className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                                title="Remove Voice Note"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          )}

                          {showReview && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              className="bg-gray-50 rounded-xl border border-gray-100 overflow-hidden"
                            >
                              <div className="bg-gray-100 px-4 py-2 border-b border-gray-200 flex items-center justify-between">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-2">
                                  <ShieldCheck size={12} /> AI Content Review
                                </div>
                                <button onClick={() => setShowReview(false)} className="text-gray-400 hover:text-gray-600">
                                  <X size={12} />
                                </button>
                              </div>
                              <div className="p-4 space-y-4">
                                {isReviewing ? (
                                  <div className="flex items-center justify-center py-8 gap-3 text-gray-400">
                                    <RefreshCw size={16} className="animate-spin" />
                                    <span className="text-sm font-medium">Analyzing content...</span>
                                  </div>
                                ) : reviewResult ? (
                                  <>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                      <div className="bg-white p-3 rounded-lg border border-gray-100 space-y-1">
                                        <div className="text-[9px] font-bold text-gray-400 uppercase">Culture</div>
                                        <div className="flex items-center justify-between">
                                          <div className="text-lg font-bold text-emerald-600">{reviewResult.culturalAppropriateness.score}/10</div>
                                        </div>
                                        <p className="text-[10px] text-gray-500 leading-tight">{reviewResult.culturalAppropriateness.feedback}</p>
                                      </div>
                                      <div className="bg-white p-3 rounded-lg border border-gray-100 space-y-1">
                                        <div className="text-[9px] font-bold text-gray-400 uppercase">Grammar</div>
                                        <div className="flex items-center justify-between">
                                          <div className="text-lg font-bold text-blue-600">{reviewResult.grammarAndClarity.score}/10</div>
                                        </div>
                                        <p className="text-[10px] text-gray-500 leading-tight">{reviewResult.grammarAndClarity.feedback}</p>
                                      </div>
                                      <div className="bg-white p-3 rounded-lg border border-gray-100 space-y-1">
                                        <div className="text-[9px] font-bold text-gray-400 uppercase">Engagement</div>
                                        <div className="flex items-center justify-between">
                                          <div className="text-lg font-bold text-orange-600">{reviewResult.engagementPotential.score}/10</div>
                                        </div>
                                        <p className="text-[10px] text-gray-500 leading-tight">{reviewResult.engagementPotential.feedback}</p>
                                      </div>
                                    </div>
                                    <div className="bg-white p-3 rounded-lg border border-gray-100 space-y-2">
                                      <div className="text-[9px] font-bold text-gray-400 uppercase">Suggestions for Improvement</div>
                                      <ul className="space-y-1">
                                        {reviewResult.suggestions.map((s, i) => (
                                          <li key={i} className="text-[10px] text-gray-600 flex items-start gap-2">
                                            <span className="text-emerald-500 mt-0.5">•</span>
                                            {s}
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  </>
                                ) : (
                                  <div className="text-center py-4 text-sm text-gray-400">Failed to load review.</div>
                                )}
                              </div>
                            </motion.div>
                          )}

                          {mediaPreview && (
                            <div className="space-y-4">
                              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 flex items-center justify-between">
                                <div className="flex items-center gap-1">
                                  {mediaType === 'image' ? <ImageIcon size={10} /> : <VideoIcon size={10} />} Attached Media
                                </div>
                                {generatedImages.length > 1 && (
                                  <div className="text-emerald-600">
                                    {generatedImages.indexOf(mediaPreview) + 1} of {generatedImages.length}
                                  </div>
                                )}
                              </div>
                              
                              <div className="rounded-xl overflow-hidden border border-gray-100 bg-gray-50 relative group">
                                {mediaType === 'image' ? (
                                  <img 
                                    src={mediaPreview} 
                                    alt="Media" 
                                    className="w-full h-auto max-h-[500px] object-contain mx-auto transition-all duration-200" 
                                    style={{ filter: `brightness(${imageBrightness}%) contrast(${imageContrast}%)` }}
                                    referrerPolicy="no-referrer" 
                                  />
                                ) : (
                                  <video src={mediaPreview} controls className="w-full h-full bg-black" />
                                )}
                                <button 
                                  onClick={removeMedia}
                                  className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black"
                                >
                                  <X size={14} />
                                </button>
                              </div>

                              {mediaType === 'image' && (
                                <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-4">
                                  <div className="flex items-center justify-between">
                                    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 flex items-center gap-1">
                                      <Sliders size={10} /> Image Enhancements
                                    </div>
                                    <button 
                                      onClick={resetImageEdits}
                                      className="text-[10px] font-bold uppercase text-emerald-600 hover:text-emerald-700"
                                    >
                                      Reset
                                    </button>
                                  </div>
                                  
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between text-xs text-gray-500">
                                        <div className="flex items-center gap-1.5">
                                          <Sun size={12} /> Brightness
                                        </div>
                                        <span>{imageBrightness}%</span>
                                      </div>
                                      <input 
                                        type="range" 
                                        min="50" 
                                        max="150" 
                                        value={imageBrightness} 
                                        onChange={(e) => setImageBrightness(parseInt(e.target.value))}
                                        className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                                      />
                                    </div>
                                    
                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between text-xs text-gray-500">
                                        <div className="flex items-center gap-1.5">
                                          <Contrast size={12} /> Contrast
                                        </div>
                                        <span>{imageContrast}%</span>
                                      </div>
                                      <input 
                                        type="range" 
                                        min="50" 
                                        max="150" 
                                        value={imageContrast} 
                                        onChange={(e) => setImageContrast(parseInt(e.target.value))}
                                        className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                                      />
                                    </div>
                                  </div>

                                  <button
                                    onClick={upscaleImage}
                                    disabled={isUpscaling}
                                    className="w-full py-2.5 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-emerald-100 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                                  >
                                    {isUpscaling ? (
                                      <>
                                        <Loader2 className="animate-spin" size={14} />
                                        Upscaling to 4K...
                                      </>
                                    ) : (
                                      <>
                                        <Maximize2 size={14} />
                                        Upscale to 4K Quality
                                      </>
                                    )}
                                  </button>

                                  {/* AI Editing Tools */}
                                  <div className="pt-2 border-t border-gray-100">
                                    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 mb-3 flex items-center gap-1">
                                      <Zap size={10} /> Advanced AI Editing
                                    </div>
                                    <div className="grid grid-cols-3 gap-2 mb-4">
                                      {AI_IMAGE_EDITS.map((tool) => (
                                        <button
                                          key={tool.id}
                                          onClick={() => {
                                            setActiveEditType(activeEditType === tool.id ? null : tool.id);
                                            setEditPrompt('');
                                          }}
                                          className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
                                            activeEditType === tool.id 
                                              ? `${tool.bg} ${tool.borderColor} border-2` 
                                              : 'bg-white border-gray-100 hover:border-emerald-100 shadow-sm'
                                          }`}
                                        >
                                          <div className={`${tool.color} mb-1.5`}>{tool.icon}</div>
                                          <span className={`text-[9px] font-bold ${activeEditType === tool.id ? tool.color : 'text-gray-500'}`}>{tool.label}</span>
                                        </button>
                                      ))}
                                    </div>

                                    {activeEditType && (
                                      <motion.div 
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        className="space-y-3"
                                      >
                                        {activeEditType === 'style' && (
                                          <div className="flex flex-wrap gap-2 mb-1">
                                            {IMAGE_STYLES.map(style => (
                                              <button
                                                key={style.id}
                                                onClick={() => setEditPrompt(style.name)}
                                                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all ${
                                                  editPrompt === style.name 
                                                    ? 'bg-purple-100 border-purple-200 text-purple-700 shadow-sm' 
                                                    : 'bg-white border-gray-100 text-gray-500 hover:border-purple-200 hover:bg-gray-50'
                                                }`}
                                              >
                                                {style.icon} {style.name}
                                              </button>
                                            ))}
                                          </div>
                                        )}
                                        <div className="relative">
                                          <input 
                                            type="text"
                                            value={editPrompt}
                                            onChange={(e) => setEditPrompt(e.target.value)}
                                            placeholder={AI_IMAGE_EDITS.find(t => t.id === activeEditType)?.placeholder}
                                            className="w-full pl-3 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                                            onKeyDown={(e) => {
                                              if (e.key === 'Enter' && editPrompt.trim()) handleAIEdit();
                                            }}
                                          />
                                          <button 
                                            onClick={() => setActiveEditType(null)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                          >
                                            <X size={14} />
                                          </button>
                                        </div>
                                        <button
                                          onClick={handleAIEdit}
                                          disabled={isEditingImage || !editPrompt.trim()}
                                          className="w-full py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-emerald-100 font-mono"
                                        >
                                          {isEditingImage ? (
                                            <>
                                              <RefreshCw className="animate-spin" size={14} />
                                              AI is Processing...
                                            </>
                                          ) : (
                                            <>
                                              <Sparkles size={14} />
                                              Apply Magic Edit
                                            </>
                                          )}
                                        </button>
                                      </motion.div>
                                    )}
                                  </div>
                                </div>
                              )}

                              {generatedImages.length > 1 && (
                                <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                                  {generatedImages.map((img, i) => (
                                    <button
                                      key={i}
                                      onClick={() => setMediaPreview(img)}
                                      className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                                        mediaPreview === img ? 'border-emerald-500 scale-105 shadow-md' : 'border-transparent opacity-60 hover:opacity-100'
                                      }`}
                                    >
                                      <img src={img} alt={`Option ${i+1}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                      {mediaPreview === img && (
                                        <div className="absolute inset-0 bg-emerald-500/10 flex items-center justify-center">
                                          <Check size={16} className="text-emerald-600" />
                                        </div>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="space-y-2 pt-4 border-t border-gray-100">
                            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400 flex items-center gap-1">
                              <Hash size={10} /> Hashtags
                            </div>
                            <div className="text-sm font-medium text-emerald-600 tracking-wide">
                              {currentResult.hashtags}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ) : error ? (
                    <div className="bg-red-50 border border-red-100 rounded-2xl p-8 text-center space-y-4">
                      <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
                        <AlertCircle size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-red-900">Oops! Something went wrong</h3>
                        <p className="text-sm text-red-700">{error}</p>
                      </div>
                      <button
                        onClick={() => generateContent()}
                        className="bg-red-600 text-white px-6 py-2 rounded-xl text-sm font-semibold hover:bg-red-700 transition-all"
                      >
                        Try Again
                      </button>
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl p-12 shadow-sm border border-dashed border-gray-200 flex flex-col items-center justify-center text-center space-y-4 h-full min-h-[400px]">
                      <div className="w-16 h-16 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center">
                        <Layout size={32} />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-gray-400">Babu bayani tukunna</h3>
                        <p className="text-sm text-gray-400 max-w-[240px] mx-auto">
                          Rubuta abinda kake so ko ka zaba daga cikin "Inspiration" domin fara samar da post.
                        </p>
                      </div>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          ) : activeTab === 'library' ? (
            <motion.div 
              key="library-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-black/5">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Media Library</h2>
                    <p className="text-gray-500 text-sm">Manage your uploaded and generated media</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="p-3 bg-emerald-600 text-white rounded-2xl hover:bg-emerald-700 transition-all cursor-pointer flex items-center gap-2 text-sm font-bold shadow-lg shadow-emerald-100">
                      <Upload size={18} />
                      Upload New
                      <input type="file" className="hidden" accept="image/*,video/*" onChange={handleMediaUpload} />
                    </label>
                  </div>
                </div>

                {mediaLibrary.length === 0 ? (
                  <div className="text-center py-20 bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                    <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                      <ImageIcon size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">Your library is empty</h3>
                    <p className="text-gray-500 text-sm max-w-xs mx-auto">
                      Upload files or generate AI images and videos to see them here.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {mediaLibrary.map((item) => (
                      <motion.div
                        key={item.id}
                        layoutId={item.id}
                        className="group relative aspect-square rounded-2xl overflow-hidden border border-gray-100 bg-gray-50 shadow-sm hover:shadow-md transition-all"
                      >
                        {item.type === 'image' ? (
                          <img src={item.url} alt={item.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-900">
                            <VideoIcon size={32} className="text-white/50" />
                            <video src={item.url} className="absolute inset-0 w-full h-full object-cover opacity-60" />
                          </div>
                        )}
                        
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3 p-4">
                          <div className="flex gap-2 w-full">
                            {item.type === 'image' && (
                              <button
                                onClick={() => {
                                  setMediaPreview(item.url);
                                  setMediaType('image');
                                  setMediaFile(null);
                                  setGeneratedImages([]);
                                  setActiveTab('generate');
                                  setActiveEditType('style'); // Auto-target style as hint
                                }}
                                className="flex-1 py-2 bg-purple-500 text-white rounded-xl text-[10px] font-bold hover:bg-purple-600 transition-all shadow-sm flex items-center justify-center gap-1"
                              >
                                <Palette size={10} /> AI Edit
                              </button>
                            )}
                            <button
                              onClick={() => selectFromLibrary(item)}
                              className="flex-1 py-2 bg-white text-emerald-700 rounded-xl text-xs font-bold hover:bg-emerald-50 transition-all"
                            >
                              Use
                            </button>
                          </div>
                          <div className="flex gap-2 w-full">
                            <button
                              onClick={() => {
                                const link = document.createElement('a');
                                link.href = item.url;
                                link.download = item.name;
                                link.click();
                              }}
                              className="flex-1 py-2 bg-white/20 text-white rounded-xl text-xs font-bold hover:bg-white/30 transition-all backdrop-blur-md text-[10px]"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => deleteFromLibrary(item.id)}
                              className="p-2 bg-red-500/20 text-red-200 rounded-xl hover:bg-red-500/40 transition-all backdrop-blur-md"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                        
                        <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
                          <p className="text-[10px] text-white font-medium truncate">{item.name}</p>
                          <p className="text-[8px] text-white/60 uppercase tracking-widest">{item.type}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ) : activeTab === 'trending' ? (
            <motion.div
              key="trending-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2 w-2 rounded-full bg-red-600 animate-ping" />
                    <span className="text-[10px] font-black text-red-600 uppercase tracking-[0.3em]">Operational Pulse: ACTIVE</span>
                  </div>
                  <h2 className="text-4xl font-black text-gray-900 dark:text-white uppercase tracking-tighter flex items-center gap-4">
                    <div className="w-14 h-14 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-600/20">
                      <Newspaper size={28} />
                    </div>
                    Intelligence Feed
                  </h2>
                  <p className="text-sm font-medium text-gray-500 dark:text-zinc-400 max-w-xl leading-relaxed">
                    Aggregating high-velocity signals from West African networks and global news cycles. Targeted intel for precise content deployment.
                  </p>
                </div>
                
                <div className="flex items-center gap-2 p-1.5 bg-gray-100 dark:bg-zinc-800 rounded-2xl border border-black/5 dark:border-white/5 shadow-inner">
                  <button 
                    onClick={() => fetchTrendingNews()} 
                    className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${!isFetchingNews ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-white shadow-sm border border-black/5 dark:border-white/5' : 'text-gray-400'}`}
                  >
                    SYNC NOW
                  </button>
                  <div className="w-px h-4 bg-gray-200 dark:bg-zinc-700 mx-1" />
                  <span className="px-4 py-2 text-gray-400 dark:text-zinc-500 text-[10px] font-black uppercase tracking-widest">
                    {newsItems.length} SIGNAL{newsItems.length !== 1 ? 'S' : ''}
                  </span>
                </div>
              </div>

              {isFetchingNews ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
                  {[1, 2, 3, 4, 5, 6].map(i => (
                    <div key={i} className="premium-card h-80 animate-pulse bg-gray-50/50 dark:bg-zinc-800/50 border-none relative overflow-hidden">
                       <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 dark:via-zinc-700/50 to-transparent animate-[shimmer_2s_infinite]" />
                    </div>
                  ))}
                </div>
              ) : newsItems.length === 0 ? (
                <div className="premium-card p-20 flex flex-col items-center justify-center text-center space-y-6">
                  <div className="w-20 h-20 bg-gray-100 dark:bg-zinc-800 rounded-[32px] flex items-center justify-center text-gray-400">
                    <HistoryIcon size={40} />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">Signals Jammed</h3>
                    <p className="text-sm text-gray-500 max-w-xs mx-auto">No trending signals detected in the current sector. Attempting recalibration.</p>
                  </div>
                  <button 
                    onClick={() => fetchTrendingNews()}
                    className="flex items-center gap-2 px-8 py-4 bg-emerald-600 text-white rounded-[20px] text-xs font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-emerald-500/20"
                  >
                    <RefreshCw size={16} /> Force Sync
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {newsItems.map((item, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, scale: 0.95, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="premium-card group relative overflow-hidden flex flex-col border-none shadow-xl hover:shadow-2xl hover:shadow-emerald-500/10"
                    >
                      <div className="absolute top-0 right-0 p-6 z-20">
                        <div className="bg-red-600 text-white text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full flex items-center gap-1.5 shadow-xl shadow-red-600/20 forced-dark">
                          <Flame size={12} fill="currentColor" /> {idx === 0 ? 'CRITICAL' : (item.category || 'SIGNAL')}
                        </div>
                      </div>

                      <div className="relative h-48 overflow-hidden bg-gray-100 dark:bg-zinc-800">
                         <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/80 via-transparent to-transparent opacity-60 z-10" />
                         <img 
                           src={`https://picsum.photos/seed/${idx + 100}/800/600`} 
                           alt={item.title} 
                           className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" 
                           referrerPolicy="no-referrer"
                         />
                         <div className="absolute bottom-4 left-4 z-20">
                            <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-lg text-[9px] font-black text-white uppercase tracking-widest border border-white/10">
                              {item.source || 'AUTHENTICATED SOURCE'}
                            </span>
                         </div>
                      </div>
                      
                      <div className="p-8 space-y-4 flex-1 flex flex-col">
                        <h3 className="text-lg font-black text-gray-900 dark:text-white leading-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          {item.title}
                        </h3>
                        
                        <p className="text-xs text-gray-500 dark:text-zinc-400 line-clamp-3 font-medium leading-relaxed">
                          {item.summary}
                        </p>
                        
                        <div className="mt-auto pt-6 flex items-center justify-between">
                          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                             <Clock size={12} /> {item.timestamp || 'RECENT'}
                          </span>
                          <div className="flex gap-2">
                            <a 
                              href={item.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="w-10 h-10 bg-gray-50 dark:bg-zinc-800 text-gray-400 dark:text-zinc-500 rounded-xl flex items-center justify-center hover:bg-emerald-50 hover:text-emerald-600 transition-all border border-black/5 dark:border-white/5"
                            >
                              <ExternalLink size={16} />
                            </a>
                            <button
                              onClick={() => {
                                setTopic(item.title);
                                setActiveTab('generate');
                              }}
                              className="flex items-center gap-2 px-5 py-2.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 dark:hover:text-white transition-all shadow-sm"
                            >
                              GENERATE
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="scheduled-tab"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold tracking-tight">Content Manager</h2>
                <div className="flex items-center bg-gray-100 p-1 rounded-xl">
                  <button 
                    onClick={() => setViewMode('list')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${viewMode === 'list' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    List
                  </button>
                  <button 
                    onClick={() => setViewMode('calendar')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${viewMode === 'calendar' ? 'bg-white text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                  >
                    Calendar
                  </button>
                </div>
              </div>

              {scheduledPosts.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Reach', value: `${(scheduledPosts.reduce((acc, p) => acc + (p.analytics?.reach || 0), 0) / 1000).toFixed(1)}k`, icon: <Users size={14} />, color: 'bg-blue-50 text-blue-700' },
                    { label: 'Total Likes', value: scheduledPosts.reduce((acc, p) => acc + (p.analytics?.likes || 0), 0), icon: <ThumbsUp size={14} />, color: 'bg-emerald-50 text-emerald-700' },
                    { label: 'Total Shares', value: scheduledPosts.reduce((acc, p) => acc + (p.analytics?.shares || 0), 0), icon: <Share2 size={14} />, color: 'bg-purple-50 text-purple-700' },
                    { label: 'Total Comments', value: scheduledPosts.reduce((acc, p) => acc + (p.analytics?.comments || 0), 0), icon: <MessageCircle size={14} />, color: 'bg-orange-50 text-orange-700' },
                  ].map((stat, i) => (
                    <div key={i} className="bg-white p-4 rounded-2xl border border-black/5 shadow-sm">
                      <div className={`w-8 h-8 ${stat.color} rounded-lg flex items-center justify-center mb-3`}>
                        {stat.icon}
                      </div>
                      <div className="text-xl font-bold">{stat.value}</div>
                      <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{stat.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {scheduledPosts.length === 0 ? (
                <div className="bg-white rounded-3xl p-16 text-center border border-black/5 shadow-sm">
                  <div className="w-20 h-20 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mx-auto mb-6">
                    <RefreshCw size={40} />
                  </div>
                  <h3 className="text-xl font-bold mb-2">No posts scheduled yet</h3>
                  <p className="text-gray-500 max-w-xs mx-auto text-sm">
                    Generate some content and use the "Schedule" button to plan your future posts.
                  </p>
                  <button 
                    onClick={() => setActiveTab('generate')}
                    className="mt-8 bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                  >
                    Start Generating
                  </button>
                </div>
              ) : viewMode === 'calendar' ? (
                <div className="bg-white rounded-3xl p-6 border border-black/5 shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-bold text-lg">
                      {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </h3>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setCurrentMonth(new Date())}
                        className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors border border-emerald-100"
                      >
                        Today
                      </button>
                      <button 
                        onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-400 hover:text-emerald-600"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button 
                        onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-400 hover:text-emerald-600"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-7 gap-px bg-gray-100 border border-gray-100 rounded-xl overflow-hidden">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                      <div key={day} className="bg-gray-50 py-2 text-center text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {day}
                      </div>
                    ))}
                    {getDaysInMonth(currentMonth).map((date, i) => {
                      const postsOnDay = date ? scheduledPosts.filter(p => isSameDay(new Date(p.scheduledAt), date)) : [];
                      return (
                        <div 
                          key={i} 
                          className={`min-h-[100px] bg-white p-2 transition-colors ${date ? 'hover:bg-emerald-50/30' : 'bg-gray-50/50'}`}
                        >
                          {date && (
                            <>
                              <div className={`text-xs font-bold mb-1 ${isSameDay(date, new Date()) ? 'text-emerald-600' : 'text-gray-400'}`}>
                                {date.getDate()}
                              </div>
                              <div className="space-y-1">
                                {postsOnDay.map(post => (
                                  <div 
                                    key={post.id}
                                    className="text-[8px] p-1 rounded bg-emerald-100 text-emerald-700 font-bold truncate cursor-pointer hover:bg-emerald-200 transition-colors"
                                    title={post.title}
                                  >
                                    {new Date(post.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} {post.title}
                                  </div>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {scheduledPosts.map((post) => (
                    <motion.div 
                      key={post.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-white rounded-2xl border border-black/5 shadow-sm overflow-hidden flex flex-col"
                    >
                      <div className="bg-gray-50 px-4 py-3 border-b border-black/5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex -space-x-1">
                            {post.platforms.map((p, i) => (
                              <div key={p + i} className="w-6 h-6 bg-white border border-black/5 text-emerald-700 rounded-md flex items-center justify-center shadow-sm" title={p}>
                                {p === 'Facebook' && <Facebook size={12} />}
                                {p === 'Instagram' && <Instagram size={12} />}
                                {p === 'TikTok' && <Music2 size={12} />}
                                {p === 'WhatsApp' && <MessageSquare size={12} />}
                                {p === 'All' && <Layout size={12} />}
                              </div>
                            ))}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                              {new Date(post.scheduledAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} at {new Date(post.scheduledAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <span className="text-[8px] font-bold text-emerald-600 uppercase tracking-widest">{post.language}</span>
                          </div>
                        </div>
                        <button 
                          onClick={() => deleteScheduledPost(post.id)}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="p-5 flex-grow space-y-3">
                        <h4 className="font-bold text-sm line-clamp-2">{post.title}</h4>
                        <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">{post.body}</p>
                        
                        {post.mediaUrl && (
                          <div className="mt-2 rounded-lg overflow-hidden border border-gray-100 h-32 bg-gray-50">
                            {post.mediaType === 'image' ? (
                              <img src={post.mediaUrl} alt="Scheduled Media" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-black/5">
                                <VideoIcon size={24} className="text-gray-400" />
                              </div>
                            )}
                          </div>
                        )}

                        {/* Analytics Placeholder */}
                        <div className="mt-4 pt-4 border-t border-gray-50">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                              <BarChart3 size={12} /> 
                              {post.status === 'published' ? 'Live Performance' : 'Projected Engagement'}
                            </div>
                            <div className="flex items-center gap-2">
                              {post.status === 'published' && (
                                <button 
                                  onClick={() => refreshAnalytics(post.id)}
                                  className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition-colors"
                                  title="Refresh Stats"
                                >
                                  <RefreshCw size={10} />
                                </button>
                              )}
                              <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-tighter ${
                                post.status === 'published' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
                              }`}>
                                {post.status}
                              </span>
                            </div>
                          </div>
                          <div className="grid grid-cols-4 gap-2">
                            <div className="bg-gray-50 p-2 rounded-lg text-center">
                              <div className="text-gray-400 mb-1 flex justify-center"><ThumbsUp size={10} /></div>
                              <div className="text-xs font-bold">{post.analytics?.likes || 0}</div>
                              <div className="text-[8px] text-gray-400 uppercase">Likes</div>
                            </div>
                            <div className="bg-gray-50 p-2 rounded-lg text-center">
                              <div className="text-gray-400 mb-1 flex justify-center"><MessageCircle size={10} /></div>
                              <div className="text-xs font-bold">{post.analytics?.comments || 0}</div>
                              <div className="text-[8px] text-gray-400 uppercase">Comments</div>
                            </div>
                            <div className="bg-gray-50 p-2 rounded-lg text-center">
                              <div className="text-gray-400 mb-1 flex justify-center"><Share2 size={10} /></div>
                              <div className="text-xs font-bold">{post.analytics?.shares || 0}</div>
                              <div className="text-[8px] text-gray-400 uppercase">Shares</div>
                            </div>
                            <div className="bg-gray-50 p-2 rounded-lg text-center">
                              <div className="text-gray-400 mb-1 flex justify-center"><Users size={10} /></div>
                              <div className="text-xs font-bold">{((post.analytics?.reach || 0) / 1000).toFixed(1)}k</div>
                              <div className="text-[8px] text-gray-400 uppercase">Reach</div>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="p-4 bg-gray-50/50 border-t border-black/5 flex gap-2">
                        <button 
                          onClick={() => togglePublishStatus(post.id, post.status)}
                          className={`flex-grow py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 border ${
                            post.status === 'published' 
                              ? 'bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50' 
                              : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          {post.status === 'published' ? 'Unpublish' : 'Publish Now'}
                        </button>
                        <button 
                          onClick={() => copyToClipboard(post)}
                          className="bg-white border border-gray-200 text-gray-700 py-2 px-4 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-gray-100 transition-all flex items-center justify-center gap-2"
                        >
                          <Copy size={12} />
                        </button>
                        <button 
                          onClick={() => deleteScheduledPost(post.id)}
                          className="bg-white border border-red-200 text-red-600 py-2 px-4 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-red-50 transition-all flex items-center justify-center gap-2"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="max-w-4xl mx-auto px-4 py-12 text-center border-t border-black/5 mt-12">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-widest">
          Naija Social Media Pro &bull; Built with Gemini AI
        </p>
      </footer>
      {/* Library Modal */}
      <AnimatePresence>
        {showLibraryModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">Media Library</h2>
                  <p className="text-xs text-gray-500">Select an asset for your post</p>
                </div>
                <button 
                  onClick={() => setShowLibraryModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-all"
                >
                  <X size={20} />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6">
                {mediaLibrary.length === 0 ? (
                  <div className="text-center py-12">
                    <Library size={48} className="mx-auto text-gray-200 mb-4" />
                    <p className="text-gray-500 font-medium">Your library is empty</p>
                    <button 
                      onClick={() => { setShowLibraryModal(false); setActiveTab('library'); }}
                      className="mt-4 text-emerald-600 font-bold text-sm hover:underline"
                    >
                      Go to Library to upload
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {mediaLibrary.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => {
                          setMediaPreview(item.url);
                          setMediaType(item.type);
                          setShowLibraryModal(false);
                        }}
                        className="group relative aspect-square rounded-2xl overflow-hidden border border-gray-100 hover:border-emerald-500 transition-all"
                      >
                        {item.type === 'image' ? (
                          <img src={item.url} alt={item.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <video src={item.url} className="w-full h-full object-cover" />
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                          <span className="text-white text-xs font-bold bg-emerald-600 px-3 py-1 rounded-full">Select</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Onboarding Tour */}
      <AnimatePresence>
        {showOnboarding && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[200] flex items-center justify-center p-6"
          >
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="bg-white w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl relative"
            >
              <div className="h-2 bg-emerald-100 w-full">
                <motion.div 
                  className="h-full bg-emerald-600"
                  initial={{ width: 0 }}
                  animate={{ width: `${((onboardingStep + 1) / ONBOARDING_STEPS.length) * 100}%` }}
                />
              </div>
              
              <div className="p-10">
                <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-6 text-emerald-600">
                  {onboardingStep === 0 && <Sparkles size={32} />}
                  {onboardingStep === 1 && <Layout size={32} />}
                  {onboardingStep === 2 && <TrendingUp size={32} />}
                  {onboardingStep === 3 && <Library size={32} />}
                  {onboardingStep === 4 && <Calendar size={32} />}
                  {onboardingStep === 5 && <PieChartIcon size={32} />}
                </div>
                
                <h2 className="text-2xl font-black text-gray-900 mb-3 leading-tight">
                  {ONBOARDING_STEPS[onboardingStep].title}
                </h2>
                <p className="text-gray-500 leading-relaxed mb-8">
                  {ONBOARDING_STEPS[onboardingStep].desc}
                </p>
                
                <div className="flex items-center justify-between">
                  <div className="flex gap-1">
                    {ONBOARDING_STEPS.map((_, i) => (
                      <div 
                        key={i} 
                        className={`h-1.5 rounded-full transition-all ${i === onboardingStep ? 'w-6 bg-emerald-600' : 'w-1.5 bg-gray-200'}`}
                      />
                    ))}
                  </div>
                  
                  <div className="flex gap-3">
                    {onboardingStep > 0 && (
                      <button 
                        onClick={() => setOnboardingStep(prev => prev - 1)}
                        className="px-6 py-3 rounded-2xl font-bold text-gray-500 hover:bg-gray-50 transition-all"
                      >
                        Back
                      </button>
                    )}
                    <button 
                      onClick={() => {
                        if (onboardingStep < ONBOARDING_STEPS.length - 1) {
                          setOnboardingStep(prev => prev + 1);
                        } else {
                          completeOnboarding();
                        }
                      }}
                      className="bg-emerald-600 text-white px-8 py-3 rounded-2xl font-bold shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all flex items-center gap-2"
                    >
                      {onboardingStep === ONBOARDING_STEPS.length - 1 ? 'Get Started' : 'Next'}
                      <ArrowRight size={18} />
                    </button>
                  </div>
                </div>
              </div>
              
              <button 
                onClick={completeOnboarding}
                className="absolute top-6 right-6 text-gray-400 hover:text-gray-600 transition-all"
              >
                <X size={24} />
              </button>
            </motion.div>
          </motion.div>
        )}
        {/* Share Modal */}
        {showShareModal && sharingPost && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              className="bg-white dark:bg-zinc-900 rounded-[32px] p-8 max-w-sm w-full shadow-2xl border border-black/5 dark:border-white/5 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 via-blue-500 to-purple-500" />
              
              <button 
                onClick={() => setShowShareModal(false)}
                className="absolute top-6 right-6 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors"
              >
                <X size={20} />
              </button>

              <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-6 text-emerald-600 dark:text-emerald-400">
                <Share2 size={32} />
              </div>
              
              <h3 className="text-2xl font-black text-gray-900 dark:text-white mb-2 tracking-tight uppercase">Spread the Signal</h3>
              <p className="text-gray-500 dark:text-zinc-400 text-xs mb-8 font-bold uppercase tracking-widest">Select your deployment channel</p>
              
              <div className="grid grid-cols-2 gap-3 mb-8">
                <button 
                  onClick={() => {
                    const text = encodeURIComponent(`${sharingPost.title}\n\n${sharingPost.body}\n\n${sharingPost.hashtags}`);
                    window.open(`https://wa.me/?text=${text}`, '_blank');
                  }}
                  className="flex flex-col items-center justify-center gap-3 p-4 bg-gray-50 dark:bg-white/5 rounded-2xl hover:bg-emerald-50 dark:hover:bg-emerald-500/10 border border-transparent hover:border-emerald-200 transition-all group"
                >
                  <div className="p-3 bg-white dark:bg-zinc-800 rounded-xl text-emerald-600 shadow-sm group-hover:scale-110 transition-transform">
                    <MessageCircle size={24} />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest dark:text-white">WhatsApp</span>
                </button>

                <button 
                  onClick={() => {
                    const text = encodeURIComponent(`${sharingPost.title}\n\n${sharingPost.body}\n\n${sharingPost.hashtags}`);
                    window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank');
                  }}
                  className="flex flex-col items-center justify-center gap-3 p-4 bg-gray-50 dark:bg-white/5 rounded-2xl hover:bg-blue-50 dark:hover:bg-blue-500/10 border border-transparent hover:border-blue-200 transition-all group"
                >
                  <div className="p-3 bg-white dark:bg-zinc-800 rounded-xl text-blue-500 shadow-sm group-hover:scale-110 transition-transform">
                    <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"></path>
                    </svg>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest dark:text-white">Twitter / X</span>
                </button>

                <button 
                  onClick={() => {
                    const url = encodeURIComponent(window.location.href);
                    window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank');
                  }}
                  className="flex flex-col items-center justify-center gap-3 p-4 bg-gray-50 dark:bg-white/5 rounded-2xl hover:bg-blue-50 dark:hover:bg-blue-500/10 border border-transparent hover:border-blue-200 transition-all group"
                >
                  <div className="p-3 bg-white dark:bg-zinc-800 rounded-xl text-blue-600 shadow-sm group-hover:scale-110 transition-transform">
                    <Facebook size={24} />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest dark:text-white">Facebook</span>
                </button>

                <button 
                  onClick={() => {
                    copyToClipboard(sharingPost);
                    setShowShareModal(false);
                  }}
                  className="flex flex-col items-center justify-center gap-3 p-4 bg-gray-50 dark:bg-white/5 rounded-2xl hover:bg-gray-100 dark:hover:bg-white/10 border border-transparent hover:border-gray-300 transition-all group"
                >
                  <div className="p-3 bg-white dark:bg-zinc-800 rounded-xl text-gray-600 shadow-sm group-hover:scale-110 transition-transform">
                    <Copy size={24} />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest dark:text-white">Copy Content</span>
                </button>
              </div>

              <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border border-black/5 dark:border-white/5">
                <div className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Internal Signal URL</div>
                <div className="flex items-center gap-2 overflow-hidden">
                  <Globe size={12} className="text-gray-400 shrink-0" />
                  <code className="text-[10px] text-gray-500 truncate font-mono">{window.location.href}</code>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
        {/* Confirmation Modal */}
        {confirmModal.isOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-[32px] p-8 max-w-sm w-full shadow-2xl border border-black/5"
            >
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 ${confirmModal.isDestructive ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'}`}>
                <AlertTriangle size={32} />
              </div>
              
              <h3 className="text-2xl font-bold text-gray-900 mb-2">{confirmModal.title}</h3>
              <p className="text-gray-500 text-sm mb-8 leading-relaxed">
                {confirmModal.message}
              </p>
              
              <div className="flex gap-3">
                <button 
                  onClick={() => {
                    if (confirmModal.onCancel) confirmModal.onCancel();
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                  }}
                  className="flex-1 py-4 rounded-2xl font-bold text-gray-500 bg-gray-100 hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmModal.onConfirm}
                  className={`flex-1 py-4 rounded-2xl font-bold text-white transition-all shadow-lg ${confirmModal.isDestructive ? 'bg-red-500 hover:bg-red-600 shadow-red-100' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100'}`}
                >
                  {confirmModal.confirmText}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
