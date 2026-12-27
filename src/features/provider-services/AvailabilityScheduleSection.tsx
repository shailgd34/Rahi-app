import type {
  AvailabilityFrequency,
  ServiceCategory,
  WeekdayCode,
} from '@/types/domain';
import { DatePicker } from '@/components/ui/DatePicker';
import { TextField } from '@/components/ui/Input';
import { cn } from '@/utils/cn';

const FREQUENCY_OPTIONS: Array<{ id: AvailabilityFrequency; label: string; simpleLabel: string }> = [
  { id: 'one_time', label: 'One-time', simpleLabel: 'Once' },
  { id: 'daily', label: 'Daily', simpleLabel: 'Daily' },
  { id: 'selected_days', label: 'Selected Days', simpleLabel: 'Custom Days' },
];

const WEEKDAYS: WeekdayCode[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface AvailabilityScheduleSectionProps {
  category: ServiceCategory;
  accentHex: string;
  frequency: AvailabilityFrequency;
  onFrequencyChange: (freq: AvailabilityFrequency) => void;
  date: string;
  onDateChange: (val: string) => void;
  daysOfWeek: WeekdayCode[];
  onDaysChange: (days: WeekdayCode[]) => void;
  fromTime: string;
  onFromTimeChange: (val: string) => void;
  untilTime?: string;
  onUntilTimeChange?: (val: string) => void;
  fromTimeLabel?: string;
  untilTimeLabel?: string;
  timeInputType?: 'text' | 'time';
  capacityLabel: string;
  capacityValue: string;
  onCapacityChange: (val: string) => void;
  capacityPlaceholder?: string;
  capacityMax?: number;
  simpleLabels?: boolean;
  hideCapacity?: boolean;
}

export function AvailabilityScheduleSection({
  category,
  accentHex,
  frequency,
  onFrequencyChange,
  date,
  onDateChange,
  daysOfWeek,
  onDaysChange,
  fromTime,
  onFromTimeChange,
  untilTime,
  onUntilTimeChange,
  fromTimeLabel = 'From time',
  untilTimeLabel = 'Until time',
  timeInputType = 'text',
  capacityLabel,
  capacityValue,
  onCapacityChange,
  capacityPlaceholder = '10',
  capacityMax,
  simpleLabels = false,
  hideCapacity = false,
}: AvailabilityScheduleSectionProps) {
  const toggleDay = (day: WeekdayCode) => {
    if (daysOfWeek.includes(day)) {
      const next = daysOfWeek.filter((d) => d !== day);
      if (next.length > 0) onDaysChange(next);
    } else {
      onDaysChange([...daysOfWeek, day]);
    }
  };

  return (
    <div className="space-y-4">
      {!hideCapacity && (
        <TextField
          label={capacityLabel}
          type="number"
          inputMode="numeric"
          min={1}
          max={capacityMax}
          value={capacityValue}
          onChange={(e) => onCapacityChange(e.target.value)}
          placeholder={capacityPlaceholder}
          className="bg-white text-[16px]"
        />
      )}

      <div className="space-y-2">
        <p className="text-[14px] font-medium text-[#111827] dark:text-slate-100">
          {simpleLabels ? 'Available dates or days' : 'Availability schedule'}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {FREQUENCY_OPTIONS.map((opt) => {
            const active = frequency === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onFrequencyChange(opt.id)}
                style={
                  active
                    ? {
                        borderColor: accentHex,
                        backgroundColor: '#EFF6FF',
                        color: accentHex,
                      }
                    : undefined
                }
                className={cn(
                  'min-h-[48px] rounded-[12px] border-[1.5px] px-2 text-[14px] font-semibold transition-colors cursor-pointer',
                  !active && 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#9CA3AF]',
                )}
              >
                {simpleLabels ? opt.simpleLabel : opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {frequency === 'selected_days' && (
        <div className="space-y-2">
          <p className="text-[13px] font-medium text-[#475569]">Select operating days</p>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((day) => {
              const selected = daysOfWeek.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleDay(day)}
                  style={
                    selected
                      ? {
                          borderColor: accentHex,
                          backgroundColor: `${accentHex}16`,
                          color: accentHex,
                        }
                      : undefined
                  }
                  className={cn(
                    'flex min-h-[38px] items-center justify-center rounded-[10px] border text-[12px] font-semibold transition-colors cursor-pointer',
                    !selected && 'border-[#E5E7EB] bg-[#F8FAFC] text-[#475569]',
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {frequency === 'one_time' && (
        <div className="grid grid-cols-1 gap-3">
          <DatePicker
            label="Date"
            value={date}
            onChange={onDateChange}
            category={category}
          />
        </div>
      )}

      <div className={cn('grid gap-3', onUntilTimeChange ? 'grid-cols-2' : 'grid-cols-1')}>
        <TextField
          label={fromTimeLabel}
          type={timeInputType}
          value={fromTime}
          onChange={(e) => onFromTimeChange(e.target.value)}
        />
        {onUntilTimeChange && untilTime !== undefined && (
          <TextField
            label={untilTimeLabel}
            type={timeInputType}
            value={untilTime}
            onChange={(e) => onUntilTimeChange(e.target.value)}
          />
        )}
      </div>
    </div>
  );
}
