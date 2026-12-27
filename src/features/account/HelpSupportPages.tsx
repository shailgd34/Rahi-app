import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CreditCard,
  KeyRound,
  MessageSquare,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { AppHeader } from '@/components/navigation/AppHeader';
import { rahiService } from '@/services/mock/rahiService';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useUIStore } from '@/stores/useUIStore';
import { formatDateTime } from '@/utils/format';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Input';
import { SelectField } from '@/components/ui/Controls';
import { BottomSheet, ModalDialog } from '@/components/ui/Overlay';
import { SkeletonLoader } from '@/components/ui/Feedback';
import { cn } from '@/utils/cn';

type SupportTopicId = 'payment' | 'contact' | 'safety' | 'account';

interface HelpFaqItem {
  id: string;
  topic: SupportTopicId;
  q: string;
  a: string;
}

const HELP_TOPICS: Array<{
  id: SupportTopicId;
  title: string;
  subtitle: string;
  icon: typeof CreditCard;
  serviceCategory: 'payment' | 'verification' | 'safety' | 'account';
}> = [
  {
    id: 'payment',
    title: 'Payments',
    subtitle: 'UPI, wallet & refunds',
    icon: CreditCard,
    serviceCategory: 'payment',
  },
  {
    id: 'contact',
    title: 'Contact Access',
    subtitle: '₹9 unlock & calls',
    icon: KeyRound,
    serviceCategory: 'verification',
  },
  {
    id: 'safety',
    title: 'Safety',
    subtitle: 'Verification & reports',
    icon: ShieldCheck,
    serviceCategory: 'safety',
  },
  {
    id: 'account',
    title: 'My Account',
    subtitle: 'Profile & provider mode',
    icon: User,
    serviceCategory: 'account',
  },
];

const HELP_FAQS: HelpFaqItem[] = [
  {
    id: 'faq-unlock-fee',
    topic: 'contact',
    q: 'What does the ₹9 contact unlock include?',
    a: 'Paying ₹9 once unlocks the provider’s phone number, exact pickup or stay address, and direct in-app chat for that listing. You are never charged twice for the same listing.',
  },
  {
    id: 'faq-contact-history',
    topic: 'contact',
    q: 'Where can I view previously unlocked numbers?',
    a: 'Open Account and tap Contact History. Every Food, Travel, and Stay contact you unlocked stays saved there.',
  },
  {
    id: 'faq-wallet-add',
    topic: 'payment',
    q: 'How do I add money to Raahi Wallet?',
    a: 'Open Wallet from Account or Checkout, tap Add Money, choose an amount, and complete the simulated UPI or card flow. Added balance updates immediately.',
  },
  {
    id: 'faq-refund',
    topic: 'payment',
    q: 'How can I request a refund for an unlock payment?',
    a: 'Open Payments, select the transaction receipt, and tap Request Refund with a short reason so an admin can review it.',
  },
  {
    id: 'faq-verified',
    topic: 'safety',
    q: 'How are Rahi providers verified?',
    a: 'Providers upload photo ID and category-specific proofs under Provider Verification. Listings appear publicly once an admin approves them.',
  },
  {
    id: 'faq-report',
    topic: 'safety',
    q: 'What should I do if a listing or message seems suspicious?',
    a: 'Tap Report on the listing page or inside Chat Options to block the user and send a report for moderation review.',
  },
  {
    id: 'faq-switch-role',
    topic: 'account',
    q: 'How do I switch between customer and provider mode?',
    a: 'Open Account or the Side Menu and select Switch to Provider (or Become a Provider) without signing out.',
  },
  {
    id: 'faq-edit-profile',
    topic: 'account',
    q: 'Can I update my phone number or saved addresses?',
    a: 'Yes. Open Account -> View and edit profile for personal details, or Saved Addresses to manage Home and Work locations.',
  },
];

function SupportHeadsetSvg() {
  return (
    <svg
      width="72"
      height="72"
      viewBox="0 0 72 72"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="36" cy="36" r="32" fill="#FFFFFF" fillOpacity="0.82" />
      <path
        d="M21 36C21 27.7157 27.7157 21 36 21C44.2843 21 51 27.7157 51 36"
        stroke="#1E3A8A"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <rect x="17" y="34" width="7" height="14" rx="3.5" fill="#1E3A8A" />
      <rect x="48" y="34" width="7" height="14" rx="3.5" fill="#1E3A8A" />
      <path
        d="M51 47C51 51.4183 47.4183 55 43 55H37"
        stroke="#1E3A8A"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="36" cy="55" r="2.6" fill="#3B82F6" />
    </svg>
  );
}

function FaqAccordion({
  items,
  openId,
  onToggle,
}: {
  items: HelpFaqItem[];
  openId: string | null;
  onToggle: (id: string) => void;
}) {
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);

  return (
    <div className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => onToggle(item.id)}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              <span className="text-[15px] leading-[21px] font-medium text-[#111827]">
                {item.q}
              </span>
              <ChevronDown
                size={18}
                strokeWidth={1.75}
                className={cn(
                  'shrink-0 text-[#475569] transition-transform duration-200',
                  isOpen && 'rotate-180',
                )}
              />
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={reducedMotion ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={reducedMotion ? undefined : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <p className="px-4 pb-4 text-[14px] leading-[21px] font-normal text-[#475569]">
                    {item.a}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export function HelpSupportPage({
  exportSupportChatOpen = false,
  exportOpenFaqId = null,
}: {
  exportSupportChatOpen?: boolean;
  exportOpenFaqId?: string | null;
} = {}) {
  const location = useLocation();
  const basePrefix = location.pathname.startsWith('/provider') ? '/provider' : '/app';
  const currentUser = useAuthStore((s) => s.currentUser);
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [query, setQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(exportOpenFaqId);
  const [supportChatOpen, setSupportChatOpen] = useState(exportSupportChatOpen);
  const [chatCategory, setChatCategory] = useState<'payment' | 'safety' | 'verification' | 'account'>('payment');
  const [chatSubject, setChatSubject] = useState('');
  const [chatMessage, setChatMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const supportQuery = useQuery({
    queryKey: ['support-requests', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listSupportRequests(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const requestCount = (supportQuery.data ?? []).length;

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HELP_FAQS;
    return HELP_FAQS.filter(
      (item) => item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q),
    );
  }, [query]);

  const handleSubmitSupportChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || chatSubject.trim().length < 4 || chatMessage.trim().length < 8) return;
    setSubmitting(true);
    try {
      await rahiService.submitSupportRequest({
        userId: currentUser.id,
        userName: currentUser.name,
        subject: chatSubject.trim(),
        category: chatCategory,
        message: chatMessage.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ['support-requests', currentUser.id] });
      setSupportChatOpen(false);
      setChatSubject('');
      setChatMessage('');
      addToast({
        title: 'Support request sent',
        description: 'View it anytime under My Support Requests.',
        variant: 'success',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-full bg-[var(--rahi-canvas)] pb-12">
      <AppHeader variant="internal" title="Help & Support" />

      <div className="mx-auto max-w-2xl space-y-6 px-4 pt-5">
        {/* 2. Compact Light-Blue Mesh Gradient Help Banner */}
        <section
          aria-label="Search help"
          style={{
            backgroundColor: '#EEF4FF',
            backgroundImage: [
              'radial-gradient(circle at 90% 18%, rgba(147, 197, 253, 0.55) 0%, transparent 52%)',
              'radial-gradient(circle at 12% 84%, rgba(219, 234, 254, 0.72) 0%, transparent 56%)',
              'linear-gradient(135deg, #F5F9FF 0%, #E0ECFF 100%)',
            ].join(', '),
          }}
          className="rounded-[20px] p-4 shadow-[var(--rahi-shadow-card)] space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[22px] leading-[28px] font-bold tracking-[-0.015em] text-[#111827]">
                How can we help?
              </h2>
              <p className="mt-1 text-[14px] leading-[20px] text-[#475569]">
                Find answers or contact our team.
              </p>
            </div>
            <SupportHeadsetSvg />
          </div>

          <div className="relative">
            <Search
              size={18}
              strokeWidth={1.75}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#475569]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for help"
              aria-label="Search for help"
              className="h-12 w-full rounded-[12px] bg-white pl-10 pr-10 text-[15px] text-[#111827] placeholder:text-[#475569] shadow-[0_2px_8px_rgba(15,23,42,0.05)] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear help search"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#475569] hover:text-[#111827] cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </section>

        {/* 3. Two-Column Help Topics Tiles (No icon wrapper boxes) */}
        <section aria-label="Help topics" className="grid grid-cols-2 gap-3">
          {HELP_TOPICS.map((topic) => {
            const Icon = topic.icon;
            return (
              <Link
                key={topic.id}
                to={`${basePrefix}/account/support/topic/${topic.id}`}
                className="flex flex-col items-start rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] transition-shadow duration-200 hover:shadow-[var(--rahi-shadow-md)]"
              >
                <Icon size={27} strokeWidth={1.75} className="text-[#1E3A8A]" />
                <p className="mt-3 text-[15px] leading-[20px] font-semibold text-[#111827]">
                  {topic.title}
                </p>
                <p className="mt-0.5 text-[14px] leading-[20px] text-[#475569]">
                  {topic.subtitle}
                </p>
              </Link>
            );
          })}
        </section>

        {/* 4. Frequently Asked Questions Accordion (Collapsed by default) */}
        <section className="space-y-3">
          <h2 className="text-[18px] leading-[24px] font-bold text-[#111827]">
            Frequently Asked Questions
          </h2>

          {filteredFaqs.length === 0 ? (
            <div className="rounded-[16px] bg-white p-6 text-center shadow-[var(--rahi-shadow-card)] space-y-2">
              <p className="text-[15px] font-semibold text-[#111827]">No matching questions</p>
              <p className="text-[14px] text-[#475569]">
                Try a different search word or send us a message below.
              </p>
            </div>
          ) : (
            <FaqAccordion
              items={filteredFaqs}
              openId={openFaqId}
              onToggle={(id) => setOpenFaqId((prev) => (prev === id ? null : id))}
            />
          )}
        </section>

        {/* 5. Still Need Help? */}
        <section className="space-y-3">
          <h2 className="text-[18px] leading-[24px] font-bold text-[#111827]">
            Still need help?
          </h2>

          <div className="divide-y divide-[#E5E7EB] overflow-hidden rounded-[16px] bg-white shadow-[var(--rahi-shadow-card)]">
            <button
              type="button"
              onClick={() => setSupportChatOpen(true)}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <MessageSquare size={22} strokeWidth={1.75} className="shrink-0 text-[#1E3A8A]" />
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[#111827]">Chat with Support</p>
                  <p className="text-[14px] text-[#475569]">
                    Send a message to Rahi support (prototype)
                  </p>
                </div>
              </div>
              <ChevronRight size={18} className="shrink-0 text-[#475569]" />
            </button>

            <Link
              to={`${basePrefix}/account/support/requests`}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#F8FAFC] transition-colors"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <ClipboardList size={22} strokeWidth={1.75} className="shrink-0 text-[#111827]" />
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-[#111827]">My Support Requests</p>
                  <p className="text-[14px] text-[#475569]">
                    {requestCount > 0
                      ? `${requestCount} ${requestCount === 1 ? 'request' : 'requests'} submitted`
                      : 'View submitted questions and replies'}
                  </p>
                </div>
              </div>
              <ChevronRight size={18} className="shrink-0 text-[#475569]" />
            </Link>
          </div>
        </section>
      </div>

      {/* Prototype Chat with Support Sheet */}
      <BottomSheet
        open={supportChatOpen}
        onOpenChange={setSupportChatOpen}
        title="Chat with Support"
        description="Prototype mode logs your support message under My Support Requests."
      >
        <form onSubmit={(e) => void handleSubmitSupportChat(e)} className="space-y-4">
          <SelectField
            label="Topic"
            value={chatCategory}
            onValueChange={(v) => setChatCategory(v as typeof chatCategory)}
            options={[
              { value: 'payment', label: 'Payments' },
              { value: 'verification', label: 'Contact Access' },
              { value: 'safety', label: 'Safety' },
              { value: 'account', label: 'My Account' },
            ]}
          />
          <TextField
            label="Subject"
            value={chatSubject}
            onChange={(e) => setChatSubject(e.target.value)}
            placeholder="Briefly describe your question"
            required
          />
          <TextAreaField
            label="Message"
            value={chatMessage}
            onChange={(e) => setChatMessage(e.target.value)}
            placeholder="Share helpful details so our team can assist…"
          />
          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={submitting}
            disabled={chatSubject.trim().length < 4 || chatMessage.trim().length < 8}
            className="min-h-[52px]"
          >
            Send Support Message
          </Button>
        </form>
      </BottomSheet>
    </div>
  );
}

export function HelpTopicPage() {
  const { topicId } = useParams<{ topicId: SupportTopicId }>();
  const currentUser = useAuthStore((s) => s.currentUser);
  const addToast = useUIStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const topic = HELP_TOPICS.find((t) => t.id === topicId) ?? HELP_TOPICS[0]!;
  const topicFaqs = HELP_FAQS.filter((f) => f.topic === topic.id);

  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  return (
    <div className="min-h-full bg-[var(--rahi-canvas)] pb-12">
      <AppHeader variant="internal" title={topic.title} />

      <div className="mx-auto max-w-2xl space-y-6 px-4 pt-5">
        <div className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] flex items-center gap-3.5">
          <topic.icon size={26} strokeWidth={1.75} className="shrink-0 text-[#1E3A8A]" />
          <div>
            <p className="text-[16px] font-semibold text-[#111827]">{topic.title}</p>
            <p className="text-[14px] text-[#475569]">{topic.subtitle}</p>
          </div>
        </div>

        <section className="space-y-3">
          <h2 className="text-[18px] leading-[24px] font-bold text-[#111827]">
            Questions in {topic.title}
          </h2>
          <FaqAccordion
            items={topicFaqs}
            openId={openFaqId}
            onToggle={(id) => setOpenFaqId((prev) => (prev === id ? null : id))}
          />
        </section>

        <Button
          fullWidth
          size="lg"
          onClick={() => setComposeOpen(true)}
          className="min-h-[52px]"
        >
          Ask about {topic.title}
        </Button>
      </div>

      <ModalDialog
        open={composeOpen}
        onOpenChange={setComposeOpen}
        title={`Ask about ${topic.title}`}
      >
        <div className="space-y-4">
          <TextField
            label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={`Question related to ${topic.title.toLowerCase()}`}
          />
          <TextAreaField
            label="Message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your question…"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setComposeOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={subject.trim().length < 4 || message.trim().length < 8}
              onClick={async () => {
                if (!currentUser) return;
                await rahiService.submitSupportRequest({
                  userId: currentUser.id,
                  userName: currentUser.name,
                  subject: subject.trim(),
                  category: topic.serviceCategory,
                  message: message.trim(),
                });
                await queryClient.invalidateQueries({ queryKey: ['support-requests'] });
                setComposeOpen(false);
                setSubject('');
                setMessage('');
                addToast({ title: 'Support request submitted', variant: 'success' });
              }}
            >
              Submit
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}

export function SupportRequestsPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const language = usePreferencesStore((s) => s.language);

  const supportQuery = useQuery({
    queryKey: ['support-requests', currentUser?.id],
    queryFn: () => (currentUser ? rahiService.listSupportRequests(currentUser.id) : []),
    enabled: Boolean(currentUser),
  });

  const requests = supportQuery.data ?? [];

  return (
    <div className="min-h-full bg-[var(--rahi-canvas)] pb-12">
      <AppHeader variant="internal" title="My Support Requests" />

      <div className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
        {supportQuery.isLoading ? (
          <SkeletonLoader className="h-44 rounded-[16px]" />
        ) : requests.length === 0 ? (
          <div className="rounded-[16px] bg-white p-8 text-center shadow-[var(--rahi-shadow-card)] space-y-2">
            <ClipboardList size={28} strokeWidth={1.75} className="mx-auto text-[#475569]" />
            <h2 className="text-[16px] font-bold text-[#111827]">No support requests yet</h2>
            <p className="text-[14px] text-[#475569]">
              Messages sent to Rahi support appear here with status updates.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {requests.map((ticket) => (
              <li
                key={ticket.id}
                className="rounded-[16px] bg-white p-4 shadow-[var(--rahi-shadow-card)] space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[15px] font-semibold text-[#111827]">{ticket.subject}</p>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2.5 py-0.5 text-[14px] font-semibold capitalize',
                      ticket.status === 'resolved'
                        ? 'bg-[#ECFDF5] text-[#15803D]'
                        : 'bg-[#F5F6F8] text-[#475569]',
                    )}
                  >
                    {ticket.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-[14px] leading-[20px] text-[#475569]">{ticket.message}</p>
                {ticket.adminReply && (
                  <div className="rounded-[10px] bg-[#F5F6F8] px-3 py-2.5 text-[14px] leading-[19px] text-[#111827]">
                    <span className="font-semibold text-[#15803D]">Support reply: </span>
                    {ticket.adminReply}
                  </div>
                )}
                <p className="text-[14px] text-[#475569]">
                  {formatDateTime(ticket.updatedAt, 'dd MMM yyyy, h:mm a', language)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
