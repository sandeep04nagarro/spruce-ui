import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CaretLeftIcon, CheckIcon } from '@phosphor-icons/react';
import { cn } from '../../lib/utils';
import { Rolling, spring } from './primitives';

export interface ProgressStepItem {
  id: string;
  label: string;
}

export function MinimalRegTopBar({
  steps,
  activeIndex,
  activeFill,
  onBack,
  onJumpStep,
  onSkip,
}: {
  steps: ProgressStepItem[];
  activeIndex: number;
  /** 0..1 fill inside the currently active segment */
  activeFill: number;
  onBack: () => void;
  onJumpStep: (index: number) => void;
  onSkip: () => void;
}) {
  const current = steps[activeIndex];

  return (
    <div className="sticky top-0 z-30 bg-canvas/90 px-5 pb-3 pt-[54px] backdrop-blur-md">
      <div className="flex h-10 items-center justify-between">
        <motion.button
          type="button"
          aria-label="Back"
          whileTap={{ scale: 0.88 }}
          onClick={onBack}
          className="grid size-10 place-items-center rounded-full bg-white text-ink shadow-[0_4px_14px_-6px_rgba(14,26,19,.18)]"
        >
          <CaretLeftIcon size={18} weight="bold" />
        </motion.button>

        <div className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-bold text-ink-2 shadow-[0_4px_14px_-8px_rgba(14,26,19,.14)]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={current.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.16 }}
              className="text-ink"
            >
              {current.label}
            </motion.span>
          </AnimatePresence>
          <span className="text-ink/25">·</span>
          <span className="tabular-nums text-muted">
            <Rolling value={activeIndex + 1} className="font-extrabold text-brand-600" />/{steps.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onSkip}
          className="px-2 py-1.5 text-[13px] font-bold text-muted transition-colors hover:text-ink"
        >
          Skip
        </button>
      </div>

      {/* Interactive segmented progress bar */}
      <div className="mt-4 flex items-center gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={activeIndex + 1}>
        {steps.map((step, i) => {
          const done = i < activeIndex;
          const active = i === activeIndex;
          const clickable = done;

          return (
            <motion.button
              key={step.id}
              type="button"
              layout
              disabled={!clickable}
              aria-label={`${step.label} (step ${i + 1})`}
              whileTap={clickable ? { scale: 0.96 } : undefined}
              onClick={() => clickable && onJumpStep(i)}
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className={cn(
                'group relative h-[7px] overflow-hidden rounded-full transition-colors',
                active ? 'flex-[2.4] bg-brand-100' : 'flex-1',
                done && 'cursor-pointer bg-brand-500 hover:h-[9px]',
                !done && !active && 'cursor-default bg-ink/[0.08]',
              )}
            >
              {active && (
                <motion.span
                  className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#1EBD58_0%,#43C975_70%,#C6F36B_100%)]"
                  initial={false}
                  animate={{ width: `${Math.max(14, Math.round(activeFill * 100))}%` }}
                  transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

interface MinimalInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string;
  valid?: boolean;
  optional?: boolean;
  labelAction?: ReactNode;
  containerClassName?: string;
}

export function MinimalInput({
  label,
  valid,
  optional,
  labelAction,
  containerClassName,
  className,
  id,
  ...rest
}: MinimalInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className={containerClassName}>
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <label htmlFor={inputId} className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink-2">
          <span>{label}</span>
          {optional && <span className="text-[11px] font-semibold text-muted">(optional)</span>}
        </label>
        {labelAction}
      </div>
      <div className="flex h-[58px] items-center rounded-[20px] bg-white px-4 ring-1 ring-inset ring-line transition-all duration-200 focus-within:ring-2 focus-within:ring-brand-500 focus-within:shadow-[0_12px_28px_-14px_rgba(30,189,88,.4)]">
        <input
          id={inputId}
          className={cn(
            'h-full min-w-0 flex-1 bg-transparent text-[17px] font-bold tracking-[-0.01em] text-ink outline-none placeholder:font-medium placeholder:text-ink/25',
            className,
          )}
          {...rest}
        />
        <AnimatePresence>
          {valid && (
            <motion.span
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={spring}
              className="ml-2 grid size-5 shrink-0 place-items-center rounded-full bg-brand-500 text-white"
            >
              <CheckIcon size={11} weight="bold" />
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function CountryFlag({ code }: { code: '+1' | '+91' }) {
  if (code === '+91') {
    return (
      <svg width="20" height="14" viewBox="0 0 20 14" className="shrink-0 rounded-[3px] ring-1 ring-black/10" aria-hidden>
        <rect width="20" height="4.67" fill="#FF9933" />
        <rect y="4.67" width="20" height="4.67" fill="#FFFFFF" />
        <rect y="9.33" width="20" height="4.67" fill="#138808" />
        <circle cx="10" cy="7" r="1.6" fill="none" stroke="#000080" strokeWidth="0.9" />
      </svg>
    );
  }
  return (
    <svg width="20" height="14" viewBox="0 0 20 14" className="shrink-0 rounded-[3px] ring-1 ring-black/10" aria-hidden>
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} y={i * 2} width="20" height="1" fill="#E0414B" />
      ))}
      <rect y="1" width="20" height="1" fill="#fff" />
      <rect width="9" height="7.5" fill="#2F4B9A" />
    </svg>
  );
}
