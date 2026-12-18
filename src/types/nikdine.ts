export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  address: string;
  phone: string;
  hoursJson: string;
  whatsappPhoneId: string;
  whatsappVerified: boolean;
  aiSystemPrompt: string;
}

export interface TableItem {
  id: string;
  number: number;
  label: string;
  capacity: number;
  qrToken: string;
  status: string;
  scansCount: number;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  priceCents: number;
  dietaryTags: string;
  isAvailable: boolean;
  imageEmoji: string;
  viewCount: number;
  orderCount: number;
}

export interface Guest {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  preferences: string;
  allergies: string;
  usualPartySize: number;
  loyaltyPoints: number;
  stampsCount: number;
  referralCode: string;
  optInMarketing: boolean;
  lastVisitAt: string;
  visitCount: number;
}

export interface Booking {
  id: string;
  guestName: string;
  guestPhone: string;
  partySize: number;
  slotTime: string;
  status: string;
  depositCents: number;
  notes: string;
  source: string;
  table: TableItem | null;
}

export interface Order {
  id: string;
  type: string;
  status: string;
  paymentStatus: string;
  paymentLink: string | null;
  totalCents: number;
  itemsJson: string;
  notes: string;
  createdAt: string;
  table: TableItem | null;
}

export interface WaitlistEntry {
  id: string;
  guestName: string;
  guestPhone: string;
  partySize: number;
  position: number;
  estimatedWaitMin: number;
  status: string;
}

export interface Conversation {
  id: string;
  channel: string;
  guestName: string;
  guestPhone: string;
  status: string;
  resolvedByBot: boolean;
  medianLatencyMs: number;
  messagesJson: string;
  updatedAt: string;
}

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface Feedback {
  id: string;
  guestName: string;
  rating: number;
  sentiment: string;
  comment: string;
  routedTo: string;
  tags: string;
  createdAt: string;
}

export interface Campaign {
  id: string;
  title: string;
  type: string;
  status: string;
  copyText: string;
  socialPost: string;
  audienceCount: number;
  optInOnly: boolean;
}

export interface EventBooking {
  id: string;
  hostName: string;
  hostPhone: string;
  eventType: string;
  packageName: string;
  guestCount: number;
  eventDate: string;
  depositCents: number;
  totalCents: number;
  status: string;
  notes: string;
}

export interface IntegrationConfig {
  id: string;
  provider: string;
  enabled: boolean;
  configJson: string;
  lastSyncAt: string | null;
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: string;
  secret: string;
  active: boolean;
}

export interface OverviewData {
  restaurant: Restaurant;
  tables: TableItem[];
  menuItems: MenuItem[];
  guests: Guest[];
  bookings: Booking[];
  orders: Order[];
  waitlist: WaitlistEntry[];
  conversations: Conversation[];
  faqs: FaqEntry[];
  feedbacks: Feedback[];
  campaigns: Campaign[];
  eventBookings: EventBooking[];
  integrations: IntegrationConfig[];
  webhooks: WebhookEndpoint[];
}
