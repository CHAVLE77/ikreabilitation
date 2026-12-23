import { BOOKING_PATH } from "../../booking";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUp, CalendarCheck, Phone, X } from "lucide-react";
import { MAX_MESSAGE, MAX_TURNS } from "../../../data/chatLimits";
import { PHONES, splitReply } from "./actions";
import { STARTERS } from "./readyAnswers";
import { findAnswer } from "./localAnswer";

const GREETING =
  "გამარჯობა! მე ცენტრის AI ასისტენტი ვარ. სიამოვნებით გიპასუხებთ კითხვებზე და ვიზიტის დაჯავშნაშიც დაგეხმარებით. რა გაინტერესებთ?";

const ERRORS = {
  slow_down: "ცოტა ხანი დამჭირდება, შეტყობინებები ძალიან სწრაფად მოდის. სცადეთ ერთ წუთში.",
  busy: "ახლა ბევრი ვიზიტორი მწერს. სცადეთ ერთ წუთში ან დაგვირეკეთ.",
  refused: "ამ კითხვაზე აქ ვერ გიპასუხებთ. ცენტრის თანამშრომლები ტელეფონით სიამოვნებით დაგეხმარებიან.",
  unavailable: "ამ კითხვაზე ახლა ვერ გიპასუხებთ. დაგვირეკეთ ან დატოვეთ განაცხადი ფორმაში და თავად დაგიკავშირდებით.",
  failed: "პასუხი ვერ მოვიდა. შეამოწმეთ ინტერნეტი და სცადეთ თავიდან, ან დაგვირეკეთ.",
};

const isPhoneScreen = () => window.matchMedia("(max-width: 640px)").matches;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

async function ask(messages, signal, onText) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
    signal,
  });
  if (!res.ok || !res.body) {
    const { error } = await res.json().catch(() => ({}));
    return error ?? "failed";
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return "failed"; // ნაკადი {done}-ის გარეშე გაწყდა
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      const data = JSON.parse(line);
      if (data.text) onText(data.text);
      if (data.error) return data.error;
      if (data.done) return null;
    }
  }
}

function Actions({ actions, onBook, onPage }) {
  if (!actions.length) return null;
  return (
    <div className="ikr-chat-actions">
      {actions.map((a) => {
        if (a.kind === "call") {
          return PHONES.map((p) => (
            <a key={p.href} className="ikr-chat-action" href={p.href}>
              <Phone size={16} aria-hidden="true" /> {p.label}
            </a>
          ));
        }
        if (a.kind === "page") {
          return (
            <button key={a.to} type="button" className="ikr-chat-action" onClick={() => onPage(a.to)}>
              {a.label}
            </button>
          );
        }
        return (
          <button key="book" type="button" className="ikr-chat-action is-main" onClick={() => onBook(a)}>
            <CalendarCheck size={16} aria-hidden="true" /> დაჯავშნის ფორმის გახსნა
          </button>
        );
      })}
    </div>
  );
}

export default function ChatPanel({ open, onClose }) {
  const navigate = useNavigate();
  const [greeted, setGreeted] = useState(() => calm());
  // { role, content, error? } — მხოლოდ მეხსიერებაში, გვერდის დახურვისას იშლება
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef(null);
  const closeRef = useRef(null);
  const logRef = useRef(null);
  const abortRef = useRef(null);

  // გახსნისას ასისტენტი ჯერ "წერს", მერე ჩნდება მისალმება
  useEffect(() => {
    if (greeted) return;
    const timer = setTimeout(() => setGreeted(true), 900);
    return () => clearTimeout(timer);
  }, [greeted]);

  useEffect(() => {
    if (!open) return;
    // ტელეფონზე კლავიატურა რომ მაშინვე არ ამოხტეს, ფოკუსი დახურვის ღილაკზეა
    (isPhoneScreen() ? closeRef : inputRef).current?.focus({ preventScroll: true });
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // ახალ ტექსტს მივყვებით, თუ ვიზიტორი ზემოთ არ ასულა წასაკითხად
  const stick = useRef(true);
  useEffect(() => {
    const log = logRef.current;
    if (log && stick.current && messages.length) log.scrollTop = log.scrollHeight;
  }, [messages, busy, open]);

  const send = async (text, readyAnswer) => {
    const question = text.trim();
    if (!question || busy || question.length > MAX_MESSAGE) return;

    const history = messages.filter((m) => !m.error && m.content);
    const next = [...history, { role: "user", content: question }];
    stick.current = true;
    setGreeted(true);
    setDraft("");
    setBusy(true);
    setMessages((all) => [...all, { role: "user", content: question }, { role: "assistant", content: "" }]);

    const patchLast = (patch) =>
      setMessages((all) => all.map((m, i) => (i === all.length - 1 ? { ...m, ...patch(m) } : m)));

    if (readyAnswer) {
      await new Promise((resolve) => setTimeout(resolve, calm() ? 0 : 600));
      patchLast(() => ({ content: readyAnswer }));
      setBusy(false);
      return;
    }

    abortRef.current = new AbortController();
    let error;
    let started = false;
    try {
      error = await ask(
        next.slice(-MAX_TURNS).map(({ role, content }) => ({ role, content })),
        abortRef.current.signal,
        (piece) => {
          started = true;
          patchLast((m) => ({ content: m.content + piece }));
        }
      );
    } catch (err) {
      if (err.name === "AbortError") return;
      error = "failed";
    }
    if (error) {
      // AI ვერ გვპასუხობს: საიტის მონაცემებიდან აწყობილი პასუხი შეცდომას სჯობს
      const backup = !started && !["refused", "slow_down"].includes(error) ? findAnswer(question) : null;
      patchLast(() => (backup ? { content: backup } : { error: ERRORS[error] ?? ERRORS.failed }));
    }
    setBusy(false);
    if (!isPhoneScreen()) inputRef.current?.focus({ preventScroll: true });
  };

  const goTo = (path) => {
    onClose();
    navigate(path);
  };

  const book = ({ service, specialist } = {}) => {
    try {
      if (service) sessionStorage.setItem("selectedService", service);
      if (specialist) sessionStorage.setItem("selectedSpecialist", specialist);
    } catch {
      /* sessionStorage მიუწვდომელია: ფორმა უბრალოდ ცარიელი გაიხსნება */
    }
    goTo(BOOKING_PATH);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    send(draft);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !isPhoneScreen()) {
      e.preventDefault();
      send(draft);
    }
  };

  return (
    <section
      className="ikr-chat-panel"
      role="dialog"
      aria-label="ჩატი ცენტრის AI ასისტენტთან"
      hidden={!open}
    >
      <header className="ikr-chat-head">
        <img src="/logo-50.webp" alt="" width="40" height="40" />
        <div>
          <h2>ცენტრის ასისტენტი</h2>
          <p>AI გიპასუხებთ ნებისმიერ დროს</p>
        </div>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="ჩატის დახურვა">
          <X size={22} aria-hidden="true" />
        </button>
        <span className={`ikr-chat-line ${busy || !greeted ? "is-busy" : ""}`} aria-hidden="true" />
      </header>

      <div
        className="ikr-chat-log"
        ref={logRef}
        role="log"
        aria-busy={busy}
        tabIndex={0}
        aria-label="საუბარი"
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
      >
        <div className="ikr-chat-msg">{greeted ? GREETING : <span className="ikr-chat-wait">წერს…</span>}</div>

        {greeted && messages.length === 0 && (
          <div className="ikr-chat-starters">
            {STARTERS.map(({ question, answer }) => (
              <button key={question} type="button" onClick={() => send(question, answer)}>{question}</button>
            ))}
          </div>
        )}

        {messages.map((m, i) => {
          if (m.role === "user") return <div key={i} className="ikr-chat-msg is-user">{m.content}</div>;
          const { text, actions } = splitReply(m.content);
          const writing = busy && i === messages.length - 1;
          return (
            <div key={i} className="ikr-chat-turn">
              {(text || writing) && (
                <div className="ikr-chat-msg">{text || <span className="ikr-chat-wait">წერს…</span>}</div>
              )}
              {m.error && <div className="ikr-chat-msg is-error" role="alert">{m.error}</div>}
              {!writing && (
                <Actions
                  actions={m.error ? [{ kind: "book" }, { kind: "call" }] : actions}
                  onBook={book}
                  onPage={goTo}
                />
              )}
            </div>
          );
        })}
      </div>

      <form className="ikr-chat-form" onSubmit={onSubmit}>
        <div className="ikr-chat-field">
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={MAX_MESSAGE}
            placeholder="დაწერეთ კითხვა"
            aria-label="თქვენი კითხვა"
          />
          <button type="submit" disabled={busy || !draft.trim()} aria-label="გაგზავნა">
            <ArrowUp size={20} strokeWidth={2.6} aria-hidden="true" />
          </button>
        </div>
        <p>AI შეიძლება შეცდეს და ექიმს ვერ ცვლის. პირად და სამედიცინო მონაცემებს აქ ნუ დაწერთ.</p>
      </form>
    </section>
  );
}
