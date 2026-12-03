import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  ArrowRightIcon,
  CheckCircleIcon,
  CrosshairIcon,
  MapPinPlusIcon,
  NavigationArrowIcon,
} from '@phosphor-icons/react';
import { formatPhoneDigits, useApp } from '../../store/app';
import { useNav, useParams, usePhoneMode } from '../context';
import { MapArt } from '../ui/MapArt';
import { Button, Chevrons, Floaty, Img3D, spring } from '../ui/primitives';
import { CountryFlag, MinimalInput, MinimalRegTopBar, type ProgressStepItem } from '../ui/RegistrationChrome';

export type RegStepId = 'name' | 'phone' | 'address-opt' | 'street' | 'area' | 'finish';

const ALL_STEPS: ProgressStepItem[] = [
  { id: 'name', label: 'Name' },
  { id: 'phone', label: 'Phone' },
  { id: 'address-opt', label: 'Delivery' },
  { id: 'street', label: 'Street' },
  { id: 'area', label: 'Area' },
  { id: 'finish', label: 'Finish' },
];

const SHORT_STEPS: ProgressStepItem[] = [
  { id: 'name', label: 'Name' },
  { id: 'phone', label: 'Phone' },
  { id: 'address-opt', label: 'Delivery' },
  { id: 'finish', label: 'Finish' },
];

const SAMPLE_PRESETS = {
  '+91': {
    street: 'Sec 16 B Dwarka',
    apartment: 'Flat no: 17',
    postalCode: '110078',
    city: 'New Delhi',
    state: 'New Delhi',
    country: 'India',
  },
  '+1': {
    street: '221B Green Street',
    apartment: 'Apt 4',
    postalCode: '11201',
    city: 'Brooklyn',
    state: 'NY',
    country: 'United States',
  },
} as const;

const slideVariants = {
  initial: (dir: number) => ({ x: dir > 0 ? 56 : -56, opacity: 0 }),
  animate: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -56 : 56, opacity: 0 }),
};
const stepEase = { duration: 0.26, ease: [0.32, 0.72, 0, 1] } as const;

export function CompleteProfileScreen() {
  const { back, reset } = useNav();
  const { preview } = usePhoneMode();
  const { step: initialStep } = useParams();
  const profile = useApp((s) => s.profile);
  const updateProfile = useApp((s) => s.updateProfile);
  const updateAddress = useApp((s) => s.updateAddress);
  const completeRegistration = useApp((s) => s.completeRegistration);
  const toast = useApp((s) => s.toast);

  const steps = useMemo(
    () => (profile.addDeliveryAddress ? ALL_STEPS : SHORT_STEPS),
    [profile.addDeliveryAddress],
  );

  const resolvedInitial: RegStepId = initialStep && steps.some((s) => s.id === initialStep)
    ? (initialStep as RegStepId)
    : 'name';

  const [[stepId, dir], setStepState] = useState<[RegStepId, number]>([resolvedInitial, 1]);
  const [locating, setLocating] = useState(false);
  const [done, setDone] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  const activeIndex = Math.max(
    0,
    steps.findIndex((s) => s.id === stepId),
  );

  const goTo = (nextId: RegStepId, direction?: number) => {
    const curIdx = steps.findIndex((s) => s.id === stepId);
    const nextIdx = steps.findIndex((s) => s.id === nextId);
    const computedDir = direction ?? (nextIdx >= curIdx ? 1 : -1);
    setStepState([nextId, computedDir]);
  };

  const handleBack = () => {
    if (activeIndex > 0) {
      goTo(steps[activeIndex - 1].id as RegStepId, -1);
    } else {
      back();
    }
  };

  const addr = profile.address;
  const fullName = `${profile.firstName.trim()} ${profile.lastName.trim()}`.trim();
  const phoneDigits = profile.phone.replace(/\D/g, '');

  const nameValid = profile.firstName.trim().length >= 2;
  const phoneValid = phoneDigits.length === 10;
  const streetValid = addr.street.trim().length >= 3;
  const areaValid =
    addr.postalCode.trim().length >= 4 &&
    addr.city.trim().length >= 2 &&
    addr.state.trim().length >= 2 &&
    addr.country.trim().length >= 2;
  const recipientValid = !profile.addDeliveryAddress || addr.recipientName.trim().length >= 2;

  const activeFill = useMemo(() => {
    switch (stepId) {
      case 'name': {
        let f = 0.2;
        if (profile.firstName.trim().length >= 2) f += 0.45;
        if (profile.lastName.trim().length >= 1) f += 0.35;
        return f;
      }
      case 'phone':
        return Math.max(0.2, phoneDigits.length / 10);
      case 'address-opt':
        return 0.55;
      case 'street':
        return streetValid ? (addr.apartment.trim() ? 1 : 0.78) : 0.25;
      case 'area': {
        const filled = [addr.postalCode, addr.city, addr.state, addr.country].filter((x) => x.trim().length >= 2).length;
        return Math.max(0.2, filled / 4);
      }
      case 'finish':
        return recipientValid ? 1 : 0.5;
    }
  }, [stepId, profile.firstName, profile.lastName, phoneDigits.length, streetValid, addr, recipientValid]);

  const accountHandle =
    profile.email ||
    `${profile.countryCode.replace('+', '')}${phoneDigits || '4155550132'}@phone.pluck.app`;

  const toggleCountry = () => {
    const nextCode = profile.countryCode === '+1' ? '+91' : '+1';
    updateProfile({
      countryCode: nextCode,
      phone: nextCode === '+91' ? '770 382 1998' : '415 555 0132',
    });
  };

  const autoLocate = () => {
    if (locating) return;
    setLocating(true);
    const preset = SAMPLE_PRESETS[profile.countryCode];
    window.setTimeout(() => {
      updateProfile({ addDeliveryAddress: true });
      updateAddress({
        ...preset,
        recipientName: addr.recipientName.trim() || fullName || 'Maya Collins',
      });
      setLocating(false);
      toast({
        title: 'Location pinned!',
        subtitle: `${preset.street}, ${preset.city}`,
        img: 'pin',
      });
    }, 450);
  };

  const handleComplete = () => {
    if (done) return;
    completeRegistration();
    toast({
      title: `Welcome, ${profile.firstName.trim() || 'friend'}!`,
      subtitle: '+50 Welcome Perks unlocked',
      img: 'party',
    });
    setDone(true);
  };

  useEffect(() => {
    if (!done || preview) return;
    if (canvas.current) {
      const shoot = confetti.create(canvas.current, { resize: true, useWorker: false });
      const colors = ['#1EBD58', '#C6F36B', '#FFB800', '#ffffff'];
      shoot({ particleCount: 95, spread: 72, startVelocity: 40, origin: { x: 0.5, y: 0.42 }, colors, scalar: 0.9 });
      const t2 = window.setTimeout(
        () => shoot({ particleCount: 55, spread: 100, origin: { x: 0.5, y: 0.36 }, colors, scalar: 0.8 }),
        300,
      );
      const navTimer = window.setTimeout(() => reset('home'), 2100);
      return () => {
        window.clearTimeout(t2);
        window.clearTimeout(navTimer);
        shoot.reset();
      };
    }
    const navTimer = window.setTimeout(() => reset('home'), 1800);
    return () => window.clearTimeout(navTimer);
  }, [done, preview, reset]);

  return (
    <div className="absolute inset-0 flex flex-col bg-canvas">
      <MinimalRegTopBar
        steps={steps}
        activeIndex={activeIndex}
        activeFill={activeFill}
        onBack={handleBack}
        onJumpStep={(idx) => goTo(steps[idx].id as RegStepId, -1)}
        onSkip={() => reset('home')}
      />

      <div className="no-scrollbar relative flex-1 overflow-x-hidden overflow-y-auto px-6 pb-[118px] pt-6">
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          {stepId === 'name' && (
            <motion.form
              key="name"
              custom={dir}
              variants={slideVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={stepEase}
              onSubmit={(e) => {
                e.preventDefault();
                if (nameValid) goTo('phone', 1);
              }}
              className="flex w-full flex-col"
            >
              <div className="grid size-14 place-items-center rounded-[20px] bg-brand-100">
                <Img3D name="wave" className="size-9" />
              </div>

              <h1 className="mt-6 font-display text-[30px] font-bold leading-[1.06] tracking-[-0.035em] text-ink">
                What’s your name?
              </h1>
              <p className="mt-2 text-[15px] font-medium leading-relaxed text-ink-2">
                So your rider knows who to hand the basket to.
              </p>

              <div className="mt-8 flex flex-col gap-4">
                <MinimalInput
                  label="First name"
                  placeholder="Sandeep"
                  value={profile.firstName}
                  valid={nameValid}
                  autoComplete="given-name"
                  onChange={(e) => updateProfile({ firstName: e.target.value })}
                />
                <MinimalInput
                  label="Last name"
                  optional
                  placeholder="Sharma"
                  value={profile.lastName}
                  valid={profile.lastName.trim().length >= 1}
                  autoComplete="family-name"
                  onChange={(e) => updateProfile({ lastName: e.target.value })}
                />
              </div>

              <div className="h-4" />
            </motion.form>
          )}

          {stepId === 'phone' && (
            <motion.form
              key="phone"
              custom={dir}
              variants={slideVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={stepEase}
              onSubmit={(e) => {
                e.preventDefault();
                if (phoneValid) goTo('address-opt', 1);
              }}
              className="flex w-full flex-col"
            >
              <div className="grid size-14 place-items-center rounded-[20px] bg-p-sky">
                <Img3D name="phone" className="size-9" />
              </div>

              <h1 className="mt-6 font-display text-[30px] font-bold leading-[1.06] tracking-[-0.035em] text-ink">
                Confirm your phone
              </h1>
              <p className="mt-2 text-[15px] font-medium leading-relaxed text-ink-2">
                We’ll only text delivery updates — never spam.
              </p>

              <div className="mt-8">
                <label htmlFor="reg-min-phone" className="mb-2 block px-1 text-[12.5px] font-bold text-ink-2">
                  Phone number
                </label>
                <div className="flex h-[62px] items-center rounded-[20px] bg-white pr-4 ring-1 ring-inset ring-line transition-all duration-200 focus-within:ring-2 focus-within:ring-brand-500 focus-within:shadow-[0_12px_28px_-14px_rgba(30,189,88,.4)]">
                  <button
                    type="button"
                    onClick={toggleCountry}
                    aria-label="Switch country code"
                    className="flex h-full items-center gap-2 border-r border-line pl-4 pr-3.5 text-[15px] font-extrabold text-ink transition-colors hover:bg-canvas/60"
                  >
                    <CountryFlag code={profile.countryCode} />
                    <span className="tabular-nums">{profile.countryCode}</span>
                  </button>
                  <input
                    id="reg-min-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={profile.phone}
                    onChange={(e) => updateProfile({ phone: formatPhoneDigits(e.target.value) })}
                    placeholder="000 000 0000"
                    className="h-full min-w-0 flex-1 bg-transparent px-4 text-[18px] font-bold tracking-[0.03em] text-ink outline-none placeholder:font-medium placeholder:text-ink/25"
                  />
                  <AnimatePresence>
                    {phoneValid && (
                      <motion.span
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        transition={spring}
                        className="grid size-5 shrink-0 place-items-center rounded-full bg-brand-500 text-white"
                      >
                        <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden>
                          <path
                            d="M2.5 6.2l2.3 2.3 4.7-5"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>

                <p className="mt-3.5 inline-flex items-center gap-1.5 px-1 text-[12.5px] font-semibold text-muted">
                  <CheckCircleIcon size={14} weight="fill" className="text-brand-500" />
                  Linked to <span className="font-bold text-ink-2">{accountHandle}</span>
                </p>
              </div>

              <div className="h-4" />
            </motion.form>
          )}

          {stepId === 'address-opt' && (
            <motion.div
              key="address-opt"
              custom={dir}
              variants={slideVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={stepEase}
              className="flex w-full flex-col"
            >
              <Floaty amp={5} dur={3.6} className="w-fit">
                <div className="grid size-16 place-items-center rounded-[22px] bg-p-mint">
                  <Img3D name="house" className="size-11" />
                </div>
              </Floaty>

              <h1 className="mt-6 font-display text-[30px] font-bold leading-[1.06] tracking-[-0.035em] text-ink">
                Add a delivery address?
              </h1>
              <p className="mt-2 text-[15px] font-medium leading-relaxed text-ink-2">
                Save your doorstep now for one-tap 20-minute checkout.
              </p>

              <div className="mt-8 flex flex-col gap-3">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    updateProfile({ addDeliveryAddress: true });
                    setStepState(['street', 1]);
                  }}
                  className="group flex items-center gap-3.5 rounded-[24px] bg-white p-4 text-left ring-2 ring-inset ring-brand-500 shadow-[0_14px_28px_-16px_rgba(30,189,88,.45)]"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-[15px] bg-brand-100 text-brand-700">
                    <MapPinPlusIcon size={22} weight="fill" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-extrabold text-ink">Yes, add my address</span>
                    <span className="mt-0.5 block text-[12.5px] font-semibold text-brand-700">
                      Fastest 20-min checkout
                    </span>
                  </span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-500 text-white transition-transform group-hover:translate-x-0.5">
                    <ArrowRightIcon size={16} weight="bold" />
                  </span>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    updateProfile({ addDeliveryAddress: false });
                    setStepState(['finish', 1]);
                  }}
                  className="flex items-center justify-between rounded-[22px] bg-white/80 px-5 py-4 text-left ring-1 ring-inset ring-line transition-colors hover:bg-white"
                >
                  <span>
                    <span className="block text-[15px] font-bold text-ink">Skip for now</span>
                    <span className="block text-[12.5px] font-medium text-muted">
                      You can add one anytime later
                    </span>
                  </span>
                  <ArrowRightIcon size={17} weight="bold" className="text-muted" />
                </motion.button>
              </div>
            </motion.div>
          )}

          {stepId === 'street' && (
            <motion.form
              key="street"
              custom={dir}
              variants={slideVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={stepEase}
              onSubmit={(e) => {
                e.preventDefault();
                if (streetValid) goTo('area', 1);
              }}
              className="flex w-full flex-col"
            >
              <div className="relative h-[112px] overflow-hidden rounded-[24px] bg-white ring-1 ring-inset ring-line">
                <MapArt idPrefix="min-street">
                  <g transform="translate(188 286)">
                    <motion.circle
                      r="26"
                      fill="#1EBD58"
                      animate={{ scale: [0.85, 1.35, 0.85], opacity: [0.28, 0.08, 0.28] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    />
                    <motion.g
                      animate={locating ? { y: [-8, 0, -5, 0] } : { y: [0, -3, 0] }}
                      transition={{ duration: locating ? 0.45 : 2.6, repeat: Infinity }}
                    >
                      <circle r="13" fill="#1EBD58" stroke="#fff" strokeWidth="4" />
                    </motion.g>
                  </g>
                </MapArt>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={autoLocate}
                  className="glass absolute bottom-2.5 right-2.5 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-extrabold text-ink"
                >
                  {locating ? (
                    <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}>
                      <CrosshairIcon size={14} weight="bold" className="text-brand-600" />
                    </motion.span>
                  ) : (
                    <NavigationArrowIcon size={13} weight="fill" className="text-brand-600" />
                  )}
                  {locating ? 'Locating…' : 'Use current location'}
                </motion.button>
              </div>

              <h1 className="mt-5 font-display text-[29px] font-bold leading-[1.06] tracking-[-0.035em] text-ink">
                Where should we deliver?
              </h1>
              <p className="mt-1.5 text-[14.5px] font-medium leading-relaxed text-ink-2">
                Enter your street address and optional apartment.
              </p>

              <div className="mt-6 flex flex-col gap-3.5">
                <MinimalInput
                  label="Street address"
                  placeholder="Sec 16 B Dwarka"
                  value={addr.street}
                  valid={streetValid}
                  autoComplete="street-address"
                  onChange={(e) => updateAddress({ street: e.target.value })}
                />
                <MinimalInput
                  label="Apartment / Suite"
                  optional
                  placeholder="Flat no: 17"
                  value={addr.apartment}
                  valid={addr.apartment.trim().length > 0}
                  autoComplete="address-line2"
                  onChange={(e) => updateAddress({ apartment: e.target.value })}
                />
              </div>

              <div className="h-4" />
            </motion.form>
          )}

          {stepId === 'area' && (
            <motion.form
              key="area"
              custom={dir}
              variants={slideVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={stepEase}
              onSubmit={(e) => {
                e.preventDefault();
                if (areaValid) goTo('finish', 1);
              }}
              className="flex w-full flex-col"
            >
              <div className="grid size-14 place-items-center rounded-[20px] bg-p-lime">
                <Img3D name="store" className="size-9" />
              </div>

              <h1 className="mt-6 font-display text-[30px] font-bold leading-[1.06] tracking-[-0.035em] text-ink">
                Confirm your area
              </h1>
              <p className="mt-2 text-[15px] font-medium leading-relaxed text-ink-2">
                Postal code and city help route your express rider.
              </p>

              <div className="mt-8 flex flex-col gap-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <MinimalInput
                    label="Postal code"
                    inputMode="numeric"
                    placeholder="110078"
                    value={addr.postalCode}
                    valid={addr.postalCode.trim().length >= 4}
                    autoComplete="postal-code"
                    onChange={(e) => updateAddress({ postalCode: e.target.value })}
                  />
                  <MinimalInput
                    label="City"
                    placeholder="New Delhi"
                    value={addr.city}
                    valid={addr.city.trim().length >= 2}
                    autoComplete="address-level2"
                    onChange={(e) => updateAddress({ city: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <MinimalInput
                    label="State"
                    placeholder="New Delhi"
                    value={addr.state}
                    valid={addr.state.trim().length >= 2}
                    autoComplete="address-level1"
                    onChange={(e) => updateAddress({ state: e.target.value })}
                  />
                  <MinimalInput
                    label="Country"
                    placeholder="India"
                    value={addr.country}
                    valid={addr.country.trim().length >= 2}
                    autoComplete="country-name"
                    onChange={(e) => updateAddress({ country: e.target.value })}
                  />
                </div>

                <AnimatePresence>
                  {addr.postalCode.trim().length >= 4 && (
                    <motion.p
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-1 inline-flex items-center gap-1.5 px-1 text-[12.5px] font-bold text-brand-700"
                    >
                      <CheckCircleIcon size={14} weight="fill" className="text-brand-500" />
                      20-minute express delivery zone active
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <div className="h-4" />
            </motion.form>
          )}

          {stepId === 'finish' && (
            <motion.form
              key="finish"
              custom={dir}
              variants={slideVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={stepEase}
              onSubmit={(e) => {
                e.preventDefault();
                if (recipientValid) handleComplete();
              }}
              className="flex w-full flex-col"
            >
              <Floaty amp={5} dur={3.4} className="w-fit">
                <div className="grid size-14 place-items-center rounded-[20px] bg-brand-100">
                  <Img3D name="party" className="size-9" />
                </div>
              </Floaty>

              {profile.addDeliveryAddress ? (
                <>
                  <h1 className="mt-6 font-display text-[30px] font-bold leading-[1.06] tracking-[-0.035em] text-ink">
                    Who’s receiving?
                  </h1>
                  <p className="mt-2 text-[15px] font-medium leading-relaxed text-ink-2">
                    Final step — confirm the name for <span className="font-bold text-ink">{addr.street || 'your doorstep'}</span>.
                  </p>

                  <div className="mt-8">
                    <MinimalInput
                      label="Recipient name"
                      placeholder="Sandeep"
                      value={addr.recipientName}
                      valid={addr.recipientName.trim().length >= 2}
                      autoComplete="name"
                      labelAction={
                        fullName && addr.recipientName.trim() !== fullName ? (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            onClick={() => updateAddress({ recipientName: fullName })}
                            className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[11.5px] font-extrabold text-brand-800"
                          >
                            Same as {profile.firstName.trim() || 'me'}
                          </motion.button>
                        ) : null
                      }
                      onChange={(e) => updateAddress({ recipientName: e.target.value })}
                    />
                  </div>
                </>
              ) : (
                <>
                  <h1 className="mt-6 font-display text-[30px] font-bold leading-[1.06] tracking-[-0.035em] text-ink">
                    All set, {profile.firstName.trim() || 'friend'}!
                  </h1>
                  <p className="mt-2 text-[15px] font-medium leading-relaxed text-ink-2">
                    Your profile is verified. Tap below to unlock +50 Welcome Perks.
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      updateProfile({ addDeliveryAddress: true });
                      setStepState(['street', -1]);
                    }}
                    className="mt-6 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[13px] font-bold text-brand-700 ring-1 ring-inset ring-line"
                  >
                    <MapPinPlusIcon size={15} weight="bold" />
                    Add a delivery address instead
                  </button>
                </>
              )}

              {/* Quiet single summary line */}
              <div className="mt-6 flex items-center gap-2.5 rounded-[18px] bg-white/80 px-4 py-3 text-[13px] font-semibold text-ink-2 ring-1 ring-inset ring-line">
                <CheckCircleIcon size={16} weight="fill" className="shrink-0 text-brand-500" />
                <span className="truncate">
                  {fullName || 'New shopper'} · {profile.countryCode} {profile.phone}
                  {profile.addDeliveryAddress && addr.city ? ` · ${addr.city}` : ''}
                </span>
              </div>

              <div className="h-4" />
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      {/* Pinned minimal bottom CTA */}
      {stepId !== 'address-opt' && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-canvas via-canvas/95 to-transparent px-6 pb-[36px] pt-8">
          <div className="pointer-events-auto">
            {stepId === 'name' && (
              <Button className="w-full" disabled={!nameValid} onClick={() => goTo('phone', 1)}>
                Continue
                <ArrowRightIcon weight="bold" size={18} />
              </Button>
            )}
            {stepId === 'phone' && (
              <Button className="w-full" disabled={!phoneValid} onClick={() => goTo('address-opt', 1)}>
                Continue
                <ArrowRightIcon weight="bold" size={18} />
              </Button>
            )}
            {stepId === 'street' && (
              <Button className="w-full" disabled={!streetValid} onClick={() => goTo('area', 1)}>
                Continue
                <ArrowRightIcon weight="bold" size={18} />
              </Button>
            )}
            {stepId === 'area' && (
              <Button className="w-full" disabled={!areaValid} onClick={() => goTo('finish', 1)}>
                Continue
                <ArrowRightIcon weight="bold" size={18} />
              </Button>
            )}
            {stepId === 'finish' && (
              <Button className="w-full justify-between! pl-6! pr-2!" disabled={!recipientValid} onClick={handleComplete}>
                <span>Complete Registration</span>
                <span className="flex h-10 items-center rounded-[14px] bg-brand-700/60 px-3.5">
                  <Chevrons />
                </span>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Confetti + Celebration overlay */}
      <AnimatePresence>
        {done && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-40 grid place-items-center bg-white/90 px-8 backdrop-blur-lg"
          >
            <canvas ref={canvas} className="pointer-events-none absolute inset-0 size-full" />
            <div className="relative flex flex-col items-center text-center">
              <Floaty amp={8} dur={3}>
                <motion.div
                  initial={{ scale: 0, rotate: -16 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 15 }}
                  className="grid size-24 place-items-center rounded-[30px] bg-brand-500 shadow-[0_20px_40px_-14px_rgba(30,189,88,.75)]"
                >
                  <Img3D name="partying" className="size-16" />
                </motion.div>
              </Floaty>
              <motion.h2
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14 }}
                className="mt-5 font-display text-[28px] font-bold leading-tight tracking-[-0.03em] text-ink"
              >
                Welcome, {profile.firstName.trim() || 'friend'}!
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24 }}
                className="mt-1.5 text-[14.5px] font-semibold text-ink-2"
              >
                Registration complete · <span className="font-extrabold text-brand-600">+50 Perks</span> unlocked
              </motion.p>
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.36 }}
                className="mt-6"
              >
                <Button onClick={() => reset('home')} size="md">
                  Start shopping
                  <Chevrons />
                </Button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
