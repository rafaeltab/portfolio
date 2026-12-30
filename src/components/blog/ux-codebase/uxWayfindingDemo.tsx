"use client";

import { useEffect, useRef, useState } from "react";

type LayoutMode = "confusing" | "structured";
type ControlMode = "auto" | "free";

type StructuredPage =
  | "home"
  | "pricing"
  | "signup"
  | "login"
  | "dashboard"
  | "settings"
  | "invoices"
  | "projects";

type ConfusingPage =
  | "home"
  | "signup"
  | "login"
  | "overview"
  | "payments"
  | "account"
  | "tax-info";

interface StructuredAutoStep {
  page: StructuredPage;
  menuOpen: boolean;
  found: boolean;
  target: string | null;
  typing?: "email" | "password";
  emailTyped: boolean;
  passwordTyped: boolean;
  duration: number;
}

const DEMO_EMAIL = "rafael@example.com";
const DEMO_PASSWORD = "••••••••••";

const STRUCTURED_AUTO_STEPS: StructuredAutoStep[] = [
  {
    page: "home",
    menuOpen: false,
    found: false,
    target: "login",
    emailTyped: false,
    passwordTyped: false,
    duration: 1900,
  },
  {
    page: "login",
    menuOpen: false,
    found: false,
    target: "email-input",
    typing: "email",
    emailTyped: false,
    passwordTyped: false,
    duration: 1750,
  },
  {
    page: "login",
    menuOpen: false,
    found: false,
    target: "password-input",
    typing: "password",
    emailTyped: true,
    passwordTyped: false,
    duration: 1450,
  },
  {
    page: "login",
    menuOpen: false,
    found: false,
    target: "sign-in",
    emailTyped: true,
    passwordTyped: true,
    duration: 1800,
  },
  {
    page: "dashboard",
    menuOpen: false,
    found: false,
    target: "invoices",
    emailTyped: true,
    passwordTyped: true,
    duration: 1900,
  },
  {
    page: "invoices",
    menuOpen: false,
    found: false,
    target: "actions",
    emailTyped: true,
    passwordTyped: true,
    duration: 1900,
  },
  {
    page: "invoices",
    menuOpen: true,
    found: false,
    target: "export",
    emailTyped: true,
    passwordTyped: true,
    duration: 1900,
  },
  {
    page: "invoices",
    menuOpen: true,
    found: true,
    target: "export",
    emailTyped: true,
    passwordTyped: true,
    duration: 3000,
  },
];

interface ConfusingAutoStep {
  page: ConfusingPage;
  found: boolean;
  target: string | null;
  clicksTarget: boolean;
  typing?: "email" | "password";
  emailTyped?: boolean;
  passwordTyped?: boolean;
  signupError?: boolean;
  duration: number;
}

const CONFUSING_AUTO_STEPS: ConfusingAutoStep[] = [
  {
    page: "home",
    found: false,
    target: "c-get-started",
    clicksTarget: true,
    duration: 1900,
  },
  {
    page: "signup",
    found: false,
    target: "c-signup-email",
    clicksTarget: false,
    typing: "email",
    emailTyped: false,
    passwordTyped: false,
    signupError: false,
    duration: 1750,
  },
  {
    page: "signup",
    found: false,
    target: "c-signup-password",
    clicksTarget: false,
    typing: "password",
    emailTyped: true,
    passwordTyped: false,
    signupError: false,
    duration: 1450,
  },
  {
    page: "signup",
    found: false,
    target: "c-create-account",
    clicksTarget: true,
    emailTyped: true,
    passwordTyped: true,
    signupError: false,
    duration: 1700,
  },
  {
    page: "signup",
    found: false,
    target: "c-switch-login",
    clicksTarget: true,
    emailTyped: true,
    passwordTyped: true,
    signupError: true,
    duration: 2100,
  },
  {
    page: "login",
    found: false,
    target: "c-email-input",
    clicksTarget: false,
    typing: "email",
    emailTyped: false,
    passwordTyped: false,
    duration: 1750,
  },
  {
    page: "login",
    found: false,
    target: "c-password-input",
    clicksTarget: false,
    typing: "password",
    emailTyped: true,
    passwordTyped: false,
    duration: 1450,
  },
  {
    page: "login",
    found: false,
    target: "c-sign-in",
    clicksTarget: true,
    emailTyped: true,
    passwordTyped: true,
    duration: 1800,
  },
  {
    page: "overview",
    found: false,
    target: "c-payments",
    clicksTarget: true,
    duration: 1900,
  },
  {
    page: "payments",
    found: false,
    target: "c-payments-row",
    clicksTarget: false,
    duration: 1900,
  },
  {
    page: "payments",
    found: false,
    target: "c-account",
    clicksTarget: true,
    duration: 1900,
  },
  {
    page: "account",
    found: false,
    target: "c-tax-info",
    clicksTarget: true,
    duration: 1900,
  },
  {
    page: "tax-info",
    found: false,
    target: "c-export",
    clicksTarget: true,
    duration: 1900,
  },
  {
    page: "tax-info",
    found: true,
    target: "c-export",
    clicksTarget: false,
    duration: 3000,
  },
];

const toggleBase =
  "relative z-10 cursor-pointer rounded-md px-3 py-1 text-center text-xs font-medium transition-colors duration-200";
const toggleActive = "text-neutral-900 dark:text-neutral-100";
const toggleInactive =
  "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200";

const LOGGED_IN_PAGES: StructuredPage[] = [
  "dashboard",
  "settings",
  "invoices",
  "projects",
];

export function UxWayfindingDemo() {
  const [layout, setLayout] = useState<LayoutMode>("structured");
  const [mode, setMode] = useState<ControlMode>("auto");

  // Auto mode state
  const [autoStep, setAutoStep] = useState(0);
  const [inView, setInView] = useState(false);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [hoveredTarget, setHoveredTarget] = useState<string | null>(null);
  const [pressedTarget, setPressedTarget] = useState<string | null>(null);
  const [typedCount, setTypedCount] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const pageHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Free mode state
  const [page, setPage] = useState<StructuredPage>("home");
  const [confusingPage, setConfusingPage] = useState<ConfusingPage>("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const [clicks, setClicks] = useState(0);
  const [found, setFound] = useState(false);
  const [freeEmailCount, setFreeEmailCount] = useState(0);
  const [freePasswordCount, setFreePasswordCount] = useState(0);
  const [manualSignupError, setManualSignupError] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [srAnnouncement, setSrAnnouncement] = useState("");

  const resetInteraction = () => {
    setAutoStep(0);
    setPage("home");
    setConfusingPage("home");
    setMenuOpen(false);
    setClicks(0);
    setFound(false);
    setHoveredTarget(null);
    setPressedTarget(null);
    setTypedCount(0);
    setFreeEmailCount(0);
    setFreePasswordCount(0);
    setManualSignupError(false);
  };

  const triggerWindowTransition = (callback: () => void) => {
    setSwitching(true);
    setTimeout(() => {
      callback();
      setSwitching(false);
    }, 140);
  };

  const handleLayoutChange = (next: LayoutMode) => {
    if (next === layout) return;
    triggerWindowTransition(() => {
      setLayout(next);
      resetInteraction();
    });
  };

  const handleModeChange = (next: ControlMode) => {
    if (next === mode) return;
    triggerWindowTransition(() => {
      setMode(next);
      resetInteraction();
    });
  };

  const currentStructuredAuto =
    STRUCTURED_AUTO_STEPS[autoStep % STRUCTURED_AUTO_STEPS.length];
  const currentConfusingAuto =
    CONFUSING_AUTO_STEPS[autoStep % CONFUSING_AUTO_STEPS.length];

  const activeTarget =
    mode !== "auto"
      ? null
      : layout === "structured"
        ? currentStructuredAuto.target
        : currentConfusingAuto.target;

  // Typing animation for email & password steps in Auto mode (both layouts)
  const activeTyping =
    mode !== "auto"
      ? undefined
      : layout === "structured"
        ? currentStructuredAuto.typing
        : currentConfusingAuto.typing;

  useEffect(() => {
    if (!activeTyping || !inView) return;
    const fullText = activeTyping === "email" ? DEMO_EMAIL : DEMO_PASSWORD;
    let count = 0;
    let intervalId: ReturnType<typeof setInterval> | undefined;
    const startTimer = setTimeout(() => {
      intervalId = setInterval(() => {
        count += 1;
        setTypedCount(count);
        if (count >= fullText.length && intervalId) {
          clearInterval(intervalId);
        }
      }, 45);
    }, 620);

    return () => {
      clearTimeout(startTimer);
      if (intervalId) clearInterval(intervalId);
    };
  }, [activeTyping, autoStep, inView]);

  // In Manual mode, move focus to the new page's heading after navigation so
  // keyboard & screen-reader users don't get booted back to the top of the page
  // when the button they just clicked unmounts.
  const activeManualPage =
    mode !== "free"
      ? null
      : layout === "structured"
        ? `s-${page}`
        : `c-${confusingPage}`;

  const prevManualPageRef = useRef<string | null>(null);
  useEffect(() => {
    if (!activeManualPage) {
      prevManualPageRef.current = null;
      return;
    }
    if (
      prevManualPageRef.current !== null &&
      prevManualPageRef.current !== activeManualPage
    ) {
      const justLoggedIn =
        (prevManualPageRef.current === "s-login" &&
          activeManualPage === "s-dashboard") ||
        (prevManualPageRef.current === "c-login" &&
          activeManualPage === "c-overview");

      const sidebarOnlyPages = new Set([
        "s-dashboard",
        "s-projects",
        "s-settings",
        "c-overview",
        "c-payments",
        "c-account",
      ]);

      requestAnimationFrame(() => {
        if (justLoggedIn && sidebarRef.current) {
          sidebarRef.current.focus();
        } else if (!sidebarOnlyPages.has(activeManualPage)) {
          pageHeadingRef.current?.focus();
        }
      });
    }
    prevManualPageRef.current = activeManualPage;
  }, [activeManualPage]);
  // Free mode: automatically type credentials when opening Login or Sign up
  const manualAuthKey =
    mode !== "free"
      ? null
      : layout === "structured" && (page === "login" || page === "signup")
        ? `s-${page}`
        : layout === "confusing" &&
            (confusingPage === "login" || confusingPage === "signup")
          ? `c-${confusingPage}`
          : null;

  useEffect(() => {
    if (!manualAuthKey) return;

    let emailIdx = 0;
    let passIdx = 0;
    let emailInterval: ReturnType<typeof setInterval> | undefined;
    let passInterval: ReturnType<typeof setInterval> | undefined;
    let passStartTimer: ReturnType<typeof setTimeout> | undefined;

    const startTimer = setTimeout(() => {
      emailInterval = setInterval(() => {
        emailIdx += 1;
        setFreeEmailCount(emailIdx);
        if (emailIdx >= DEMO_EMAIL.length && emailInterval) {
          clearInterval(emailInterval);
          passStartTimer = setTimeout(() => {
            passInterval = setInterval(() => {
              passIdx += 1;
              setFreePasswordCount(passIdx);
              if (passIdx >= DEMO_PASSWORD.length && passInterval) {
                clearInterval(passInterval);
              }
            }, 45);
          }, 180);
        }
      }, 40);
    }, 220);

    return () => {
      clearTimeout(startTimer);
      if (passStartTimer) clearTimeout(passStartTimer);
      if (emailInterval) clearInterval(emailInterval);
      if (passInterval) clearInterval(passInterval);
    };
  }, [manualAuthKey]);

  // Auto mode timer (brief read beat -> glide -> hover -> press click -> advance)
  useEffect(() => {
    if (mode !== "auto" || !inView) return;

    const total =
      layout === "structured"
        ? STRUCTURED_AUTO_STEPS.length
        : CONFUSING_AUTO_STEPS.length;
    const isLast = autoStep === total - 1;
    const delay =
      layout === "structured"
        ? currentStructuredAuto.duration
        : currentConfusingAuto.duration;
    const shouldClick =
      layout === "structured"
        ? !isLast && !currentStructuredAuto.typing
        : currentConfusingAuto.clicksTarget;

    const hoverTimer = setTimeout(() => {
      setHoveredTarget(activeTarget);
    }, 820);

    const pressTimer = shouldClick
      ? setTimeout(
          () => {
            setPressedTarget(activeTarget);
          },
          Math.max(950, delay - 260),
        )
      : undefined;

    const advanceTimer = setTimeout(() => {
      setHoveredTarget(null);
      setPressedTarget(null);
      setTypedCount(0);
      setAutoStep((s) => (s + 1) % total);
    }, delay);

    return () => {
      clearTimeout(hoverTimer);
      if (pressTimer) clearTimeout(pressTimer);
      clearTimeout(advanceTimer);
    };
  }, [
    mode,
    layout,
    autoStep,
    inView,
    activeTarget,
    currentStructuredAuto.duration,
    currentStructuredAuto.typing,
    currentConfusingAuto.duration,
    currentConfusingAuto.clicksTarget,
  ]);

  // Measure target button inside mock window after a brief read beat so cursor glides at a steady pace
  useEffect(() => {
    if (mode !== "auto" || !activeTarget) return;

    const updatePosition = () => {
      const win = windowRef.current;
      if (!win) return;
      const target = win.querySelector<HTMLElement>(
        `[data-auto-target="${CSS.escape(activeTarget)}"]`,
      );
      if (!target) return;

      const winRect = win.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      setPointerPos({
        x: targetRect.left - winRect.left + targetRect.width * 0.58,
        y: targetRect.top - winRect.top + targetRect.height * 0.62,
      });
    };

    const delayTimer = setTimeout(updatePosition, 220);
    window.addEventListener("resize", updatePosition);
    return () => {
      clearTimeout(delayTimer);
      window.removeEventListener("resize", updatePosition);
    };
  }, [mode, layout, autoStep, activeTarget]);

  const structuredPage =
    mode === "auto" ? currentStructuredAuto.page : page;
  const structuredMenuOpen =
    mode === "auto" ? currentStructuredAuto.menuOpen : menuOpen;
  const structuredFound =
    mode === "auto" ? currentStructuredAuto.found : found;

  const activeConfusingPage =
    mode === "auto" ? currentConfusingAuto.page : confusingPage;
  const confusingFound =
    mode === "auto" ? currentConfusingAuto.found : found;

  const isGoalFound =
    layout === "structured" ? structuredFound : confusingFound;

  const isLoggedIn = LOGGED_IN_PAGES.includes(structuredPage);

  // Email & password displayed in the Login form (shared by both layouts)
  const autoEmailTyped =
    layout === "structured"
      ? currentStructuredAuto.emailTyped
      : Boolean(currentConfusingAuto.emailTyped);
  const autoPasswordTyped =
    layout === "structured"
      ? currentStructuredAuto.passwordTyped
      : Boolean(currentConfusingAuto.passwordTyped);

  const displayedEmail =
    mode === "free"
      ? DEMO_EMAIL.slice(0, freeEmailCount)
      : activeTyping === "email"
        ? DEMO_EMAIL.slice(0, typedCount)
        : autoEmailTyped
          ? DEMO_EMAIL
          : "";

  const displayedPassword =
    mode === "free"
      ? DEMO_PASSWORD.slice(0, freePasswordCount)
      : activeTyping === "password"
        ? DEMO_PASSWORD.slice(0, typedCount)
        : autoPasswordTyped
          ? DEMO_PASSWORD
          : "";

  const isTypingEmail =
    activeTyping === "email" ||
    (manualAuthKey !== null && freeEmailCount < DEMO_EMAIL.length);
  const isTypingPassword =
    activeTyping === "password" ||
    (manualAuthKey !== null &&
      freeEmailCount >= DEMO_EMAIL.length &&
      freePasswordCount < DEMO_PASSWORD.length);

  const showConfusingSignupError =
    mode === "auto"
      ? Boolean(currentConfusingAuto.signupError)
      : manualSignupError;

  const isHovered = (id: string) => mode === "auto" && hoveredTarget === id;
  const isPressed = (id: string) => mode === "auto" && pressedTarget === id;

  const navigateStructuredFree = (nextPage: StructuredPage) => {
    if (mode !== "free") return;
    setClicks((c) => c + 1);
    setPage(nextPage);
    setMenuOpen(false);
    setManualSignupError(false);
    setSrAnnouncement(`Navigated to ${nextPage} page.`);
    if (nextPage === "login" || nextPage === "signup") {
      setFreeEmailCount(0);
      setFreePasswordCount(0);
    }
    if (nextPage !== "invoices") setFound(false);
  };

  const navigateConfusingFree = (nextPage: ConfusingPage) => {
    if (mode !== "free") return;
    setClicks((c) => c + 1);
    setConfusingPage(nextPage);
    setManualSignupError(false);
    setSrAnnouncement(`Navigated to ${nextPage.replace("-", " ")} page.`);
    if (nextPage === "login" || nextPage === "signup") {
      setFreeEmailCount(0);
      setFreePasswordCount(0);
    }
    if (nextPage !== "tax-info") setFound(false);
  };

  return (
    <section
      ref={containerRef}
      aria-label="Wayfinding comparison demo"
      className="rounded-lg border border-solid border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900/70"
    >
      {/* Controls bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="relative grid grid-cols-2 rounded-lg bg-neutral-200/80 p-0.5 dark:bg-neutral-950/70"
            role="group"
            aria-label="Layout style"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-white shadow-xs transition-transform duration-200 ease-out dark:bg-neutral-800 ${
                layout === "structured" ? "translate-x-full" : "translate-x-0"
              }`}
            />
            <button
              type="button"
              aria-pressed={layout === "confusing"}
              onClick={() => handleLayoutChange("confusing")}
              className={`${toggleBase} ${layout === "confusing" ? toggleActive : toggleInactive}`}
            >
              Confusing
            </button>
            <button
              type="button"
              aria-pressed={layout === "structured"}
              onClick={() => handleLayoutChange("structured")}
              className={`${toggleBase} ${layout === "structured" ? toggleActive : toggleInactive}`}
            >
              Clear
            </button>
          </div>

          <div
            className="relative grid grid-cols-2 rounded-lg bg-neutral-200/80 p-0.5 dark:bg-neutral-950/70"
            role="group"
            aria-label="Interaction mode"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-white shadow-xs transition-transform duration-200 ease-out dark:bg-neutral-800 ${
                mode === "free" ? "translate-x-full" : "translate-x-0"
              }`}
            />
            <button
              type="button"
              aria-pressed={mode === "auto"}
              onClick={() => handleModeChange("auto")}
              className={`${toggleBase} ${mode === "auto" ? toggleActive : toggleInactive}`}
            >
              Auto
            </button>
            <button
              type="button"
              aria-pressed={mode === "free"}
              onClick={() => handleModeChange("free")}
              className={`${toggleBase} ${mode === "free" ? toggleActive : toggleInactive}`}
            >
              Manual
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-neutral-500 dark:text-neutral-400">
            Goal:{" "}
            <strong className="font-medium text-neutral-800 dark:text-neutral-200">
              Export invoices
            </strong>
          </span>
          {isGoalFound ? (
            <span className="rounded-full bg-green-100 px-2 py-0.5 font-medium tabular-nums text-green-700 dark:bg-green-950/70 dark:text-green-300">
              {mode === "free"
                ? `Found in ${clicks} ${clicks === 1 ? "click" : "clicks"}`
                : "Found"}
            </span>
          ) : mode === "free" ? (
            <span className="rounded-full bg-neutral-200/80 px-2 py-0.5 font-medium tabular-nums text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
              Clicks: {clicks}
            </span>
          ) : null}
          {mode === "free" && (clicks > 0 || found) && (
            <button
              type="button"
              onClick={resetInteraction}
              className="cursor-pointer text-xs text-neutral-500 underline hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Screen-reader support: live narrative in Auto mode, live announcements in Manual mode */}
      {mode === "auto" ? (
        <div
          className="sr-only"
          aria-live="polite"
          aria-atomic="true"
        >
          {layout === "confusing" ? (
            <p>
              Auto demo of the confusing layout. Goal: Export invoices. On Home,
              the navigation only shows Features and Contact—there is no Login
              button, only a Get started button. Clicking Get started opens Sign
              up. Entering your credentials and clicking Create account shows a
              vague error saying Something went wrong. You then have to spot the
              small Log in link at the bottom and log in again. After logging
              in, the sidebar lists Overview, Payments, Account, and Tax info.
              Checking Payments shows transactions with no export option.
              Checking Account shows workspace settings. Finally, under Tax
              info, Export invoices is tucked beside year-end records. Switch to
              Manual mode to try navigating this layout yourself.
            </p>
          ) : (
            <p>
              Auto demo of the clear layout. Goal: Export invoices. On Home,
              there is a clear Log in button in the navigation alongside Pricing
              and a Get started button. Clicking Log in opens the sign-in form.
              Once logged in, the sidebar shows Dashboard, Invoices, Projects,
              and a Settings icon. Going to Invoices and opening List actions
              reveals Add invoice and Export invoices—reaching the goal
              directly. Switch to Manual mode to try navigating this layout
              yourself.
            </p>
          )}
        </div>
      ) : (
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {srAnnouncement}
        </div>
      )}

      {/* Mock Browser / App Window (hidden from screen readers while auto-animating, fully interactive in Manual mode) */}
      <div
        ref={windowRef}
        aria-hidden={mode === "auto" ? true : undefined}
        className={`relative min-h-[260px] overflow-hidden rounded-md border border-solid border-neutral-200 bg-white transition-all duration-200 ease-out dark:border-neutral-800 dark:bg-neutral-950/60 ${
          switching ? "scale-[0.99] opacity-40" : "scale-100 opacity-100"
        }`}
      >
        {layout === "confusing" ? (
          activeConfusingPage === "home" ||
          activeConfusingPage === "signup" ||
          activeConfusingPage === "login" ? (
            /* Unclear website: Public shell with no Login button, funneling through Sign up */
            <div className="flex min-h-[260px] flex-col">
              <header className="flex items-center justify-between border-b border-solid border-neutral-200 px-4 py-2.5 dark:border-neutral-800">
                <button
                  type="button"
                  disabled={mode === "auto"}
                  onClick={() => navigateConfusingFree("home")}
                  className={`flex items-center gap-1.5 text-xs font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 ${
                    mode === "free" ? "cursor-pointer" : "cursor-default"
                  }`}
                >
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-neutral-400 dark:bg-neutral-500" />
                  AcmeBill
                </button>
                <nav
                  aria-label="Confusing public navigation"
                  className="flex items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400"
                >
                  <span>Features</span>
                  <span>Contact</span>
                </nav>
              </header>

              <div className="flex flex-1 flex-col items-center justify-center p-4">
                {activeConfusingPage === "home" && (
                  <div className="flex flex-col items-center gap-3 text-center">
                    <h4
                      ref={pageHeadingRef}
                      tabIndex={-1}
                      className="text-base font-semibold tracking-tight text-neutral-900 outline-none dark:text-neutral-100"
                    >
                      All-in-one finance platform.
                    </h4>
                    <p className="max-w-sm text-xs text-neutral-500 dark:text-neutral-400">
                      Manage your company&apos;s finances, payouts, and records
                      from one place.
                    </p>
                    <button
                      type="button"
                      data-auto-target="c-get-started"
                      disabled={mode === "auto"}
                      onClick={() => navigateConfusingFree("signup")}
                      className={`mt-1 rounded-md border border-solid px-3.5 py-1.5 text-xs font-medium transition-all ${
                        mode === "free" ? "cursor-pointer" : "cursor-default"
                      } ${isPressed("c-get-started") ? "scale-[0.96]" : ""} ${
                        isHovered("c-get-started")
                          ? "border-neutral-400 bg-neutral-800 text-white dark:border-neutral-600 dark:bg-neutral-200 dark:text-neutral-900"
                          : "border-neutral-300 bg-neutral-900 text-white hover:bg-neutral-800 dark:border-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                      }`}
                    >
                      Get started
                    </button>
                  </div>
                )}

                {activeConfusingPage === "signup" && (
                  <div className="mx-auto flex w-full max-w-xs flex-col gap-2 text-xs">
                    <h4
                      ref={pageHeadingRef}
                      tabIndex={-1}
                      className="text-center font-medium text-neutral-800 outline-none dark:text-neutral-200"
                    >
                      Create your free account
                    </h4>
                    <div
                      data-auto-target="c-signup-email"
                      className={`flex h-8 items-center rounded-md border border-solid px-3 transition-colors ${
                        isTypingEmail
                          ? "border-neutral-500 bg-white text-neutral-900 dark:border-neutral-400 dark:bg-neutral-900 dark:text-neutral-100"
                          : "border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                      }`}
                    >
                      <span>
                        {displayedEmail || (
                          <span className="text-neutral-400 dark:text-neutral-500">
                            Work email
                          </span>
                        )}
                      </span>
                      {isTypingEmail && (
                        <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-neutral-800 dark:bg-neutral-200" />
                      )}
                    </div>
                    <div
                      data-auto-target="c-signup-password"
                      className={`flex h-8 items-center rounded-md border border-solid px-3 transition-colors ${
                        isTypingPassword
                          ? "border-neutral-500 bg-white text-neutral-900 dark:border-neutral-400 dark:bg-neutral-900 dark:text-neutral-100"
                          : "border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                      }`}
                    >
                      <span>
                        {displayedPassword || (
                          <span className="text-neutral-400 dark:text-neutral-500">
                            Create password
                          </span>
                        )}
                      </span>
                      {isTypingPassword && (
                        <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-neutral-800 dark:bg-neutral-200" />
                      )}
                    </div>
                    {showConfusingSignupError && (
                      <div
                        role="alert"
                        className="rounded-md border border-solid border-red-300 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
                      >
                        Something went wrong. Please try again.
                      </div>
                    )}
                    <button
                      type="button"
                      data-auto-target="c-create-account"
                      disabled={mode === "auto"}
                      onClick={() => {
                        if (mode !== "free") return;
                        setClicks((c) => c + 1);
                        setManualSignupError(true);
                        setSrAnnouncement(
                          "Error: Something went wrong. Please try again.",
                        );
                      }}
                      className={`rounded-md border border-solid px-3 py-1.5 text-xs font-medium transition-all ${
                        mode === "free" ? "cursor-pointer" : "cursor-default"
                      } ${isPressed("c-create-account") ? "scale-[0.97]" : ""} ${
                        isHovered("c-create-account")
                          ? "border-neutral-400 bg-neutral-800 text-white dark:border-neutral-600 dark:bg-neutral-200 dark:text-neutral-900"
                          : "border-neutral-300 bg-neutral-900 text-white hover:bg-neutral-800 dark:border-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                      }`}
                    >
                      Create account
                    </button>
                    <p className="mt-0.5 text-center text-[11px] text-neutral-400 dark:text-neutral-500">
                      Already have an account?{" "}
                      <button
                        type="button"
                        data-auto-target="c-switch-login"
                        disabled={mode === "auto"}
                        onClick={() => navigateConfusingFree("login")}
                        className={`underline transition-all ${
                          mode === "free" ? "cursor-pointer" : "cursor-default"
                        } ${isPressed("c-switch-login") ? "opacity-60" : ""} ${
                          isHovered("c-switch-login")
                            ? "text-neutral-800 dark:text-neutral-200"
                            : "hover:text-neutral-700 dark:hover:text-neutral-300"
                        }`}
                      >
                        Log in
                      </button>
                    </p>
                  </div>
                )}

                {activeConfusingPage === "login" && (
                  <div className="mx-auto flex w-full max-w-xs flex-col gap-2.5 text-xs">
                    <h4
                      ref={pageHeadingRef}
                      tabIndex={-1}
                      className="text-center font-medium text-neutral-800 outline-none dark:text-neutral-200"
                    >
                      Log in
                    </h4>
                    <div
                      data-auto-target="c-email-input"
                      className={`flex h-8 items-center rounded-md border border-solid px-3 transition-colors ${
                        isTypingEmail
                          ? "border-neutral-500 bg-white text-neutral-900 dark:border-neutral-400 dark:bg-neutral-900 dark:text-neutral-100"
                          : "border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                      }`}
                    >
                      <span>
                        {displayedEmail || (
                          <span className="text-neutral-400 dark:text-neutral-500">
                            Email
                          </span>
                        )}
                      </span>
                      {isTypingEmail && (
                        <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-neutral-800 dark:bg-neutral-200" />
                      )}
                    </div>
                    <div
                      data-auto-target="c-password-input"
                      className={`flex h-8 items-center rounded-md border border-solid px-3 transition-colors ${
                        isTypingPassword
                          ? "border-neutral-500 bg-white text-neutral-900 dark:border-neutral-400 dark:bg-neutral-900 dark:text-neutral-100"
                          : "border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                      }`}
                    >
                      <span>
                        {displayedPassword || (
                          <span className="text-neutral-400 dark:text-neutral-500">
                            Password
                          </span>
                        )}
                      </span>
                      {isTypingPassword && (
                        <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-neutral-800 dark:bg-neutral-200" />
                      )}
                    </div>
                    <button
                      type="button"
                      data-auto-target="c-sign-in"
                      disabled={mode === "auto"}
                      onClick={() => navigateConfusingFree("overview")}
                      className={`rounded-md border border-solid px-3 py-2 text-xs font-medium transition-all ${
                        mode === "free" ? "cursor-pointer" : "cursor-default"
                      } ${isPressed("c-sign-in") ? "scale-[0.97]" : ""} ${
                        isHovered("c-sign-in")
                          ? "border-neutral-400 bg-neutral-800 text-white dark:border-neutral-600 dark:bg-neutral-200 dark:text-neutral-900"
                          : "border-neutral-300 bg-neutral-900 text-white hover:bg-neutral-800 dark:border-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                      }`}
                    >
                      Sign in
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Unclear website: realistic shell, misleading structure */
            <div className="flex min-h-[260px]">
              <aside
                ref={sidebarRef}
                tabIndex={-1}
                aria-label="Confusing app sidebar"
                className="flex w-36 shrink-0 flex-col justify-between border-r border-solid border-neutral-200 bg-neutral-50/70 p-2.5 outline-none dark:border-neutral-800 dark:bg-neutral-900/50"
              >
                <div className="flex flex-col gap-1">
                  <div className="mb-2 flex items-center gap-1.5 px-2 py-1 text-xs font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                    <span className="inline-block h-2 w-2 rounded-sm bg-neutral-400 dark:bg-neutral-500" />
                    AcmeBill
                  </div>

                  {(
                    [
                      {
                        id: "overview",
                        label: "Overview",
                        target: "c-overview",
                      },
                      {
                        id: "payments",
                        label: "Payments",
                        target: "c-payments",
                      },
                      { id: "account", label: "Account", target: "c-account" },
                      {
                        id: "tax-info",
                        label: "Tax info",
                        target: "c-tax-info",
                      },
                    ] as const
                  ).map((item) => {
                    const isCurrent = activeConfusingPage === item.id;
                    const hovered = isHovered(item.target);
                    const pressed = isPressed(item.target);

                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-auto-target={item.target}
                        disabled={mode === "auto"}
                        onClick={() => navigateConfusingFree(item.id)}
                        className={`rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition-all ${
                          mode === "free" ? "cursor-pointer" : "cursor-default"
                        } ${pressed ? "scale-[0.97]" : ""} ${
                          isCurrent
                            ? "bg-neutral-200/80 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100"
                            : hovered
                              ? "bg-neutral-200/60 text-neutral-900 dark:bg-neutral-800/70 dark:text-neutral-100"
                              : "text-neutral-600 hover:bg-neutral-200/50 dark:text-neutral-400 dark:hover:bg-neutral-800/60"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between px-2 text-[10px] text-neutral-400 dark:text-neutral-500">
                  <span>v2.4</span>
                  {mode === "free" && (
                    <button
                      type="button"
                      onClick={() => navigateConfusingFree("home")}
                      className="cursor-pointer hover:text-neutral-700 dark:hover:text-neutral-300"
                    >
                      Exit
                    </button>
                  )}
                </div>
              </aside>

            <div className="flex-1 p-4">
              {activeConfusingPage === "overview" && (
                <div className="flex flex-col gap-3">
                  <h4
                    ref={pageHeadingRef}
                    tabIndex={-1}
                    className="text-xs font-semibold text-neutral-800 outline-none dark:text-neutral-200"
                  >
                    Overview
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-md border border-solid border-neutral-200 p-2.5 dark:border-neutral-800">
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Balance
                      </div>
                      <div className="mt-0.5 font-semibold text-neutral-900 dark:text-neutral-100">
                        €1,550.00
                      </div>
                    </div>
                    <div className="rounded-md border border-solid border-neutral-200 p-2.5 dark:border-neutral-800">
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        Payouts
                      </div>
                      <div className="mt-0.5 font-semibold text-neutral-900 dark:text-neutral-100">
                        Active
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeConfusingPage === "payments" && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h4
                      ref={pageHeadingRef}
                      tabIndex={-1}
                      className="text-xs font-semibold text-neutral-800 outline-none dark:text-neutral-200"
                    >
                      Payments
                    </h4>
                    <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
                      Last 30 days
                    </span>
                  </div>
                  <div
                    data-auto-target="c-payments-row"
                    className="divide-y divide-neutral-200 rounded-md border border-solid border-neutral-200 text-xs dark:divide-neutral-800 dark:border-neutral-800"
                  >
                    {[
                      { id: "PAY-881", amount: "€420.00", method: "Card" },
                      { id: "PAY-880", amount: "€180.00", method: "SEPA" },
                      { id: "PAY-879", amount: "€950.00", method: "Card" },
                    ].map((row) => (
                      <div
                        key={row.id}
                        className="grid grid-cols-3 items-center px-3 py-2 text-neutral-600 dark:text-neutral-400"
                      >
                        <span className="font-mono text-neutral-800 dark:text-neutral-200">
                          {row.id}
                        </span>
                        <span className="text-right tabular-nums">
                          {row.amount}
                        </span>
                        <span className="text-right">{row.method}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
                    No export options on this page.
                  </p>
                </div>
              )}

              {activeConfusingPage === "account" && (
                <div className="flex flex-col gap-2 text-xs">
                  <h4
                    ref={pageHeadingRef}
                    tabIndex={-1}
                    className="font-semibold text-neutral-800 outline-none dark:text-neutral-200"
                  >
                    Account
                  </h4>
                  <div className="rounded-md border border-solid border-neutral-200 px-3 py-2 text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                    Workspace name · Acme Studio
                  </div>
                  <div className="rounded-md border border-solid border-neutral-200 px-3 py-2 text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                    Team members · 4 seats
                  </div>
                  <div className="rounded-md border border-solid border-neutral-200 px-3 py-2 text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                    Notifications · Weekly digest
                  </div>
                </div>
              )}

              {activeConfusingPage === "tax-info" && (
                <div className="flex flex-col gap-3 text-xs">
                  <h4
                    ref={pageHeadingRef}
                    tabIndex={-1}
                    className="font-semibold text-neutral-800 outline-none dark:text-neutral-200"
                  >
                    Tax info
                  </h4>
                  <div className="rounded-md border border-solid border-neutral-200 px-3 py-2 text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                    VAT ID · NL854129012B01
                  </div>
                  <div className="flex items-center justify-between rounded-md border border-solid border-neutral-200 px-3 py-2 dark:border-neutral-800">
                    <span className="text-neutral-600 dark:text-neutral-400">
                      Year-end records
                    </span>
                    <button
                      type="button"
                      data-auto-target="c-export"
                      disabled={mode === "auto"}
                      onClick={() => {
                        if (mode !== "free") return;
                        const nextClicks = clicks + 1;
                        setClicks(nextClicks);
                        setFound(true);
                        setSrAnnouncement(
                          `Goal reached: Export invoices found in ${nextClicks} ${nextClicks === 1 ? "click" : "clicks"}.`,
                        );
                      }}
                      className={`rounded-md border border-solid px-2.5 py-1 text-xs font-medium transition-all ${
                        mode === "free" ? "cursor-pointer" : "cursor-default"
                      } ${isPressed("c-export") ? "scale-[0.96]" : ""} ${
                        confusingFound
                          ? "border-green-500 bg-green-100 text-green-700 dark:bg-green-950/70 dark:text-green-300"
                          : isHovered("c-export")
                            ? "border-neutral-400 bg-neutral-100 text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
                            : "border-neutral-300 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                      }`}
                    >
                      Export invoices
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          )
        ) : !isLoggedIn ? (
          /* Clear website: Public marketing layout */
          <div className="flex min-h-[260px] flex-col">
            <header className="flex items-center justify-between border-b border-solid border-neutral-200 px-4 py-2.5 dark:border-neutral-800">
              <button
                type="button"
                disabled={mode === "auto"}
                onClick={() => navigateStructuredFree("home")}
                className={`flex items-center gap-1.5 text-xs font-semibold tracking-tight text-neutral-900 dark:text-neutral-100 ${
                  mode === "free" ? "cursor-pointer" : "cursor-default"
                }`}
              >
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-500" />
                AcmeBill
              </button>

              <nav
                aria-label="Public site navigation"
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  disabled={mode === "auto"}
                  onClick={() => navigateStructuredFree("pricing")}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    mode === "free" ? "cursor-pointer" : "cursor-default"
                  } ${
                    structuredPage === "pricing"
                      ? "bg-neutral-200/80 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100"
                      : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200"
                  }`}
                >
                  Pricing
                </button>
                <button
                  type="button"
                  data-auto-target="login"
                  disabled={mode === "auto"}
                  onClick={() => navigateStructuredFree("login")}
                  className={`rounded-md border border-solid px-2.5 py-1 text-xs font-medium transition-all ${
                    mode === "free" ? "cursor-pointer" : "cursor-default"
                  } ${isPressed("login") ? "scale-[0.96]" : ""} ${
                    structuredPage === "login"
                      ? "border-neutral-300 bg-neutral-200/80 text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                      : isHovered("login")
                        ? "border-neutral-400 bg-neutral-800 text-white dark:border-neutral-600 dark:bg-neutral-200 dark:text-neutral-900"
                        : "border-neutral-300 bg-neutral-900 text-white hover:bg-neutral-800 dark:border-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                  }`}
                >
                  Log in
                </button>
              </nav>
            </header>

            <div className="flex flex-1 flex-col justify-center p-4">
              {structuredPage === "home" && (
                <div className="mx-auto flex max-w-md flex-col items-center gap-3 text-center">
                  <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-[11px] font-medium text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400">
                    Billing for modern teams
                  </span>
                  <h4
                    ref={pageHeadingRef}
                    tabIndex={-1}
                    className="text-base font-semibold tracking-tight text-neutral-900 outline-none dark:text-neutral-100"
                  >
                    Send invoices and get paid faster.
                  </h4>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Track projects, automate recurring bills, and export clean
                    records for your accountant in seconds.
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={mode === "auto"}
                      onClick={() => navigateStructuredFree("signup")}
                      className={`rounded-md border border-solid border-neutral-300 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white transition-colors dark:border-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 ${
                        mode === "free"
                          ? "cursor-pointer hover:bg-neutral-800 dark:hover:bg-neutral-200"
                          : "cursor-default"
                      }`}
                    >
                      Get started
                    </button>
                    <button
                      type="button"
                      disabled={mode === "auto"}
                      onClick={() => navigateStructuredFree("pricing")}
                      className={`rounded-md border border-solid border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors dark:border-neutral-700 dark:text-neutral-300 ${
                        mode === "free"
                          ? "cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-900"
                          : "cursor-default"
                      }`}
                    >
                      Pricing
                    </button>
                  </div>
                </div>
              )}

              {(structuredPage === "signup" || structuredPage === "login") && (
                <div className="mx-auto flex w-full max-w-xs flex-col gap-2.5 text-xs">
                  <h4 ref={pageHeadingRef} tabIndex={-1} className="sr-only">
                    {structuredPage === "signup" ? "Sign up" : "Log in"}
                  </h4>
                  <div
                    className="grid grid-cols-2 rounded-md bg-neutral-100 p-0.5 dark:bg-neutral-900"
                    role="tablist"
                    aria-label="Account mode"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={structuredPage === "signup"}
                      disabled={mode === "auto"}
                      onClick={() => navigateStructuredFree("signup")}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                        mode === "free" ? "cursor-pointer" : "cursor-default"
                      } ${
                        structuredPage === "signup"
                          ? "bg-white text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-neutral-100"
                          : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                      }`}
                    >
                      Sign up
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={structuredPage === "login"}
                      disabled={mode === "auto"}
                      onClick={() => navigateStructuredFree("login")}
                      className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                        mode === "free" ? "cursor-pointer" : "cursor-default"
                      } ${
                        structuredPage === "login"
                          ? "bg-white text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-neutral-100"
                          : "text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                      }`}
                    >
                      Log in
                    </button>
                  </div>

                  {structuredPage === "signup" ? (
                    <>
                      <div
                        className={`flex h-8 items-center rounded-md border border-solid px-3 transition-colors ${
                          isTypingEmail
                            ? "border-neutral-500 bg-white text-neutral-900 dark:border-neutral-400 dark:bg-neutral-900 dark:text-neutral-100"
                            : "border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                        }`}
                      >
                        <span>
                          {displayedEmail || (
                            <span className="text-neutral-400 dark:text-neutral-500">
                              Work email
                            </span>
                          )}
                        </span>
                        {isTypingEmail && (
                          <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-neutral-800 dark:bg-neutral-200" />
                        )}
                      </div>
                      <div
                        className={`flex h-8 items-center rounded-md border border-solid px-3 transition-colors ${
                          isTypingPassword
                            ? "border-neutral-500 bg-white text-neutral-900 dark:border-neutral-400 dark:bg-neutral-900 dark:text-neutral-100"
                            : "border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                        }`}
                      >
                        <span>
                          {displayedPassword || (
                            <span className="text-neutral-400 dark:text-neutral-500">
                              Create password
                            </span>
                          )}
                        </span>
                        {isTypingPassword && (
                          <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-neutral-800 dark:bg-neutral-200" />
                        )}
                      </div>
                      {manualSignupError && (
                        <div
                          role="alert"
                          className="rounded-md border border-solid border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-200"
                        >
                          An account for{" "}
                          <span className="font-medium">{DEMO_EMAIL}</span>{" "}
                          already exists.{" "}
                          <button
                            type="button"
                            onClick={() => navigateStructuredFree("login")}
                            className="cursor-pointer font-medium underline hover:opacity-80"
                          >
                            Log in instead →
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={mode === "auto"}
                        onClick={() => {
                          if (mode !== "free") return;
                          setClicks((c) => c + 1);
                          setManualSignupError(true);
                          setSrAnnouncement(
                            `An account for ${DEMO_EMAIL} already exists. Use the Log in instead button to sign in.`,
                          );
                        }}
                        className={`rounded-md border border-solid border-neutral-300 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white transition-colors dark:border-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 ${
                          mode === "free"
                            ? "cursor-pointer hover:bg-neutral-800 dark:hover:bg-neutral-200"
                            : "cursor-default"
                        }`}
                      >
                        Create account
                      </button>
                    </>
                  ) : (
                    <>
                      <div
                        data-auto-target="email-input"
                        className={`flex h-8 items-center rounded-md border border-solid px-3 transition-colors ${
                          isTypingEmail
                            ? "border-neutral-500 bg-white text-neutral-900 dark:border-neutral-400 dark:bg-neutral-900 dark:text-neutral-100"
                            : "border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                        }`}
                      >
                        <span>
                          {displayedEmail || (
                            <span className="text-neutral-400 dark:text-neutral-500">
                              Email
                            </span>
                          )}
                        </span>
                        {isTypingEmail && (
                          <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-neutral-800 dark:bg-neutral-200" />
                        )}
                      </div>
                      <div
                        data-auto-target="password-input"
                        className={`flex h-8 items-center rounded-md border border-solid px-3 transition-colors ${
                          isTypingPassword
                            ? "border-neutral-500 bg-white text-neutral-900 dark:border-neutral-400 dark:bg-neutral-900 dark:text-neutral-100"
                            : "border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
                        }`}
                      >
                        <span>
                          {displayedPassword || (
                            <span className="text-neutral-400 dark:text-neutral-500">
                              Password
                            </span>
                          )}
                        </span>
                        {isTypingPassword && (
                          <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-neutral-800 dark:bg-neutral-200" />
                        )}
                      </div>
                      <button
                        type="button"
                        data-auto-target="sign-in"
                        disabled={mode === "auto"}
                        onClick={() => navigateStructuredFree("dashboard")}
                        className={`rounded-md border border-solid px-3 py-2 text-xs font-medium transition-all ${
                          mode === "free" ? "cursor-pointer" : "cursor-default"
                        } ${isPressed("sign-in") ? "scale-[0.97]" : ""} ${
                          isHovered("sign-in")
                            ? "border-neutral-400 bg-neutral-800 text-white dark:border-neutral-600 dark:bg-neutral-200 dark:text-neutral-900"
                            : "border-neutral-300 bg-neutral-900 text-white hover:bg-neutral-800 dark:border-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
                        }`}
                      >
                        Sign in
                      </button>
                    </>
                  )}
                </div>
              )}

              {structuredPage === "pricing" && (
                <div className="flex flex-col gap-2">
                  <h4 ref={pageHeadingRef} tabIndex={-1} className="sr-only">
                    Pricing
                  </h4>
                  <div className="grid grid-cols-3 gap-2.5 text-xs">
                  {[
                    { name: "Starter", price: "€0", desc: "Up to 5 invoices" },
                    { name: "Pro", price: "€29", desc: "Unlimited & exports" },
                    {
                      name: "Team",
                      price: "€79",
                      desc: "Roles & audit logs",
                    },
                  ].map((plan) => (
                    <div
                      key={plan.name}
                      className="flex flex-col gap-1 rounded-md border border-solid border-neutral-200 p-3 dark:border-neutral-800"
                    >
                      <span className="font-medium text-neutral-800 dark:text-neutral-200">
                        {plan.name}
                      </span>
                      <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {plan.price}
                      </span>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {plan.desc}
                      </span>
                    </div>
                  ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Clear website: Logged-in Dashboard app layout */
          <div className="flex min-h-[260px]">
            <aside
              ref={sidebarRef}
              tabIndex={-1}
              aria-label="App sidebar"
              className="flex w-36 shrink-0 flex-col justify-between border-r border-solid border-neutral-200 bg-neutral-50/70 p-2.5 outline-none dark:border-neutral-800 dark:bg-neutral-900/50"
            >
              <div className="flex flex-col gap-1">
                <div className="mb-2 flex items-center gap-1.5 px-2 py-1 text-xs font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                  <span className="inline-block h-2 w-2 rounded-sm bg-blue-500" />
                  AcmeBill
                </div>

                {(["dashboard", "invoices", "projects"] as const).map((tab) => {
                  const isCurrent = structuredPage === tab;
                  const hovered = isHovered(tab);
                  const pressed = isPressed(tab);

                  return (
                    <button
                      key={tab}
                      type="button"
                      data-auto-target={tab}
                      disabled={mode === "auto"}
                      onClick={() => navigateStructuredFree(tab)}
                      className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-medium capitalize transition-all ${
                        mode === "free" ? "cursor-pointer" : "cursor-default"
                      } ${pressed ? "scale-[0.97]" : ""} ${
                        isCurrent
                          ? "bg-neutral-200/80 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100"
                          : hovered
                            ? "bg-neutral-200/60 text-neutral-900 dark:bg-neutral-800/70 dark:text-neutral-100"
                            : "text-neutral-600 hover:bg-neutral-200/50 dark:text-neutral-400 dark:hover:bg-neutral-800/60"
                      }`}
                    >
                      {tab === "dashboard" && (
                        <svg
                          viewBox="0 0 16 16"
                          className="h-3.5 w-3.5 shrink-0 stroke-current"
                          fill="none"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <rect x="2" y="2" width="5" height="5" rx="1" />
                          <rect x="9" y="2" width="5" height="5" rx="1" />
                          <rect x="2" y="9" width="5" height="5" rx="1" />
                          <rect x="9" y="9" width="5" height="5" rx="1" />
                        </svg>
                      )}
                      {tab === "invoices" && (
                        <svg
                          viewBox="0 0 16 16"
                          className="h-3.5 w-3.5 shrink-0 stroke-current"
                          fill="none"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <path d="M3.5 2h9v12l-2.25-1.5L8 14l-2.25-1.5L3.5 14V2Z" />
                          <path d="M6 5.5h4M6 8.5h4" strokeLinecap="round" />
                        </svg>
                      )}
                      {tab === "projects" && (
                        <svg
                          viewBox="0 0 16 16"
                          className="h-3.5 w-3.5 shrink-0 stroke-current"
                          fill="none"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <path d="M2 4.5A1.5 1.5 0 0 1 3.5 3H6l1.5 1.5h5A1.5 1.5 0 0 1 14 6v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 12V4.5Z" />
                        </svg>
                      )}
                      {tab}
                    </button>
                  );
                })}
              </div>

              {/* Sidebar footer with Settings icon button */}
              <div className="flex items-center justify-between border-t border-solid border-neutral-200 pt-2 dark:border-neutral-800">
                <button
                  type="button"
                  disabled={mode === "auto"}
                  onClick={() => navigateStructuredFree("settings")}
                  aria-label="Settings"
                  title="Settings"
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
                    mode === "free" ? "cursor-pointer" : "cursor-default"
                  } ${
                    structuredPage === "settings"
                      ? "bg-neutral-200/80 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100"
                      : "text-neutral-500 hover:bg-neutral-200/60 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5 stroke-current"
                    fill="none"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
                  </svg>
                </button>

                {mode === "free" && (
                  <button
                    type="button"
                    onClick={() => navigateStructuredFree("home")}
                    className="cursor-pointer rounded px-1.5 py-1 text-[11px] text-neutral-500 hover:bg-neutral-200/60 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                  >
                    Log out
                  </button>
                )}
              </div>
            </aside>

            {/* Main App Panel */}
            <div className="flex-1 p-4">
              {structuredPage === "dashboard" && (
                <div className="flex flex-col gap-3">
                  <h4
                    ref={pageHeadingRef}
                    tabIndex={-1}
                    className="text-xs font-semibold text-neutral-800 outline-none dark:text-neutral-200"
                  >
                    Dashboard
                  </h4>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {[
                      { label: "Paid", value: "€1,550" },
                      { label: "Open", value: "3" },
                      { label: "Projects", value: "3" },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-md border border-solid border-neutral-200 p-2.5 dark:border-neutral-800"
                      >
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {stat.label}
                        </div>
                        <div className="mt-0.5 font-semibold text-neutral-900 dark:text-neutral-100">
                          {stat.value}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-md border border-solid border-neutral-200 px-3 py-2 text-[11px] text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                    Recent: INV-1042 marked paid · 2 hours ago
                  </div>
                </div>
              )}

              {structuredPage === "projects" && (
                <div className="flex flex-col gap-2.5">
                  <h4
                    ref={pageHeadingRef}
                    tabIndex={-1}
                    className="text-xs font-semibold text-neutral-800 outline-none dark:text-neutral-200"
                  >
                    Projects
                  </h4>
                  <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                    {["Mobile App", "Web Portal", "Billing API"].map(
                      (project) => (
                        <div
                          key={project}
                          className="rounded-md border border-solid border-neutral-200 p-2.5 text-neutral-700 dark:border-neutral-800 dark:text-neutral-300"
                        >
                          {project}
                        </div>
                      ),
                    )}
                  </div>
                </div>
              )}

              {structuredPage === "settings" && (
                <div className="flex flex-col gap-2 text-xs">
                  <h4
                    ref={pageHeadingRef}
                    tabIndex={-1}
                    className="font-semibold text-neutral-800 outline-none dark:text-neutral-200"
                  >
                    Settings
                  </h4>
                  <div className="rounded-md border border-solid border-neutral-200 px-3 py-2 text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                    Profile &amp; notifications
                  </div>
                  <div className="rounded-md border border-solid border-neutral-200 px-3 py-2 text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                    Security &amp; API keys
                  </div>
                </div>
              )}

              {structuredPage === "invoices" && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <h4
                      ref={pageHeadingRef}
                      tabIndex={-1}
                      className="text-xs font-semibold text-neutral-800 outline-none dark:text-neutral-200"
                    >
                      Invoices
                    </h4>
                    <div className="relative">
                      <button
                        type="button"
                        data-auto-target="actions"
                        aria-expanded={structuredMenuOpen}
                        disabled={mode === "auto"}
                        onClick={() => {
                          if (mode !== "free") return;
                          setClicks((c) => c + 1);
                          setMenuOpen((o) => {
                            const next = !o;
                            setSrAnnouncement(
                              next
                                ? "List actions menu opened: Add invoice, Export invoices."
                                : "List actions menu closed.",
                            );
                            return next;
                          });
                        }}
                        className={`rounded-md border border-solid px-2.5 py-1 text-xs font-medium transition-all ${
                          mode === "free" ? "cursor-pointer" : "cursor-default"
                        } ${isPressed("actions") ? "scale-[0.96]" : ""} ${
                          isHovered("actions")
                            ? "border-neutral-400 bg-neutral-100 text-neutral-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100"
                            : "border-neutral-300 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                        }`}
                      >
                        List actions ▾
                      </button>

                      {structuredMenuOpen && (
                        <div className="absolute right-0 z-10 mt-1.5 flex w-40 flex-col rounded-md border border-solid border-neutral-200 bg-white p-1 shadow-md dark:border-neutral-700 dark:bg-neutral-900">
                          <button
                            type="button"
                            disabled={mode === "auto"}
                            onClick={() => {
                              if (mode !== "free") return;
                              setClicks((c) => c + 1);
                            }}
                            className={`rounded px-2.5 py-1.5 text-left text-xs text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800 ${
                              mode === "free"
                                ? "cursor-pointer"
                                : "cursor-default"
                            }`}
                          >
                            Add invoice
                          </button>
                          <button
                            type="button"
                            data-auto-target="export"
                            disabled={mode === "auto"}
                            onClick={() => {
                              if (mode !== "free") return;
                              const nextClicks = clicks + 1;
                              setClicks(nextClicks);
                              setFound(true);
                              setSrAnnouncement(
                                `Goal reached: Export invoices found in ${nextClicks} ${nextClicks === 1 ? "click" : "clicks"}.`,
                              );
                            }}
                            className={`rounded px-2.5 py-1.5 text-left text-xs transition-all ${
                              mode === "free"
                                ? "cursor-pointer"
                                : "cursor-default"
                            } ${isPressed("export") ? "scale-[0.97]" : ""} ${
                              structuredFound
                                ? "bg-green-100 font-medium text-green-700 dark:bg-green-950/70 dark:text-green-300"
                                : isHovered("export")
                                  ? "bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100"
                                  : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                            }`}
                          >
                            Export invoices
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* List items */}
                  <div className="divide-y divide-neutral-200 rounded-md border border-solid border-neutral-200 text-xs dark:divide-neutral-800 dark:border-neutral-800">
                    {[
                      { id: "INV-1042", amount: "€420.00", status: "Paid" },
                      { id: "INV-1041", amount: "€180.00", status: "Paid" },
                      { id: "INV-1040", amount: "€950.00", status: "Pending" },
                    ].map((inv) => (
                      <div
                        key={inv.id}
                        className="grid grid-cols-3 items-center px-3 py-2 text-neutral-600 dark:text-neutral-400"
                      >
                        <span className="font-mono text-neutral-800 dark:text-neutral-200">
                          {inv.id}
                        </span>
                        <span className="text-right tabular-nums">
                          {inv.amount}
                        </span>
                        <span className="text-right">{inv.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Animated pointer in Auto mode */}
        {mode === "auto" && pointerPos && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 z-20"
            style={{
              transform: `translate(${pointerPos.x}px, ${pointerPos.y}px) scale(${pressedTarget ? 0.85 : 1})`,
              transition: "transform 650ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {pressedTarget && (
              <span className="absolute -top-2 -left-2 h-5 w-5 animate-ping rounded-full bg-neutral-400/50 dark:bg-neutral-500/50" />
            )}
            <svg
              viewBox="0 0 20 20"
              className="h-5 w-5 drop-shadow-sm"
              fill="none"
            >
              <path
                d="M3.5 2.5L15.5 10.2L10.1 11.4L7.7 16.5L3.5 2.5Z"
                className="fill-neutral-900 stroke-white dark:fill-white dark:stroke-neutral-900"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </div>
    </section>
  );
}
