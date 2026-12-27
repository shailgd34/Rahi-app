import { format, isToday, isYesterday } from 'date-fns';
import type { Conversation, ServiceCategory } from '@/types/domain';

export function formatMessageDayLabel(iso: string): string {
  const date = new Date(iso);
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'dd MMM yyyy');
}

export function formatConversationTime(iso: string): string {
  const date = new Date(iso);
  if (isToday(date)) return format(date, 'h:mm a');
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'dd MMM');
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function getStarterPrompts(category: ServiceCategory): string[] {
  if (category === 'food') {
    return [
      'Is today’s batch still available?',
      'Can I pick it up in 30 minutes?',
      'Could you please make it less spicy?',
    ];
  }
  if (category === 'ride') {
    return [
      'Are seats still available for this trip?',
      'What is the exact pickup landmark?',
      'Is space available for 1 cabin bag?',
    ];
  }
  return [
    'Is the room still available to visit today?',
    'Are electricity and water included?',
    'What time works best to visit?',
  ];
}

export function generatePrototypeReply(conv: Conversation, customerText: string): string {
  const q = customerText.toLowerCase();
  if (conv.category === 'food') {
    if (q.includes('spicy') || q.includes('spice')) {
      return 'Sure, I will keep the spice mild and pack pickle separately.';
    }
    if (q.includes('pickup') || q.includes('deliver') || q.includes('time')) {
      return 'Yes, that timing works well. I will share the parcel packed hot.';
    }
    return `Yes, ${conv.listingTitle} is freshly prepared today. Let me know how many servings you need.`;
  }
  if (conv.category === 'ride') {
    if (q.includes('bag') || q.includes('luggage')) {
      return 'Yes, boot space has room for a cabin suitcase without any issue.';
    }
    if (q.includes('pickup') || q.includes('stop') || q.includes('landmark')) {
      return 'I will reach the main gate pickup spot 10 minutes before departure.';
    }
    return `Yes, seats are currently open for ${conv.listingTitle}. Shall I hold one for you?`;
  }
  if (q.includes('visit') || q.includes('see') || q.includes('time')) {
    return 'You can visit between 5:00 PM and 7:30 PM today. Message when you reach nearby.';
  }
  return `Thanks for reaching out about ${conv.listingTitle}. Feel free to ask about facilities or visit timing.`;
}

export const SAMPLE_CHAT_PHOTOS: Array<{ id: string; label: string; url: string }> = [
  { id: 'food-photo', label: 'Meal photo', url: '/assets/food/special-thali.webp' },
  { id: 'ride-photo', label: 'Vehicle & pickup', url: '/assets/rides/indore-bhopal-sedan.webp' },
  { id: 'stay-photo', label: 'Room interior', url: '/assets/stays/furnished-room.webp' },
];
