import { SERVICES } from "../../../data/services";
import { STAFF, ROLES } from "../../../data/staff";

const PAGES = {
  "/services": "სერვისების ნახვა",
  "/team": "გუნდის გაცნობა",
  "/gallery": "ფოტოების ნახვა",
  "/fizio": "ფიზიოთერაპია",
  "/fizikuri": "ფიზიკური თერაპია",
  "/about": "ცენტრის შესახებ",
  "/contact": "კონტაქტი და რუკა",
};

export const PHONES = [
  { label: "595 20 18 11", href: "tel:+995595201811" },
  { label: "032 2 423 864", href: "tel:+995322423864" },
];

function toAction(tag) {
  const [kind, arg = ""] = tag.trim().split(/\s+/, 2);
  if (kind === "call") return { kind };
  if (kind === "page") return Object.hasOwn(PAGES, arg) ? { kind, to: arg, label: PAGES[arg] } : null;
  if (kind !== "book") return null;

  const [key, value] = arg.split("=");
  if (key === "service") {
    const service = SERVICES.find((s) => String(s.id) === value);
    if (service) return { kind, service: service.title };
  }
  if (key === "specialist") {
    const person = STAFF.find((p) => String(p.id) === value);
    if (person) return { kind, specialist: person.name };
  }
  if (key === "role" && Object.hasOwn(ROLES, value)) return { kind, specialist: ROLES[value] };
  return { kind };
}

// პასუხის ბოლოს [[...]] ნიშნები ღილაკებად იქცევა. უცნობი ნიშანი უბრალოდ ქრება,
// ამიტომ მოდელი ვერასდროს გახსნის სხვა მისამართს.
export function splitReply(raw) {
  const actions = [];
  const text = raw
    .replace(/\[\[([^\]]*)\]\]/g, (_m, tag) => {
      const action = toAction(tag);
      if (action && !actions.some((a) => a.kind === action.kind && a.to === action.to)) actions.push(action);
      return "";
    })
    .replace(/\[\[?[^\]]*\]?$/, "") // ნიშანი, რომელიც ჯერ ბოლომდე არ მოსულა
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .trim();
  return { text, actions: actions.slice(0, 3) };
}
