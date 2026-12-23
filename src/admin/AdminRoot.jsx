import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell, BellOff, CalendarDays, Check, ChevronRight, CircleCheck, CircleX, Clock, Copy,
  Download, Eye, EyeOff, Hourglass, Inbox, ListChecks, Lock, LogOut, MessageCircle, Phone,
  RefreshCw, RotateCcw, Search, ShieldCheck, Sparkles, StickyNote, Trash2, TriangleAlert, X,
} from "lucide-react";
import { getSupabase } from "../../lib/supabase";
import "@fontsource/firago/400.css";
import "@fontsource/firago/500.css";
import "@fontsource/firago/600.css";
import "@fontsource/firago/700.css";
import "./admin.css";

let supabase = null;
try {
  supabase = getSupabase();
} catch {
  supabase = null;
}

/* ─────────────────────────────────────────────── */
/* Helpers                                          */
/* ─────────────────────────────────────────────── */

const STATUS = {
  pending: { label: "მოლოდინში" },
  confirmed: { label: "დადასტურებული" },
  rejected: { label: "უარყოფილი" },
};

const REJECT_REASONS = [
  "ვერ დავუკავშირდით",
  "სპეციალისტი დაკავებულია",
  "სერვისი დროებით მიუწვდომელია",
  "პაციენტმა გააუქმა",
];

const PAGE = 50;
const DAY = 86400000;

const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
};

const MONTHS = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი", "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"];
const WEEKDAYS = ["კვირა", "ორშაბათი", "სამშაბათი", "ოთხშაბათი", "ხუთშაბათი", "პარასკევი", "შაბათი"];
const pad = (n) => String(n).padStart(2, "0");

// ბრაუზერებს ხშირად არ აქვთ ka-GE ლოკალი, ამიტომ ფორმატს თავად ვაწყობთ
function fmtDate(iso, { weekday = false, year = true, short = false } = {}) {
  const d = new Date(iso);
  const month = short ? MONTHS[d.getMonth()].slice(0, 3) : MONTHS[d.getMonth()];
  let out = `${d.getDate()} ${month}`;
  if (year && d.getFullYear() !== new Date().getFullYear()) out += ` ${d.getFullYear()}`;
  return weekday ? `${WEEKDAYS[d.getDay()]}, ${out}` : out;
}
function fmtTime(iso) {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function fmtFull(iso) {
  return `${fmtDate(iso)}, ${fmtTime(iso)}`;
}
function relTime(iso, now) {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "ახლახანს";
  if (m < 60) return `${m} წთ წინ`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} სთ წინ`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} დღის წინ`;
  return fmtDate(iso, { short: true });
}
function groupLabel(iso, today) {
  const t = startOfDay(iso);
  if (t === today) return "დღეს";
  if (t === today - DAY) return "გუშინ";
  return fmtDate(iso, { weekday: true });
}
function telHref(phone = "") {
  return "tel:" + phone.replace(/[^\d+]/g, "");
}
function waHref(phone = "") {
  let d = phone.replace(/\D/g, "");
  if (d.length === 9 && d.startsWith("5")) d = "995" + d;
  return `https://wa.me/${d}`;
}
function isFresh(s, now) {
  return s.status === "pending" && now - new Date(s.created_at).getTime() < DAY;
}
function initials(email = "") {
  return (email[0] || "A").toUpperCase();
}

function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.setValueAtTime(1175, ctx.currentTime + 0.12);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.36);
    o.onended = () => ctx.close();
  } catch {
    /* audio unavailable */
  }
}

function exportCsv(rows) {
  const head = ["თარიღი", "სახელი", "ტელეფონი", "სერვისი", "სპეციალისტი", "სტატუსი", "შეტყობინება", "შიდა შენიშვნა", "უარყოფის მიზეზი"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((s) =>
    [fmtFull(s.created_at), s.name, s.phone, s.service, s.specialist, STATUS[s.status]?.label || s.status, s.message, s.admin_note, s.reject_reason]
      .map(esc)
      .join(",")
  );
  const blob = new Blob(["\uFEFF" + [head.map(esc).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `ganacxadebi-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ─────────────────────────────────────────────── */
/* Small UI pieces                                  */
/* ─────────────────────────────────────────────── */

function StatusPill({ status }) {
  return <span className={`adm-pill adm-pill--${status}`}>{STATUS[status]?.label || status}</span>;
}

function Toasts({ items }) {
  return (
    <div className="adm-toasts" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`adm-toast adm-toast--${t.type}`}>
          {t.type === "error" ? <TriangleAlert size={16} /> : t.type === "new" ? <Bell size={16} /> : <Check size={16} />}
          {t.msg}
        </div>
      ))}
    </div>
  );
}

function ConfirmDialog({ title, text, confirmLabel, onConfirm, onCancel, busy }) {
  return (
    <div className="adm-dialog-wrap" onMouseDown={onCancel}>
      <div className="adm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="adm-dlg-t" onMouseDown={(e) => e.stopPropagation()}>
        <div className="adm-dialog-ic"><Trash2 size={20} /></div>
        <h3 id="adm-dlg-t">{title}</h3>
        <p>{text}</p>
        <div className="adm-dialog-actions">
          <button className="adm-btn" onClick={onCancel} autoFocus>გაუქმება</button>
          <button className="adm-btn adm-btn--danger" onClick={onConfirm} disabled={busy}>
            {busy ? <span className="adm-spin" /> : <Trash2 size={15} />} {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────── */
/* Login                                            */
/* ─────────────────────────────────────────────── */

function LoginScreen() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pass });
      if (error) {
        setErr(error.status === 429 ? "ძალიან ბევრი მცდელობა. სცადეთ რამდენიმე წუთში." : "ელ-ფოსტა ან პაროლი არასწორია.");
      }
    } catch {
      setErr("კავშირის შეცდომა. შეამოწმეთ ინტერნეტი.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="adm adm-login">
      <aside className="adm-login-art">
        <div className="adm-login-logo">
          <img src="/logo.webp" alt="" />
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>ირმა ხვიჩიას</div>
            <div style={{ fontSize: 13, opacity: 0.75 }}>რეაბილიტაციის ცენტრი</div>
          </div>
        </div>
        <div>
          <h2>განაცხადების <span>მართვის</span> პანელი</h2>
          <p>ყველა ჩაწერა ერთ სივრცეში — სწრაფად ნახეთ, დაუკავშირდით და დაამუშავეთ.</p>
          <div className="adm-login-feats">
            <div><Bell size={17} /> ახალი განაცხადები რეალურ დროში</div>
            <div><Phone size={17} /> ზარი და WhatsApp ერთი დაჭერით</div>
            <div><StickyNote size={17} /> შიდა შენიშვნები გუნდისთვის</div>
          </div>
        </div>
        <div style={{ fontSize: 12, opacity: 0.55, position: "relative", zIndex: 1 }}>© {new Date().getFullYear()} ირმა ხვიჩიას რეაბილიტაციის ცენტრი</div>
      </aside>

      <main className="adm-login-form">
        <form className="adm-login-card" onSubmit={submit} noValidate>
          <div className="adm-login-mlogo">
            <img src="/logo.webp" alt="" />
            <div>
              <b>ირმა ხვიჩიას</b>
              <span>რეაბილიტაციის ცენტრი</span>
            </div>
          </div>
          <h1>კეთილი იყოს თქვენი მობრძანება</h1>
          <p>შედით თანამშრომლის ანგარიშით</p>

          {err && (
            <div className="adm-err" role="alert"><TriangleAlert size={16} /> {err}</div>
          )}

          <div className="adm-field">
            <label htmlFor="adm-email">ელ-ფოსტა</label>
            <input id="adm-email" className={`adm-input ${err ? "adm-input--err" : ""}`} type="email" autoComplete="username"
              value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus placeholder="name@example.com" />
          </div>
          <div className="adm-field">
            <label htmlFor="adm-pass">პაროლი</label>
            <div className="adm-input-wrap">
              <input id="adm-pass" className={`adm-input ${err ? "adm-input--err" : ""}`} type={show ? "text" : "password"}
                autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} required
                style={{ paddingRight: 46 }} />
              <button type="button" className="adm-icon-btn adm-eye" onClick={() => setShow((v) => !v)}
                aria-label={show ? "პაროლის დამალვა" : "პაროლის ჩვენება"}>
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button className="adm-btn adm-btn--primary adm-btn--lg adm-btn--block" disabled={loading || !email || !pass}>
            {loading ? <><span className="adm-spin" /> შესვლა...</> : <><Lock size={16} /> შესვლა</>}
          </button>
          <div className="adm-login-note"><ShieldCheck size={13} style={{ verticalAlign: -2 }} /> დაცული კავშირი · პაროლის აღსადგენად მიმართეთ ადმინისტრატორს</div>
        </form>
      </main>
    </div>
  );
}

/* ─────────────────────────────────────────────── */
/* Detail drawer                                    */
/* ─────────────────────────────────────────────── */

function Drawer({ item, startReject, now, onClose, onStatus, onNote, onDelete, onCopy }) {
  const [note, setNote] = useState(item.admin_note || "");
  const [savingNote, setSavingNote] = useState(false);
  const [rejecting, setRejecting] = useState(startReject);
  const [reason, setReason] = useState("");
  const noteDirty = note.trim() !== (item.admin_note || "").trim();

  const saveNote = async () => {
    setSavingNote(true);
    await onNote(item.id, note.trim());
    setSavingNote(false);
  };

  return (
    <>
      <div className="adm-overlay" onClick={onClose} />
      <aside className="adm-drawer" role="dialog" aria-modal="true" aria-labelledby="adm-dr-t">
        <header className="adm-dr-head">
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 id="adm-dr-t">{item.name || "უსახელო"}</h2>
            <div className="adm-dr-meta">
              <StatusPill status={item.status} />
              <span><Clock size={13} style={{ verticalAlign: -2 }} /> {fmtFull(item.created_at)}</span>
              {isFresh(item, now) && <span className="adm-new">ახალი</span>}
            </div>
          </div>
          <button className="adm-icon-btn adm-icon-btn--no" onClick={() => onDelete(item)} aria-label="წაშლა" title="წაშლა">
            <Trash2 size={18} />
          </button>
          <button className="adm-icon-btn" onClick={onClose} aria-label="დახურვა" title="დახურვა (Esc)">
            <X size={20} />
          </button>
        </header>

        <div className="adm-dr-body">
          <section className="adm-phone-card">
            <small>ტელეფონი</small>
            <div className="adm-phone-num">{item.phone}</div>
            <div className="adm-phone-actions">
              <a className="adm-btn adm-btn--amber" href={telHref(item.phone)}><Phone size={15} /> დარეკვა</a>
              <a className="adm-btn adm-btn--glass" href={waHref(item.phone)} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} /> WhatsApp</a>
              <button className="adm-btn adm-btn--glass" onClick={() => onCopy(item.phone)}><Copy size={15} /> კოპირება</button>
            </div>
          </section>

          <section>
            <h4 className="adm-sec-t">ჩაწერის დეტალები</h4>
            <div className="adm-facts">
              <div className="adm-fact"><span>სერვისი</span><b>{item.service || "—"}</b></div>
              <div className="adm-fact"><span>სპეციალისტი</span><b>{item.specialist || "—"}</b></div>
            </div>
          </section>

          <section>
            <h4 className="adm-sec-t">პაციენტის შეტყობინება</h4>
            <div className={`adm-msg ${item.message ? "" : "adm-msg--empty"}`}>{item.message || "შეტყობინება არ დაუტოვებია"}</div>
          </section>

          {item.status === "rejected" && item.reject_reason && !rejecting && (
            <section>
              <h4 className="adm-sec-t">უარყოფის მიზეზი</h4>
              <div className="adm-reason">{item.reject_reason}</div>
            </section>
          )}

          {rejecting && (
            <section>
              <h4 className="adm-sec-t">უარყოფის მიზეზი (არასავალდებულო)</h4>
              <div className="adm-chips">
                {REJECT_REASONS.map((r) => (
                  <button key={r} type="button" className="adm-chip" onClick={() => setReason(r)}>{r}</button>
                ))}
              </div>
              <textarea className="adm-textarea" value={reason} onChange={(e) => setReason(e.target.value)}
                placeholder="მაგ.: სპეციალისტი შვებულებაშია" maxLength={500} autoFocus />
            </section>
          )}

          <section>
            <h4 className="adm-sec-t">შიდა შენიშვნა <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 600 }}>· ხედავს მხოლოდ გუნდი</span></h4>
            <textarea className="adm-textarea" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000}
              placeholder="მაგ.: დავურეკეთ, ვიზიტი ხუთშაბათს 15:00-ზე" />
            <div className="adm-note-row">
              <span className="adm-hint">{item.updated_at ? `ბოლო ცვლილება: ${fmtFull(item.updated_at)}` : ""}</span>
              <button className="adm-btn adm-btn--sm adm-btn--primary" onClick={saveNote} disabled={!noteDirty || savingNote}>
                {savingNote ? <span className="adm-spin" /> : <Check size={14} />} შენახვა
              </button>
            </div>
          </section>

          <section>
            <h4 className="adm-sec-t">ისტორია</h4>
            <ul className="adm-timeline">
              <li className="on">განაცხადი შემოვიდა · {fmtFull(item.created_at)}</li>
              {item.updated_at && <li className="on">სტატუსი: {STATUS[item.status]?.label} · {fmtFull(item.updated_at)}</li>}
            </ul>
          </section>
        </div>

        <footer className="adm-dr-foot">
          {rejecting ? (
            <>
              <button className="adm-btn" onClick={() => setRejecting(false)}>უკან</button>
              <button className="adm-btn adm-btn--danger" onClick={() => onStatus(item.id, "rejected", reason.trim())}>
                <CircleX size={16} /> უარყოფის დადასტურება
              </button>
            </>
          ) : (
            <>
              {item.status !== "confirmed" && (
                <button className="adm-btn adm-btn--green" onClick={() => onStatus(item.id, "confirmed")}>
                  <CircleCheck size={16} /> დადასტურება
                </button>
              )}
              {item.status !== "rejected" && (
                <button className="adm-btn adm-btn--red" onClick={() => setRejecting(true)}>
                  <CircleX size={16} /> უარყოფა
                </button>
              )}
              {item.status !== "pending" && (
                <button className="adm-btn" onClick={() => onStatus(item.id, "pending")}>
                  <RotateCcw size={15} /> მოლოდინში დაბრუნება
                </button>
              )}
            </>
          )}
        </footer>
      </aside>
    </>
  );
}

/* ─────────────────────────────────────────────── */
/* Admin panel                                      */
/* ─────────────────────────────────────────────── */

function AdminPanel({ email }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deletedCount, setDeletedCount] = useState(0);
  const [live, setLive] = useState(false);

  const [filter, setFilter] = useState("pending");
  const [period, setPeriod] = useState("all");
  const [service, setService] = useState("");
  const [sort, setSort] = useState("new");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const [openId, setOpenId] = useState(null);
  const [openReject, setOpenReject] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [sound, setSound] = useState(() => localStorage.getItem("adm-sound") !== "off");
  const [now, setNow] = useState(() => Date.now());

  const searchRef = useRef(null);
  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);

  const toast = useCallback((msg, type = "success") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), type === "new" ? 6000 : 3000);
  }, []);

  const load = useCallback(async () => {
    const [{ data, error }, { data: del }] = await Promise.all([
      supabase.from("submissions").select("*").order("created_at", { ascending: false }).limit(2000),
      supabase.from("deleted_count").select("count").maybeSingle(),
    ]);
    if (error) {
      setLoadError(true);
    } else {
      setItems(data || []);
      setLoadError(false);
    }
    if (del) setDeletedCount(del.count);
    setLoading(false);
    setRefreshing(false);
  }, []);

  // initial load + realtime
  useEffect(() => {
    Promise.resolve().then(load);
    const ch = supabase
      .channel("admin-submissions")
      .on("postgres_changes", { event: "*", schema: "public", table: "submissions" }, (p) => {
        if (p.eventType === "INSERT") {
          setItems((prev) => (prev.some((s) => s.id === p.new.id) ? prev : [p.new, ...prev]));
          toast(`ახალი განაცხადი: ${p.new.name || "უსახელო"}`, "new");
          if (soundRef.current) beep();
        } else if (p.eventType === "UPDATE") {
          setItems((prev) => prev.map((s) => (s.id === p.new.id ? { ...s, ...p.new } : s)));
        } else if (p.eventType === "DELETE") {
          setItems((prev) => prev.filter((s) => s.id !== p.old.id));
        }
      })
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    const tick = setInterval(() => setNow(Date.now()), 60000);
    return () => {
      supabase.removeChannel(ch);
      clearInterval(tick);
    };
  }, [load, toast]);

  const pendingCount = useMemo(() => items.filter((s) => s.status === "pending").length, [items]);

  // tab title with pending count
  useEffect(() => {
    document.title = pendingCount ? `(${pendingCount}) ადმინ პანელი` : "ადმინ პანელი";
  }, [pendingCount]);

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape") {
        if (toDelete) setToDelete(null);
        else if (openId) setOpenId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId, toDelete]);

  const today = startOfDay(now);

  const stats = useMemo(() => ({
    pending: pendingCount,
    today: items.filter((s) => new Date(s.created_at).getTime() >= today).length,
    confirmed: items.filter((s) => s.status === "confirmed").length,
    rejected: items.filter((s) => s.status === "rejected").length,
    all: items.length,
  }), [items, pendingCount, today]);

  const services = useMemo(
    () => [...new Set(items.map((s) => s.service).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ka")),
    [items]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    const from = period === "today" ? today : period === "7" ? today - 6 * DAY : period === "30" ? today - 29 * DAY : 0;
    const out = items.filter((s) => {
      if (filter !== "all" && s.status !== filter) return false;
      if (from && new Date(s.created_at).getTime() < from) return false;
      if (service && s.service !== service) return false;
      if (!q) return true;
      const hay = [s.name, s.specialist, s.service, s.message, s.admin_note].join(" ").toLowerCase();
      return hay.includes(q) || (qDigits.length >= 3 && (s.phone || "").replace(/\D/g, "").includes(qDigits));
    });
    if (sort === "old") out.reverse();
    return out;
  }, [items, filter, period, service, query, sort, today]);

  const visible = filtered.slice(0, limit);
  const openItem = openId ? items.find((s) => s.id === openId) : null;

  const resetPaging = () => setLimit(PAGE);

  /* ── actions ── */
  const setStatus = useCallback(async (id, status, reason = "") => {
    const patch = { status, reject_reason: status === "rejected" ? reason || null : null };
    const before = items.find((s) => s.id === id);
    setItems((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch, updated_at: new Date().toISOString() } : s)));
    const { error } = await supabase.from("submissions").update(patch).eq("id", id);
    if (error) {
      setItems((prev) => prev.map((s) => (s.id === id ? before : s)));
      toast("ცვლილება ვერ შეინახა. სცადეთ თავიდან.", "error");
      return;
    }
    toast(status === "confirmed" ? "განაცხადი დადასტურდა" : status === "rejected" ? "განაცხადი უარყოფილია" : "დაბრუნდა მოლოდინში");
    if (status !== "pending") setOpenId(null);
  }, [items, toast]);

  const saveNote = useCallback(async (id, admin_note) => {
    const { error } = await supabase.from("submissions").update({ admin_note: admin_note || null }).eq("id", id);
    if (error) {
      toast("შენიშვნა ვერ შეინახა", "error");
      return;
    }
    setItems((prev) => prev.map((s) => (s.id === id ? { ...s, admin_note: admin_note || null, updated_at: new Date().toISOString() } : s)));
    toast("შენიშვნა შენახულია");
  }, [toast]);

  const doDelete = async () => {
    const id = toDelete.id;
    setDeleting(true);
    const { error } = await supabase.from("submissions").delete().eq("id", id);
    setDeleting(false);
    if (error) {
      toast("წაშლა ვერ მოხერხდა", "error");
      return;
    }
    await supabase.rpc("increment_deleted_count");
    setItems((prev) => prev.filter((s) => s.id !== id));
    setDeletedCount((c) => c + 1);
    setToDelete(null);
    setOpenId(null);
    toast("განაცხადი წაიშალა");
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast("ნომერი დაკოპირდა");
    } catch {
      toast("კოპირება ვერ მოხერხდა", "error");
    }
  };

  const toggleSound = () => {
    const v = !sound;
    setSound(v);
    localStorage.setItem("adm-sound", v ? "on" : "off");
    if (v) beep();
  };

  const refresh = () => {
    setRefreshing(true);
    load();
  };

  const open = (id, reject = false) => {
    setOpenReject(reject);
    setOpenId(id);
  };

  const KPIS = [
    { key: "pending", label: "ელოდება დამუშავებას", value: stats.pending, icon: <Hourglass size={18} />, onClick: () => { setFilter("pending"); setPeriod("all"); } },
    { key: "today", label: "დღეს შემოსული", value: stats.today, icon: <CalendarDays size={18} />, onClick: () => { setFilter("all"); setPeriod("today"); } },
    { key: "confirmed", label: "დადასტურებული", value: stats.confirmed, icon: <CircleCheck size={18} />, onClick: () => { setFilter("confirmed"); setPeriod("all"); } },
    { key: "rejected", label: "უარყოფილი", value: stats.rejected, icon: <CircleX size={18} />, onClick: () => { setFilter("rejected"); setPeriod("all"); } },
    { key: "all", label: "სულ განაცხადი", value: stats.all, icon: <ListChecks size={18} />, onClick: () => { setFilter("all"); setPeriod("all"); } },
  ];
  const activeKpi = period === "today" && filter === "all" ? "today" : period === "all" ? filter : null;

  const TABS = [
    { key: "pending", label: "მოლოდინში", count: stats.pending },
    { key: "confirmed", label: "დადასტურებული", count: stats.confirmed },
    { key: "rejected", label: "უარყოფილი", count: stats.rejected },
    { key: "all", label: "ყველა", count: stats.all },
  ];

  const hour = new Date(now).getHours();
  const greeting = hour < 12 ? "დილა მშვიდობისა" : hour < 18 ? "დღე მშვიდობისა" : "საღამო მშვიდობისა";

  let lastGroup = null;

  return (
    <div className="adm">
      <header className="adm-top">
        <div className="adm-top-in">
          <div className="adm-brand">
            <img src="/logo.webp" alt="" />
            <div>
              <div className="adm-brand-t">ადმინ პანელი</div>
              <div className="adm-brand-s">ირმა ხვიჩიას რეაბილიტაციის ცენტრი</div>
            </div>
          </div>
          <div className="adm-top-sp" />
          <span className={`adm-live ${live ? "adm-live--on" : ""}`} title={live ? "ახალი განაცხადები ავტომატურად ჩნდება" : "ავტომატური განახლება გათიშულია"}>
            <span className="adm-live-dot" /> <span className="adm-live-text">{live ? "Live" : "Offline"}</span>
          </span>
          <button className="adm-icon-btn" onClick={toggleSound} aria-label={sound ? "ხმის გამორთვა" : "ხმის ჩართვა"} title={sound ? "ხმოვანი შეტყობინება ჩართულია" : "ხმოვანი შეტყობინება გამორთულია"}>
            {sound ? <Bell size={18} /> : <BellOff size={18} />}
          </button>
          <button className="adm-icon-btn" onClick={refresh} aria-label="განახლება" title="განახლება">
            <RefreshCw size={18} style={refreshing ? { animation: "adm-rot .8s linear infinite" } : undefined} />
          </button>
          <div className="adm-user">
            <div className="adm-avatar" aria-hidden="true">{initials(email)}</div>
            <span className="adm-user-mail">{email}</span>
            <button className="adm-icon-btn" onClick={() => supabase.auth.signOut()} aria-label="გასვლა" title="გასვლა">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <div className="adm-band" aria-hidden="true" />
      <main className="adm-main">
        <div className="adm-hello">
          <div>
            <h1>{greeting} 👋</h1>
            <p>
              {fmtDate(now, { weekday: true })} ·{" "}
              {stats.pending ? `${stats.pending} განაცხადი ელოდება დამუშავებას` : "ყველა განაცხადი დამუშავებულია"}
            </p>
          </div>
          <button className="adm-btn" onClick={() => exportCsv(filtered)} disabled={!filtered.length}>
            <Download size={16} /> Excel / CSV
          </button>
        </div>

        <section className="adm-kpis" aria-label="სტატისტიკა">
          {KPIS.map((k) => (
            <button key={k.key} className={`adm-kpi adm-kpi--${k.key} ${activeKpi === k.key ? "adm-kpi--active" : ""} ${k.key === "pending" && k.value ? "adm-kpi--hot" : ""}`}
              onClick={() => { k.onClick(); resetPaging(); }}>
              <div className="adm-kpi-ic">{k.icon}</div>
              <div className="adm-kpi-v">{loading ? "–" : k.value}</div>
              <div className="adm-kpi-l">{k.label}</div>
            </button>
          ))}
        </section>

        <section className="adm-panel">
          <div className="adm-tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t.key} role="tab" aria-selected={filter === t.key}
                className={`adm-tab adm-tab--${t.key} ${filter === t.key ? "adm-tab--on" : ""}`}
                onClick={() => { setFilter(t.key); resetPaging(); }}>
                {t.label}
                <span className={`adm-count ${t.key === "pending" && t.count ? "adm-count--hot" : ""}`}>{t.count}</span>
              </button>
            ))}
          </div>

          <div className="adm-toolbar">
            <label className="adm-search">
              <Search size={16} />
              <input ref={searchRef} value={query} onChange={(e) => { setQuery(e.target.value); resetPaging(); }}
                placeholder="ძებნა: სახელი, ტელეფონი, სერვისი..." aria-label="ძებნა" />
              {query ? (
                <button className="adm-icon-btn" style={{ position: "absolute", right: 3, top: 2, width: 32, height: 32 }} onClick={() => setQuery("")} aria-label="გასუფთავება"><X size={15} /></button>
              ) : <span className="adm-kbd">/</span>}
            </label>
            <select className="adm-select" value={period} onChange={(e) => { setPeriod(e.target.value); resetPaging(); }} aria-label="პერიოდი">
              <option value="all">ნებისმიერი დრო</option>
              <option value="today">დღეს</option>
              <option value="7">ბოლო 7 დღე</option>
              <option value="30">ბოლო 30 დღე</option>
            </select>
            <select className="adm-select" value={service} onChange={(e) => { setService(e.target.value); resetPaging(); }} aria-label="სერვისი">
              <option value="">ყველა სერვისი</option>
              {services.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="adm-select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="დალაგება">
              <option value="new">ჯერ ახალი</option>
              <option value="old">ჯერ ძველი</option>
            </select>
          </div>

          <div className="adm-head" aria-hidden="true">
            <span>სტატუსი</span><span>პაციენტი</span><span>ტელეფონი</span><span>სერვისი / სპეციალისტი</span>
            <span className="adm-col-time">დრო</span><span>მოქმედება</span>
          </div>

          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="adm-row" style={{ cursor: "default" }}>
                <div className="adm-skel" style={{ width: 90 }} />
                <div className="adm-skel" style={{ width: "70%" }} />
                <div className="adm-skel" style={{ width: 110 }} />
                <div className="adm-skel" style={{ width: "60%" }} />
                <div className="adm-skel adm-col-time" style={{ width: 70 }} />
                <div />
              </div>
            ))
          ) : loadError ? (
            <div className="adm-empty">
              <div className="adm-empty-ic" style={{ background: "var(--red-soft)", color: "var(--red)" }}><TriangleAlert size={26} /></div>
              <h3>მონაცემები ვერ ჩაიტვირთა</h3>
              <p>შეამოწმეთ ინტერნეტი და სცადეთ თავიდან.</p>
              <button className="adm-btn adm-btn--primary" style={{ marginTop: 14 }} onClick={refresh}><RefreshCw size={15} /> თავიდან ცდა</button>
            </div>
          ) : !filtered.length ? (
            <div className="adm-empty">
              <div className="adm-empty-ic">{filter === "pending" && !query ? <Sparkles size={26} /> : <Inbox size={26} />}</div>
              <h3>{filter === "pending" && !query && period === "all" && !service ? "ყველაფერი დამუშავებულია!" : "განაცხადები ვერ მოიძებნა"}</h3>
              <p>{filter === "pending" && !query && period === "all" && !service ? "ახალი განაცხადი შემოსვლისთანავე აქ გამოჩნდება." : "შეცვალეთ ფილტრი ან საძიებო სიტყვა."}</p>
            </div>
          ) : (
            visible.map((s) => {
              const g = groupLabel(s.created_at, today);
              const header = g !== lastGroup ? <div className="adm-group">{g}</div> : null;
              lastGroup = g;
              const fresh = isFresh(s, now);
              return (
                <div key={s.id}>
                  {header}
                  <div className={`adm-row ${fresh ? "adm-row--new" : ""} ${openId === s.id ? "adm-row--sel" : ""}`}
                    onClick={() => open(s.id)} role="button" tabIndex={0}
                    onKeyDown={(e) => { if (e.key === "Enter") open(s.id); }}>
                    <div className="adm-col-status"><StatusPill status={s.status} /></div>
                    <div className="adm-col-name" style={{ minWidth: 0 }}>
                      <div className="adm-row-name"><span className="adm-ell">{s.name || "უსახელო"}</span>{fresh && <span className="adm-new">ახალი</span>}</div>
                      {(s.message || s.admin_note) && (
                        <div className="adm-row-sub">{s.admin_note ? `📝 ${s.admin_note}` : s.message}</div>
                      )}
                    </div>
                    <div className="adm-col-phone adm-row-phone">
                      <a href={telHref(s.phone)} onClick={(e) => e.stopPropagation()}>{s.phone}</a>
                    </div>
                    <div className="adm-col-svc" style={{ minWidth: 0 }}>
                      <div className="adm-row-sub" style={{ color: "var(--ink)", fontWeight: 600 }}>{s.service || "—"}</div>
                      {s.specialist && <div className="adm-row-sub">{s.specialist}</div>}
                    </div>
                    <div className="adm-col-time adm-row-time" title={fmtFull(s.created_at)}>
                      {relTime(s.created_at, now)}
                      <div style={{ fontSize: 11.5, color: "var(--ink-3)" }}>{fmtTime(s.created_at)}</div>
                    </div>
                    <div className="adm-col-actions adm-row-actions" onClick={(e) => e.stopPropagation()}>
                      <a className="adm-icon-btn" href={telHref(s.phone)} aria-label="დარეკვა" title="დარეკვა"><Phone size={17} /></a>
                      {s.status === "pending" && (
                        <>
                          <button className="adm-icon-btn adm-icon-btn--ok" onClick={() => setStatus(s.id, "confirmed")} aria-label="დადასტურება" title="დადასტურება"><Check size={18} /></button>
                          <button className="adm-icon-btn adm-icon-btn--no" onClick={() => open(s.id, true)} aria-label="უარყოფა" title="უარყოფა"><X size={18} /></button>
                        </>
                      )}
                      <button className="adm-icon-btn" onClick={() => open(s.id)} aria-label="დეტალები" title="დეტალები"><ChevronRight size={18} /></button>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {filtered.length > limit && (
            <div className="adm-more">
              <button className="adm-btn" onClick={() => setLimit((l) => l + PAGE)}>
                მეტის ჩვენება ({filtered.length - limit})
              </button>
            </div>
          )}

          <div className="adm-foot">
            <span>ნაჩვენებია {Math.min(limit, filtered.length)} / {filtered.length}</span>
            <span>სულ წაშლილი: {deletedCount} · მოკლე ბრძანებები: <b>/</b> ძებნა, <b>Esc</b> დახურვა</span>
          </div>
        </section>
      </main>

      {openItem && (
        <Drawer key={openItem.id} item={openItem} startReject={openReject} now={now}
          onClose={() => setOpenId(null)} onStatus={setStatus} onNote={saveNote}
          onDelete={(it) => setToDelete(it)} onCopy={copy} />
      )}

      {toDelete && (
        <ConfirmDialog
          title="განაცხადის წაშლა"
          text={`${toDelete.name || "განაცხადი"} სამუდამოდ წაიშლება. ამ მოქმედების გაუქმება შეუძლებელია.`}
          confirmLabel="წაშლა" busy={deleting}
          onConfirm={doDelete} onCancel={() => setToDelete(null)} />
      )}

      <Toasts items={toasts} />
    </div>
  );
}

/* ─────────────────────────────────────────────── */
/* Root                                             */
/* ─────────────────────────────────────────────── */

export default function AdminRoot() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s ?? null));
    // საიტზე დაბრუნება, დახურვა ან სხვა მისამართზე გადასვლა ასრულებს სესიას
    const signOut = () => supabase.auth.signOut({ scope: "local" });
    window.addEventListener("pagehide", signOut);
    return () => {
      window.removeEventListener("pagehide", signOut);
      subscription.unsubscribe();
      signOut();
    };
  }, []);

  if (!supabase) {
    return (
      <div className="adm adm-center">
        სერვერთან კავშირი არ არის კონფიგურირებული. გთხოვთ დაუკავშირდეთ საიტის ადმინისტრატორს.
      </div>
    );
  }

  if (session === undefined) {
    return (
      <div className="adm adm-center" aria-label="იტვირთება">
        <span className="adm-spin" style={{ width: 28, height: 28, color: "var(--navy-2)" }} />
      </div>
    );
  }

  return session ? <AdminPanel email={session.user?.email || ""} /> : <LoginScreen />;
}
