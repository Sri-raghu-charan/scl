import { useState, type FormEvent, type ReactNode } from "react";
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  BookOpen,
  Home,
  IndianRupee,
  MessageSquare,
  Shield,
  Users,
} from "lucide-react";
import { ROLE_LABELS, SIGNUP_DESIGNATIONS, type Role } from "@scl/shared";
import { ApiError, apiFetch } from "./api";

const STRINGS = {
  en: {
    brand: "School Connect",
    tagline:
      "A calm, clear school register connecting families, teachers, and principals.",
    signIn: "Sign in",
    signUp: "Sign up",
    registerSchool: "Register a school",
    today: "Today",
    home: "Home",
    homework: "Homework",
    fees: "Fees",
    messages: "Messages",
    approvals: "Approvals",
    admin: "Admin",
    lang: "తెలుగు",
    light: "Light",
    dark: "Dark",
    feesNote: "Display only. Record receipts at the school office.",
  },
  te: {
    brand: "స్కూల్ కనెక్ట్",
    tagline: "కుటుంబాలు, ఉపాధ్యాయులు మరియు ప్రధానోపాధ్యాయులను కలిపే స్పష్టమైన పాఠశాల రిజిస్టర్.",
    signIn: "లాగిన్",
    signUp: "సైన్ అప్",
    registerSchool: "పాఠశాలను నమోదు చేయండి",
    today: "ఈ రోజు",
    home: "హోమ్",
    homework: "హోమ్‌వర్క్",
    fees: "ఫీజులు",
    messages: "సందేశాలు",
    approvals: "ఆమోదాలు",
    admin: "అడ్మిన్",
    lang: "English",
    light: "వెలుతురు",
    dark: "చీకటి",
    feesNote: "ప్రదర్శన కోసం మాత్రమే. చెల్లింపులను పాఠశాల కార్యాలయంలో నమోదు చేయండి.",
  },
};

function BrandBar({
  locale,
  toggleLocale,
  dark,
  toggleTheme,
}: {
  locale: "en" | "te";
  toggleLocale: () => void;
  dark: boolean;
  toggleTheme: () => void;
}) {
  const t = STRINGS[locale];
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-surface px-4 py-3">
      <Link to="/" className="text-lg font-semibold text-primary">
        {t.brand}
      </Link>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={toggleLocale}
          className="touch-target rounded border border-line px-3 text-sm font-medium text-ink"
        >
          {t.lang}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="touch-target rounded border border-line px-3 text-sm font-medium text-ink"
        >
          {dark ? t.light : t.dark}
        </button>
      </div>
    </header>
  );
}

function Row({
  title,
  meta,
  right,
  accent = "default",
}: {
  title: string;
  meta: string;
  right?: string;
  accent?: "default" | "primary" | "attention" | "danger";
}) {
  const dot =
    accent === "primary"
      ? "bg-primary"
      : accent === "attention"
        ? "bg-attention"
        : accent === "danger"
          ? "bg-danger"
          : "bg-line";
  return (
    <div className="ruled-row flex min-h-14 items-center justify-between gap-4 bg-surface px-4 py-3">
      <div className="flex min-w-0 items-start gap-3">
        <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${dot}`} />
        <div className="min-w-0">
          <div className="truncate text-base font-medium text-ink">{title}</div>
          <div className="truncate text-sm text-muted">{meta}</div>
        </div>
      </div>
      {right ? (
        <div className="shrink-0 text-sm font-medium text-ink">{right}</div>
      ) : null}
    </div>
  );
}

function StateBox({
  message,
  error = false,
}: {
  message: string;
  error?: boolean;
}) {
  return (
    <div
      role={error ? "alert" : "status"}
      className="flex items-center gap-2 border-y border-line bg-surface px-4 py-5 text-base text-ink"
    >
      {error && <AlertCircle className="h-5 w-5 text-danger" />}
      <span>{message}</span>
    </div>
  );
}

function Shell({
  locale,
  toggleLocale,
  dark,
  toggleTheme,
  title,
  children,
}: {
  locale: "en" | "te";
  toggleLocale: () => void;
  dark: boolean;
  toggleTheme: () => void;
  title: string;
  children: ReactNode;
}) {
  const t = STRINGS[locale];
  const loc = useLocation();
  const nav = [
    { to: "/home", label: t.home, icon: Home },
    { to: "/homework", label: t.homework, icon: BookOpen },
    { to: "/fees", label: t.fees, icon: IndianRupee },
    { to: "/messages", label: t.messages, icon: MessageSquare },
    { to: "/approvals", label: t.approvals, icon: Users },
    { to: "/admin", label: t.admin, icon: Shield },
  ];
  return (
    <div className="flex min-h-screen flex-col bg-ground md:flex-row">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-surface md:flex">
        <div className="border-b border-line px-5 py-4">
          <div className="text-lg font-semibold text-primary">{title}</div>
          <div className="text-xs text-muted">{t.brand}</div>
        </div>
        <nav className="flex-1 py-2">
          {nav.map((n) => {
            const Icon = n.icon;
            const active = loc.pathname === n.to;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`touch-target flex items-center gap-3 px-5 text-base ${active ? "border-l-2 border-primary bg-ground font-semibold text-primary" : "text-ink hover:bg-ground"}`}
              >
                <Icon className="h-5 w-5" />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex gap-2 border-t border-line p-4">
          <button
            type="button"
            onClick={toggleLocale}
            className="touch-target flex-1 rounded border border-line text-sm text-ink"
          >
            {t.lang}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="touch-target flex-1 rounded border border-line text-sm text-ink"
          >
            {dark ? t.light : t.dark}
          </button>
        </div>
      </aside>
      <div className="flex flex-1 flex-col pb-20 md:pb-0">
        <div className="md:hidden">
          <BrandBar
            locale={locale}
            toggleLocale={toggleLocale}
            dark={dark}
            toggleTheme={toggleTheme}
          />
        </div>
        <main className="mx-auto w-full max-w-3xl flex-1 py-4 md:px-6 md:py-6">
          {children}
        </main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface md:hidden">
        {nav.slice(0, 5).map((n) => {
          const Icon = n.icon;
          const active = loc.pathname === n.to;
          return (
            <Link
              key={n.to}
              to={n.to}
              className={`touch-target flex flex-col items-center justify-center py-1 text-[11px] font-medium ${active ? "text-primary" : "text-muted"}`}
            >
              <Icon className="h-5 w-5" />
              <span>{n.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function Launch({ locale }: { locale: "en" | "te" }) {
  const t = STRINGS[locale];
  return (
    <main className="mx-auto flex max-w-2xl flex-col justify-center px-4 py-16">
      <p className="mb-2 text-sm font-medium uppercase tracking-wide text-primary">
        {t.brand}
      </p>
      <h1 className="mb-4 text-3xl font-semibold leading-tight text-ink sm:text-4xl">
        {t.tagline}
      </h1>
      <p className="mb-8 text-base text-muted">
        PERN stack: PostgreSQL (forced RLS) · Express · React · Node.js.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          to="/login"
          className="touch-target inline-flex items-center justify-center rounded bg-primary px-6 py-3 font-medium text-primary-ink"
        >
          {t.signIn}
        </Link>
        <Link
          to="/signup"
          className="touch-target inline-flex items-center justify-center rounded border border-line bg-surface px-6 py-3 font-medium text-ink"
        >
          {t.signUp}
        </Link>
        <Link
          to="/register-school"
          className="touch-target inline-flex items-center justify-center rounded border border-line bg-surface px-6 py-3 font-medium text-ink"
        >
          {t.registerSchool}
        </Link>
      </div>
    </main>
  );
}

function Login() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"email" | "student">("email");
  const [email, setEmail] = useState("");
  const [schoolCode, setSchoolCode] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch(mode === "email" ? "/auth/login" : "/auth/student-login", {
        method: "POST",
        body: JSON.stringify(
          mode === "email"
            ? { email, password }
            : { schoolCode, admissionNo, password },
        ),
      });
      nav("/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="mb-5 text-2xl font-semibold text-ink">Sign in</h1>
      <div className="mb-4 grid grid-cols-2 border border-line bg-surface">
        <button
          type="button"
          onClick={() => setMode("email")}
          className={`touch-target text-sm font-medium ${mode === "email" ? "bg-primary text-primary-ink" : "text-ink"}`}
        >
          Email
        </button>
        <button
          type="button"
          onClick={() => setMode("student")}
          className={`touch-target text-sm font-medium ${mode === "student" ? "bg-primary text-primary-ink" : "text-ink"}`}
        >
          Admission no.
        </button>
      </div>
      <form
        onSubmit={submit}
        className="space-y-4 border border-line bg-surface p-5"
      >
        {error && <StateBox message={error} error />}
        {mode === "email" ? (
          <label className="block">
            <span className="text-sm font-medium">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
            />
          </label>
        ) : (
          <>
            <label className="block">
              <span className="text-sm font-medium">School code</span>
              <input
                type="text"
                required
                value={schoolCode}
                onChange={(e) => setSchoolCode(e.target.value)}
                className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
              />
            </label>
            <label className="block">
              <span className="text-sm font-medium">Admission number</span>
              <input
                type="text"
                required
                value={admissionNo}
                onChange={(e) => setAdmissionNo(e.target.value)}
                className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
              />
            </label>
          </>
        )}
        <label className="block">
          <span className="text-sm font-medium">Password</span>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
          />
        </label>
        <button
          type="submit"
          className="touch-target w-full rounded bg-primary py-3 font-medium text-primary-ink"
        >
          Sign in
        </button>
      </form>
    </main>
  );
}

function Signup() {
  const schools = useQuery({
    queryKey: ["pub-schools"],
    queryFn: () =>
      apiFetch<Array<{ id: string; code: string; name: string }>>(
        "/public/schools",
      ),
  });
  const [schoolId, setSchoolId] = useState("");
  const [designation, setDesignation] =
    useState<(typeof SIGNUP_DESIGNATIONS)[number]>("parent");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/onboarding/signups", {
        method: "POST",
        body: JSON.stringify({
          schoolId,
          designation,
          fullName,
          email: email || undefined,
          password,
          admissionNo: admissionNo || undefined,
        }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="mb-4 text-2xl font-semibold text-ink">Join your school</h1>
      {done ? (
        <StateBox message="Request submitted. Wait for school approval before signing in." />
      ) : (
        <form
          onSubmit={submit}
          className="space-y-4 border border-line bg-surface p-5"
        >
          {error && <StateBox message={error} error />}
          <label className="block">
            <span className="text-sm font-medium">School</span>
            <select
              required
              value={schoolId}
              onChange={(e) => setSchoolId(e.target.value)}
              className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
            >
              <option value="">Select school…</option>
              {(schools.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium">Designation</span>
            <select
              value={designation}
              onChange={(e) =>
                setDesignation(
                  e.target.value as (typeof SIGNUP_DESIGNATIONS)[number],
                )
              }
              className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
            >
              {SIGNUP_DESIGNATIONS.map((d) => (
                <option key={d} value={d}>
                  {d.replace("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium">Full name</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
            />
          </label>
          {(designation === "parent" || designation === "student") && (
            <label className="block">
              <span className="text-sm font-medium">Admission number</span>
              <input
                type="text"
                required
                value={admissionNo}
                onChange={(e) => setAdmissionNo(e.target.value)}
                className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
              />
            </label>
          )}
          <label className="block">
            <span className="text-sm font-medium">Email</span>
            <input
              type="email"
              required={designation !== "student"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Password (10+)</span>
            <input
              type="password"
              minLength={10}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
            />
          </label>
          <button
            type="submit"
            className="touch-target w-full rounded bg-primary py-3 font-medium text-primary-ink"
          >
            Submit signup
          </button>
        </form>
      )}
    </main>
  );
}

function RegisterSchool() {
  const [schoolName, setSchoolName] = useState("");
  const [address, setAddress] = useState("");
  const [managerName, setManagerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/onboarding/school-registrations", {
        method: "POST",
        body: JSON.stringify({
          schoolName,
          address,
          managerName,
          email,
          password,
        }),
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="mb-4 text-2xl font-semibold text-ink">
        Register a school
      </h1>
      {done ? (
        <StateBox message="School registration submitted for super-admin approval." />
      ) : (
        <form
          onSubmit={submit}
          className="space-y-4 border border-line bg-surface p-5"
        >
          {error && <StateBox message={error} error />}
          <label className="block">
            <span className="text-sm font-medium">School name</span>
            <input
              type="text"
              required
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Address</span>
            <textarea
              required
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full rounded border border-line bg-ground px-3 py-2"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Manager name</span>
            <input
              type="text"
              required
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
              className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Password (10+)</span>
            <input
              type="password"
              minLength={10}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="touch-target mt-1 w-full rounded border border-line bg-ground px-3"
            />
          </label>
          <button
            type="submit"
            className="touch-target w-full rounded bg-primary py-3 font-medium text-primary-ink"
          >
            Submit registration
          </button>
        </form>
      )}
    </main>
  );
}

function TodayHome({ locale }: { locale: "en" | "te" }) {
  const t = STRINGS[locale];
  const q = useQuery({
    queryKey: ["me-home"],
    queryFn: () =>
      apiFetch<{
        school: { name: string; code: string };
        role: Role;
        counts: {
          students: string;
          pending_approvals: string;
          open_threads: string;
          unread_notifications: string;
          upcoming_homework: string;
        };
      }>("/me/home"),
  });
  if (q.isLoading) return <StateBox message="Loading…" />;
  if (q.isError)
    return (
      <StateBox
        message={
          q.error instanceof ApiError && q.error.status === 401
            ? "Please sign in to view Today."
            : q.error.message
        }
        error
      />
    );
  const d = q.data!;
  return (
    <>
      <div className="mb-4 px-4 md:px-0">
        <h1 className="text-2xl font-semibold text-ink">{t.today}</h1>
        <p className="text-sm text-muted">
          {ROLE_LABELS[d.role][locale]} · {d.school.name} ({d.school.code})
        </p>
      </div>
      <section className="border-t border-line bg-surface">
        <Row
          title={t.homework}
          meta="Upcoming homework"
          right={d.counts.upcoming_homework}
          accent="primary"
        />
        <Row
          title={t.messages}
          meta="Open conversations"
          right={d.counts.open_threads}
          accent="attention"
        />
        <Row
          title={t.approvals}
          meta="Pending requests"
          right={d.counts.pending_approvals}
          accent="danger"
        />
        <Row
          title="Active students"
          meta="Enrolled count"
          right={d.counts.students}
          accent="primary"
        />
      </section>
    </>
  );
}

function SimpleList({
  endpoint,
  title,
  note,
}: {
  endpoint: string;
  title: string;
  note?: string;
}) {
  const q = useQuery({
    queryKey: [endpoint],
    queryFn: () => apiFetch<Array<Record<string, unknown>>>(endpoint),
  });
  return (
    <>
      <div className="mb-4 px-4 md:px-0">
        <h1 className="text-2xl font-semibold text-ink">{title}</h1>
        {note && <p className="text-sm text-muted">{note}</p>}
      </div>
      {q.isLoading ? (
        <StateBox message="Loading…" />
      ) : q.isError ? (
        <StateBox
          message={q.error instanceof Error ? q.error.message : "Error"}
          error
        />
      ) : (q.data ?? []).length === 0 ? (
        <StateBox message="Nothing to display yet." />
      ) : (
        <section className="border-t border-line bg-surface">
          {(q.data ?? []).map((item, i) => (
            <Row
              key={String(item.id ?? item.school_id ?? item.entry_type ?? i)}
              title={String(
                item.title ??
                  item.subject ??
                  item.full_name ??
                  item.school_name ??
                  item.entry_type ??
                  "Record",
              )}
              meta={String(
                item.subject_name ??
                  item.designation ??
                  item.category ??
                  item.school_code ??
                  "School Connect",
              )}
              right={String(item.status ?? item.total ?? "")}
              accent="primary"
            />
          ))}
        </section>
      )}
    </>
  );
}

export default function App() {
  const [locale, setLocale] = useState<"en" | "te">("en");
  const [dark, setDark] = useState(false);

  const toggleLocale = () => setLocale((p) => (p === "en" ? "te" : "en"));
  const toggleTheme = () => {
    setDark((p) => {
      const next = !p;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  };
  const t = STRINGS[locale];
  const shellProps = {
    locale,
    toggleLocale,
    dark,
    toggleTheme,
    title: t.brand,
  };

  return (
    <Routes>
      <Route
        path="/"
        element={
          <>
            <BrandBar {...shellProps} />
            <Launch locale={locale} />
          </>
        }
      />
      <Route
        path="/login"
        element={
          <>
            <BrandBar {...shellProps} />
            <Login />
          </>
        }
      />
      <Route
        path="/signup"
        element={
          <>
            <BrandBar {...shellProps} />
            <Signup />
          </>
        }
      />
      <Route
        path="/register-school"
        element={
          <>
            <BrandBar {...shellProps} />
            <RegisterSchool />
          </>
        }
      />
      <Route
        path="/home"
        element={
          <Shell {...shellProps}>
            <TodayHome locale={locale} />
          </Shell>
        }
      />
      <Route
        path="/homework"
        element={
          <Shell {...shellProps}>
            <SimpleList endpoint="/homework" title={t.homework} />
          </Shell>
        }
      />
      <Route
        path="/fees"
        element={
          <Shell {...shellProps}>
            <SimpleList
              endpoint="/fees/summary"
              title={t.fees}
              note={t.feesNote}
            />
          </Shell>
        }
      />
      <Route
        path="/messages"
        element={
          <Shell {...shellProps}>
            <SimpleList endpoint="/threads" title={t.messages} />
          </Shell>
        }
      />
      <Route
        path="/approvals"
        element={
          <Shell {...shellProps}>
            <SimpleList endpoint="/approvals" title={t.approvals} />
          </Shell>
        }
      />
      <Route
        path="/admin"
        element={
          <Shell {...shellProps}>
            <SimpleList
              endpoint="/admin/schools"
              title="Platform Admin"
              note="Aggregate counts only — zero student PII."
            />
          </Shell>
        }
      />
      <Route
        path="*"
        element={
          <>
            <BrandBar {...shellProps} />
            <main className="mx-auto max-w-md px-4 py-16">
              <h1 className="text-2xl font-semibold">404 — Page not found</h1>
              <Link to="/" className="mt-4 inline-block text-primary underline">
                Go home
              </Link>
            </main>
          </>
        }
      />
    </Routes>
  );
}
