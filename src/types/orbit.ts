export type DashboardRoute =
  | 'overview'
  | 'card-studio'
  | 'profile'
  | 'analytics'
  | 'connections'
  | 'hardware'
  | 'settings';

export type CardFinishId = 'obsidian' | 'crimson' | 'titanium' | 'chrome';

export interface CardFinishSpec {
  id: CardFinishId;
  name: string;
  tag: string;
  baseColor: string;
  accentColor: string;
  textColor: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  description: string;
  swatch: string;
}

export interface ProfileLinkBlock {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  category: 'social' | 'work' | 'drop' | 'contact' | 'media';
  taps: number;
  enabled: boolean;
  pinned?: boolean;
}

export interface OrbitProfile {
  displayName: string;
  handle: string;
  tagline: string;
  role: string;
  location: string;
  bio: string;
  serial: string;
  wave: string;
  avatarInitials: string;
  accentColor: string;
  verified: boolean;
  showQrBack: boolean;
  showSerialFront: boolean;
  finish: CardFinishId;
  links: ProfileLinkBlock[];
}

export interface ConnectionLead {
  id: string;
  name: string;
  role: string;
  company: string;
  email: string;
  location: string;
  sourceCard: string;
  tappedAt: string;
  status: 'HOT' | 'NEW' | 'SAVED' | 'FOLLOW-UP';
  tags: string[];
  mutualTaps: number;
}

export interface HardwareCardUnit {
  id: string;
  label: string;
  serial: string;
  edition: string;
  finish: CardFinishId;
  status: 'ACTIVE' | 'LOCKED' | 'IN TRANSIT';
  batteryOrChip: string;
  totalTaps: number;
  lastLocation: string;
  lastSeen: string;
  nfcEnabled: boolean;
  qrFallback: boolean;
}

export interface GlobalCityNode {
  id: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  taps: number;
  share: number;
  delta: string;
  peakHour: string;
  topDevice: string;
}

export interface TapTimePoint {
  label: string;
  taps: number;
  unique: number;
  saves: number;
}

export interface GraphicsSettings {
  scanlines: boolean;
  highQuality3D: boolean;
  ambientOrbits: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
}
