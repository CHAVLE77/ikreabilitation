import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import "./chat.css";

// ფანჯარა მხოლოდ პირველ დაჭერაზე იტვირთება, რომ საიტი არ დამძიმდეს
const ChatPanel = lazy(() => import("./ChatPanel").catch(() => ({ default: ChatUnavailable })));

// ფაილი ვერ ჩაიტვირთა (ინტერნეტი გაწყდა ან საიტი ამასობაში განახლდა):
// ვიზიტორი კონტაქტის გვერდზე გადადის, საიტი კი არ ითიშება
function ChatUnavailable() {
  useEffect(() => { window.location.assign("/contact"); }, []);
  return null;
}

export default function ChatLauncher() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const buttonRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);

  // დახურვის შემდეგ კლავიატურის ფოკუსი ღილაკს უბრუნდება
  useEffect(() => {
    if (loaded && !open) buttonRef.current?.focus({ preventScroll: true });
  }, [loaded, open]);

  return (
    <div className="ikr-chat">
      <button
        ref={buttonRef}
        type="button"
        className={`ikr-chat-fab ${open ? "is-hidden" : ""}`}
        onClick={() => { setLoaded(true); setOpen(true); }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="გახსენით ჩატი ასისტენტთან"
      >
        <MessageCircle size={26} strokeWidth={2.2} aria-hidden="true" />
        <span className="ikr-chat-fab-text">რით დაგეხმაროთ?</span>
      </button>

      {loaded && (
        <Suspense fallback={null}>
          <ChatPanel open={open} onClose={close} />
        </Suspense>
      )}
    </div>
  );
}
