import { useEffect, useMemo, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ServiceCategory } from '@/types/domain';
import { SERVICE_THEMES } from '@/features/discovery/serviceTheme';
import { usePreferencesStore } from '@/stores/usePreferencesStore';
import { useMobileFrame } from '@/layouts/MobileFrameContext';
import { isFigmaExportActive } from '@/stores/exportSupport';
import { cn } from '@/utils/cn';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export interface DatePickerProps {
  /** YYYY-MM-DD value */
  value: string;
  onChange: (nextDate: string) => void;
  /** Optional range mode support */
  mode?: 'single' | 'range';
  rangeEndValue?: string;
  onRangeChange?: (start: string, end: string) => void;
  title?: string;
  label?: string;
  placeholder?: string;
  ariaLabel?: string;
  category?: ServiceCategory;
  accentHex?: string;
  disablePast?: boolean;
  minDate?: string;
  maxDate?: string;
  /** Date format string shown in trigger (e.g. 'dd/MM/yyyy') */
  displayFormat?: string;
  /** Show Today/Tomorrow shortcuts in modal header */
  showShortcuts?: boolean;
  /** Optional explicit [minYear, maxYear] range for year picker */
  yearRange?: [number, number];
  /** Optional list of YYYY-MM-DD dates with active listings (subtle availability dot) */
  availableDates?: string[];
  /** Optional list of YYYY-MM-DD dates explicitly unavailable */
  unavailableDates?: string[];
  allowClear?: boolean;
  triggerClassName?: string;
  error?: string;
}

function safeParseDate(iso?: string): Date | null {
  if (!iso) return null;
  try {
    const parsed = parseISO(iso);
    return Number.isNaN(parsed.getTime()) ? null : startOfDay(parsed);
  } catch {
    return null;
  }
}

export function DatePicker({
  value,
  onChange,
  mode = 'single',
  rangeEndValue = '',
  onRangeChange,
  title = 'Select date',
  label,
  placeholder = 'Select date',
  ariaLabel,
  category,
  accentHex,
  disablePast = true,
  minDate,
  maxDate,
  displayFormat = 'dd MMM yyyy',
  showShortcuts = true,
  yearRange,
  availableDates,
  unavailableDates,
  allowClear = false,
  triggerClassName,
  error,
}: DatePickerProps) {
  const { isPhoneFrame, portalContainer } = useMobileFrame();
  const reducedMotion = usePreferencesStore((s) => s.accessibility.reducedMotion);

  const resolvedAccent =
    accentHex ?? (category ? SERVICE_THEMES[category].primaryHex : '#1E3A8A');

  const [open, setOpen] = useState(false);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [monthDirection, setMonthDirection] = useState<1 | -1>(1);

  const today = useMemo(() => startOfDay(new Date()), []);
  const tomorrow = useMemo(() => addDays(today, 1), [today]);

  const [draftStart, setDraftStart] = useState<string>(value);
  const [draftEnd, setDraftEnd] = useState<string>(rangeEndValue);
  const [viewMonth, setViewMonth] = useState<Date>(
    () => safeParseDate(value) ?? today,
  );

  // Preserve previous confirmed date and reset uncommitted drafts whenever reopened
  useEffect(() => {
    if (open) {
      setDraftStart(value);
      setDraftEnd(rangeEndValue);
      setViewMonth(startOfMonth(safeParseDate(value) ?? today));
      setMonthPickerOpen(false);
    }
  }, [open, value, rangeEndValue, today]);

  const minBound = useMemo(() => {
    const explicitMin = safeParseDate(minDate);
    if (disablePast) {
      if (explicitMin && isAfter(explicitMin, today)) return explicitMin;
      return today;
    }
    return explicitMin;
  }, [minDate, disablePast, today]);

  const maxBound = useMemo(() => safeParseDate(maxDate), [maxDate]);
  const availableSet = useMemo(() => new Set(availableDates ?? []), [availableDates]);
  const unavailableSet = useMemo(() => new Set(unavailableDates ?? []), [unavailableDates]);

  const draftStartDate = safeParseDate(draftStart);
  const draftEndDate = safeParseDate(draftEnd);

  const isDateDisabled = (day: Date): boolean => {
    const iso = format(day, 'yyyy-MM-dd');
    if (minBound && isBefore(day, minBound)) return true;
    if (maxBound && isAfter(day, maxBound)) return true;
    if (unavailableSet.has(iso)) return true;
    return false;
  };

  const monthDays = useMemo(() => {
    const monthStart = startOfMonth(viewMonth);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const monthEnd = endOfMonth(viewMonth);
    const totalDays = eachDayOfInterval({ start: gridStart, end: monthEnd });
    // Pad tail to full 7-column rows (35 or 42 cells) for rock-solid alignment
    const remainder = totalDays.length % 7;
    if (remainder === 0) return totalDays;
    const padCount = 7 - remainder;
    const tail = Array.from({ length: padCount }, (_, i) => addDays(monthEnd, i + 1));
    return [...totalDays, ...tail];
  }, [viewMonth]);

  const handleSelectDay = (day: Date) => {
    if (isDateDisabled(day)) return;
    const iso = format(day, 'yyyy-MM-dd');

    if (mode === 'range') {
      if (!draftStart || (draftStart && draftEnd)) {
        setDraftStart(iso);
        setDraftEnd('');
      } else if (draftStartDate && isBefore(day, draftStartDate)) {
        setDraftStart(iso);
        setDraftEnd(draftStart);
      } else {
        setDraftEnd(iso);
      }
      return;
    }

    setDraftStart(iso);
    if (!isSameMonth(day, viewMonth)) {
      setViewMonth(startOfMonth(day));
    }
  };

  const handleShortcut = (day: Date) => {
    if (isDateDisabled(day)) return;
    const iso = format(day, 'yyyy-MM-dd');
    setDraftStart(iso);
    if (mode === 'range') setDraftEnd('');
    setViewMonth(startOfMonth(day));
    setMonthPickerOpen(false);
  };

  const handleConfirm = () => {
    if (mode === 'range' && onRangeChange) {
      onRangeChange(draftStart, draftEnd || draftStart);
    } else {
      onChange(draftStart);
    }
    setOpen(false);
  };

  const changeMonth = (delta: 1 | -1) => {
    setMonthDirection(delta);
    setViewMonth((m) => (delta > 0 ? addMonths(m, 1) : subMonths(m, 1)));
  };

  const parsedConfirmed = safeParseDate(value);
  const parsedConfirmedEnd = safeParseDate(rangeEndValue);
  const displayTriggerText = parsedConfirmed
    ? mode === 'range' && parsedConfirmedEnd && !isSameDay(parsedConfirmed, parsedConfirmedEnd)
      ? `${format(parsedConfirmed, 'dd MMM')} – ${format(parsedConfirmedEnd, 'dd MMM yyyy')}`
      : format(parsedConfirmed, displayFormat)
    : placeholder;

  const formattedDraftTile = draftStartDate
    ? mode === 'range' && draftEndDate && !isSameDay(draftStartDate, draftEndDate)
      ? `${format(draftStartDate, 'dd MMM')} – ${format(draftEndDate, 'dd MMM yyyy')}`
      : format(draftStartDate, displayFormat === 'dd/MM/yyyy' ? 'dd/MM/yyyy' : 'EEE, dd MMM yyyy')
    : 'No date selected';

  const canGoPrevMonth =
    !minBound ||
    isAfter(startOfMonth(viewMonth), startOfMonth(minBound));

  const yearOptions = useMemo(() => {
    if (yearRange) {
      const [minY, maxY] = yearRange;
      const list: number[] = [];
      for (let y = maxY; y >= minY; y -= 1) {
        list.push(y);
      }
      return list;
    }
    const baseYear = today.getFullYear();
    return [baseYear, baseYear + 1, baseYear + 2];
  }, [today, yearRange]);

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <span className="text-[14px] font-medium text-[#111827] dark:text-[#F8FAFC]">
          {label}
        </span>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={ariaLabel ?? label ?? title}
          className={cn(
            'flex h-11 flex-1 items-center gap-2 rounded-[10px] bg-[#F5F6F8] px-3 text-left text-[14px] font-medium text-[#111827] transition-colors hover:bg-[#EBEEF3] focus:outline-none focus:ring-2 dark:bg-[#1E293B] dark:text-[#F8FAFC] cursor-pointer',
            !parsedConfirmed && 'text-[#475569] dark:text-[#94A3B8]',
            triggerClassName,
          )}
          style={{ '--tw-ring-color': resolvedAccent } as React.CSSProperties}
        >
          <Calendar size={20} strokeWidth={1.75} className="shrink-0 text-[#475569] dark:text-[#94A3B8]" />
          <span className="min-w-0 flex-1 truncate">{displayTriggerText}</span>
        </button>

        {allowClear && value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              if (mode === 'range' && onRangeChange) onRangeChange('', '');
            }}
            aria-label="Clear selected date"
            className="inline-flex h-11 shrink-0 items-center rounded-[10px] bg-[#F5F6F8] px-3 text-[14px] font-medium text-[#475569] hover:text-[#111827] cursor-pointer dark:bg-[#1E293B] dark:text-[#CBD5E1]"
          >
            Any date
          </button>
        )}
      </div>

      {error && (
        <span role="alert" className="text-[14px] font-medium text-[#B91C1C]">
          {error}
        </span>
      )}

      {/* Smooth Bottom Sheet Custom Calendar */}
      <DialogPrimitive.Root open={open} modal={!isFigmaExportActive()} onOpenChange={setOpen}>
        <AnimatePresence>
          {open && (
            <DialogPrimitive.Portal container={portalContainer ?? undefined} forceMount>
              <DialogPrimitive.Overlay asChild>
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reducedMotion ? undefined : { opacity: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2 }}
                  className="fixed inset-0 z-[60] bg-slate-950/50 backdrop-blur-[2px]"
                />
              </DialogPrimitive.Overlay>

              <DialogPrimitive.Content
                asChild
                onOpenAutoFocus={(e) => {
                  if (isFigmaExportActive()) e.preventDefault();
                }}
              >
                <motion.div
                  aria-label={title}
                  initial={reducedMotion ? false : { y: '100%' }}
                  animate={{ y: 0 }}
                  exit={reducedMotion ? undefined : { y: '100%' }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
                  }
                  className="fixed inset-x-0 bottom-0 z-[60] mx-auto flex max-h-[88dvh] max-w-md flex-col overflow-hidden rounded-t-[24px] bg-white text-[#111827] shadow-[0_-10px_34px_rgba(15,23,42,0.16)] focus:outline-none dark:bg-[#1E293B] dark:text-[#F8FAFC]"
                >
                  <DialogPrimitive.Description className="sr-only">
                    Choose a date from the calendar and press Confirm Date to apply.
                  </DialogPrimitive.Description>

                  {/* Drag Handle + Header */}
                  <div className="px-4 pt-3 pb-2">
                    <div
                      aria-hidden="true"
                      className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#CBD5E1] dark:bg-[#475569]"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <DialogPrimitive.Title className="text-[20px] leading-[26px] font-semibold tracking-[-0.01em] text-[#111827] dark:text-[#F8FAFC]">
                        {title}
                      </DialogPrimitive.Title>
                      <DialogPrimitive.Close
                        aria-label="Close calendar"
                        className="inline-flex h-11 w-11 -mr-2 items-center justify-center rounded-full text-[#111827] hover:bg-[#F5F6F8] dark:text-[#F8FAFC] dark:hover:bg-[#334155] cursor-pointer"
                      >
                        <X size={20} strokeWidth={2} />
                      </DialogPrimitive.Close>
                    </div>
                  </div>

                  {/* Scrollable Calendar Body */}
                  <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-4">
                    {/* Compact Tinted Selected Date Tile + Quick Shortcuts */}
                    <div className="flex items-center justify-between gap-2.5">
                      <div
                        style={{ backgroundColor: `${resolvedAccent}14` }}
                        className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[12px] px-3.5 py-2.5"
                      >
                        <Calendar
                          size={18}
                          strokeWidth={1.75}
                          style={{ color: resolvedAccent }}
                          className="shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-[#475569] dark:text-[#CBD5E1]">
                            Selected date
                          </p>
                          <p
                            className="truncate text-[14px] font-semibold"
                            style={{ color: resolvedAccent }}
                          >
                            {formattedDraftTile}
                          </p>
                        </div>
                      </div>

                      {showShortcuts && (
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDateDisabled(today)}
                            onClick={() => handleShortcut(today)}
                            style={
                              draftStartDate && isSameDay(draftStartDate, today)
                                ? { backgroundColor: `${resolvedAccent}18`, color: resolvedAccent }
                                : undefined
                            }
                            className={cn(
                              'inline-flex min-h-[38px] items-center rounded-[10px] px-3 text-[14px] font-semibold transition-colors active:scale-95 cursor-pointer',
                              !(draftStartDate && isSameDay(draftStartDate, today)) &&
                                'bg-[#F5F6F8] text-[#111827] hover:bg-[#EBEEF3] dark:bg-[#0F172A] dark:text-[#F8FAFC]',
                            )}
                          >
                            Today
                          </button>
                          <button
                            type="button"
                            disabled={isDateDisabled(tomorrow)}
                            onClick={() => handleShortcut(tomorrow)}
                            style={
                              draftStartDate && isSameDay(draftStartDate, tomorrow)
                                ? { backgroundColor: `${resolvedAccent}18`, color: resolvedAccent }
                                : undefined
                            }
                            className={cn(
                              'inline-flex min-h-[38px] items-center rounded-[10px] px-3 text-[14px] font-semibold transition-colors active:scale-95 cursor-pointer',
                              !(draftStartDate && isSameDay(draftStartDate, tomorrow)) &&
                                'bg-[#F5F6F8] text-[#111827] hover:bg-[#EBEEF3] dark:bg-[#0F172A] dark:text-[#F8FAFC]',
                            )}
                          >
                            Tomorrow
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Month & Year Navigation Bar */}
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => setMonthPickerOpen((v) => !v)}
                        aria-expanded={monthPickerOpen}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-[10px] px-2 text-[17px] leading-[22px] font-semibold text-[#111827] hover:bg-[#F5F6F8] dark:text-[#F8FAFC] dark:hover:bg-[#334155] cursor-pointer"
                      >
                        <span>{format(viewMonth, 'MMMM yyyy')}</span>
                        <ChevronDown
                          size={18}
                          strokeWidth={2}
                          className={cn(
                            'transition-transform text-[#475569] dark:text-[#CBD5E1]',
                            monthPickerOpen && 'rotate-180',
                          )}
                        />
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!canGoPrevMonth}
                          aria-label="Previous month"
                          onClick={() => changeMonth(-1)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#111827] hover:bg-[#F5F6F8] disabled:opacity-35 disabled:cursor-not-allowed dark:text-[#F8FAFC] dark:hover:bg-[#334155] cursor-pointer"
                        >
                          <ChevronLeft size={20} strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          aria-label="Next month"
                          onClick={() => changeMonth(1)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#111827] hover:bg-[#F5F6F8] dark:text-[#F8FAFC] dark:hover:bg-[#334155] cursor-pointer"
                        >
                          <ChevronRight size={20} strokeWidth={2} />
                        </button>
                      </div>
                    </div>

                    {/* Month & Year Quick Selector OR 7-Column Calendar Grid */}
                    {monthPickerOpen ? (
                      <div className="space-y-4 rounded-[16px] bg-[#F8FAFC] p-3.5 dark:bg-[#0F172A]">
                        <div className="grid max-h-[132px] grid-cols-4 gap-2 overflow-y-auto pr-0.5">
                          {yearOptions.map((yr) => {
                            const activeYr = viewMonth.getFullYear() === yr;
                            return (
                              <button
                                key={yr}
                                type="button"
                                onClick={() =>
                                  setViewMonth((m) => new Date(yr, m.getMonth(), 1))
                                }
                                style={
                                  activeYr
                                    ? { backgroundColor: resolvedAccent, color: '#FFFFFF' }
                                    : undefined
                                }
                                className={cn(
                                  'min-h-[38px] flex-1 rounded-[10px] text-[14px] font-semibold cursor-pointer',
                                  !activeYr &&
                                    'bg-white text-[#111827] dark:bg-[#1E293B] dark:text-[#F8FAFC]',
                                )}
                              >
                                {yr}
                              </button>
                            );
                          })}
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          {MONTH_NAMES.map((mName, mIdx) => {
                            const activeMonth = viewMonth.getMonth() === mIdx;
                            return (
                              <button
                                key={mName}
                                type="button"
                                onClick={() => {
                                  setViewMonth((m) => new Date(m.getFullYear(), mIdx, 1));
                                  setMonthPickerOpen(false);
                                }}
                                style={
                                  activeMonth
                                    ? { backgroundColor: resolvedAccent, color: '#FFFFFF' }
                                    : undefined
                                }
                                className={cn(
                                  'min-h-[40px] rounded-[10px] text-[14px] font-medium cursor-pointer',
                                  !activeMonth &&
                                    'bg-white text-[#111827] hover:bg-[#EBEEF3] dark:bg-[#1E293B] dark:text-[#F8FAFC]',
                                )}
                              >
                                {mName}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {/* Weekday Header Row */}
                        <div className="grid grid-cols-7 text-center">
                          {WEEKDAYS.map((day) => (
                            <span
                              key={day}
                              className="py-1 text-[14px] font-medium text-[#475569] dark:text-[#94A3B8]"
                            >
                              {day}
                            </span>
                          ))}
                        </div>

                        {/* Animated Month Days Grid */}
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={format(viewMonth, 'yyyy-MM')}
                            initial={
                              reducedMotion
                                ? false
                                : { opacity: 0, x: monthDirection * 18 }
                            }
                            animate={{ opacity: 1, x: 0 }}
                            exit={
                              reducedMotion
                                ? undefined
                                : { opacity: 0, x: monthDirection * -18 }
                            }
                            transition={{
                              duration: reducedMotion ? 0 : 0.18,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            role="grid"
                            aria-label={format(viewMonth, 'MMMM yyyy')}
                            className="grid grid-cols-7 gap-y-1.5"
                          >
                            {monthDays.map((day) => {
                              const iso = format(day, 'yyyy-MM-dd');
                              const inMonth = isSameMonth(day, viewMonth);
                              const disabled = isDateDisabled(day);
                              const isTodayDate = isToday(day);
                              const isSelectedStart = Boolean(
                                draftStartDate && isSameDay(day, draftStartDate),
                              );
                              const isSelectedEnd = Boolean(
                                mode === 'range' &&
                                  draftEndDate &&
                                  isSameDay(day, draftEndDate),
                              );
                              const isSelected = isSelectedStart || isSelectedEnd;
                              const isInRange =
                                mode === 'range' &&
                                draftStartDate &&
                                draftEndDate &&
                                isAfter(day, draftStartDate) &&
                                isBefore(day, draftEndDate);
                              const hasListingsAvailable = availableSet.has(iso);

                              return (
                                <div
                                  key={iso}
                                  role="gridcell"
                                  className="relative flex items-center justify-center"
                                >
                                  {inMonth ? (
                                    <motion.button
                                      type="button"
                                      whileTap={
                                        reducedMotion || disabled ? undefined : { scale: 0.9 }
                                      }
                                      disabled={disabled}
                                      aria-label={format(day, 'EEEE, dd MMMM yyyy')}
                                      aria-current={isTodayDate ? 'date' : undefined}
                                      aria-pressed={isSelected}
                                      onClick={() => handleSelectDay(day)}
                                      style={
                                        isSelected
                                          ? { backgroundColor: resolvedAccent, color: '#FFFFFF' }
                                          : isInRange
                                            ? {
                                                backgroundColor: `${resolvedAccent}18`,
                                                color: resolvedAccent,
                                              }
                                            : isTodayDate
                                              ? { borderColor: resolvedAccent }
                                              : undefined
                                      }
                                      className={cn(
                                        'relative inline-flex h-11 w-11 flex-col items-center justify-center rounded-full text-[15px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2',
                                        disabled
                                          ? 'text-[#94A3B8] line-through cursor-not-allowed dark:text-[#374151]'
                                          : isSelected
                                            ? 'font-semibold shadow-xs cursor-pointer'
                                            : isTodayDate
                                              ? 'border-[1.5px] font-semibold text-[#111827] hover:bg-[#F5F6F8] cursor-pointer dark:text-[#F8FAFC]'
                                              : 'text-[#111827] hover:bg-[#F5F6F8] cursor-pointer dark:text-[#F8FAFC] dark:hover:bg-[#334155]',
                                      )}
                                    >
                                      <span>{format(day, 'd')}</span>
                                      {hasListingsAvailable && !disabled && (
                                        <span
                                          aria-hidden="true"
                                          style={{
                                            backgroundColor: isSelected
                                              ? '#FFFFFF'
                                              : resolvedAccent,
                                          }}
                                          className="mt-0.5 h-1 w-1 rounded-full"
                                        />
                                      )}
                                    </motion.button>
                                  ) : (
                                    <span className="inline-flex h-11 w-11" aria-hidden="true" />
                                  )}
                                </div>
                              );
                            })}
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    )}
                  </div>

                  {/* Sticky Bottom Confirm Date Button */}
                  <div
                    className={cn(
                      'shrink-0 border-t border-[#E5E7EB] bg-white px-4 pt-3 dark:border-[#334155] dark:bg-[#1E293B]',
                      isPhoneFrame ? 'pb-[36px]' : 'pb-3 safe-bottom',
                    )}
                  >
                    <button
                      type="button"
                      disabled={!draftStart}
                      onClick={handleConfirm}
                      style={{ backgroundColor: resolvedAccent }}
                      className="inline-flex min-h-[52px] w-full items-center justify-center rounded-[12px] px-4 text-[15px] font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-45 cursor-pointer"
                    >
                      Confirm Date
                    </button>
                  </div>
                </motion.div>
              </DialogPrimitive.Content>
            </DialogPrimitive.Portal>
          )}
        </AnimatePresence>
      </DialogPrimitive.Root>
    </div>
  );
}
