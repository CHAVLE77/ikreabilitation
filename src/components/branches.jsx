import { useEffect, useRef, useState } from "react";
import { Clock, MapPin, Navigation, Phone } from "lucide-react";
import { MAP_H, MAP_W, STREETS } from "../../data/branchMaps";
import "../branches.css";

/* ფილიალები: ახლის დასამატებლად საკმარისია ერთი ჩანაწერი აქ */
const BRANCHES = [
  {
    id: "batumi",
    city: "ბათუმი",
    kind: "მთავარი ფილიალი",
    address: "ექვთიმე თაყაიშვილის 58",
    phone: "+995 32 2 423 864",
    hours: "09:00 – 19:00",
    lat: 41.6410399,
    lng: 41.6282323,
    embed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3000.0!2d41.6282323!3d41.6410399!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x406787123775ff67%3A0x87dba33f22dd4919!2sIrma%20Khvichia%20Rehabilitation%20Center!5e0!3m2!1sen!2sge!4v1740000000000",
  },
  {
    id: "keda",
    city: "ქედა",
    kind: "ფილიალი",
    address: "შოთა რუსთაველის 7",
    phone: "+995 32 2 555 321",
    hours: "09:00 – 18:00",
    lat: 41.596931,
    lng: 41.937229,
    embed: "https://www.google.com/maps?q=41.596931,41.937229&output=embed",
  },
  {
    id: "khulo",
    city: "ხულო",
    kind: "ფილიალი",
    address: "მ. აბაშიძის პირველი შესახვევი 3",
    phone: "+995 32 2 555 321",
    hours: "09:00 – 18:00",
    lat: 41.64328,
    lng: 42.312358,
    embed: "https://www.google.com/maps?q=41.643280,42.312358&output=embed",
  },
];

const directionsUrl = (b) => `https://www.google.com/maps/dir/?api=1&destination=${b.lat},${b.lng}`;

/* ─── რუკა ───
   ჯერ ჩვენივე დახატული რუკა ჩანს (ერთი პატარა ფაილი, scripts/branchMaps.mjs).
   Google-ის მძიმე ინტერაქტიული რუკა მხოლოდ მოთხოვნისას იტვირთება. */
function BranchMap({ branch }) {
  const boxRef = useRef(null);
  const [size, setSize] = useState("");
  const [live, setLive] = useState(false);
  const [liveReady, setLiveReady] = useState(false);

  useEffect(() => {
    if (!live) return;
    let timer;
    const ro = new ResizeObserver(([e]) => {
      clearTimeout(timer);
      timer = setTimeout(() => setSize(`${Math.round(e.contentRect.width)}x${Math.round(e.contentRect.height)}`), 150);
    });
    ro.observe(boxRef.current);
    return () => { clearTimeout(timer); ro.disconnect(); };
  }, [live]);

  return (
    <div className="br-map" ref={boxRef}>
      <div className="br-drawn" style={{ width: MAP_W, height: MAP_H }} aria-hidden="true">
        <img src={`/maps/${branch.id}.svg`} alt="" width={MAP_W} height={MAP_H} loading="lazy" decoding="async" draggable={false} />
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} width={MAP_W} height={MAP_H}>
          {STREETS[branch.id].map(([name, x, y, angle, main]) => (
            <text key={name} className={main ? "br-street br-street--main" : "br-street"} transform={`translate(${x} ${y}) rotate(${angle})`} dy="0.35em">
              {name}
            </text>
          ))}
        </svg>
      </div>
      <span className="br-pin" aria-hidden="true">
        <MapPin size={52} strokeWidth={1.4} />
      </span>

      {live && size && (
        <iframe
          // Google-ის რუკა ზომის ცვლილებას ვერ ერგება, ამიტომ თავიდან იხატება
          key={size}
          src={branch.embed}
          title={`${branch.city}: ინტერაქტიული რუკა`}
          className={`br-live ${liveReady ? "br-live--ready" : ""}`}
          onLoad={() => setLiveReady(true)}
        />
      )}

      {!liveReady && (
        <>
          <button type="button" className="br-open-map" disabled={live} onClick={() => setLive(true)}>
            {live ? "იტვირთება…" : "ინტერაქტიული რუკა"}
          </button>
          <a className="br-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
            © OpenStreetMap
          </a>
        </>
      )}
    </div>
  );
}

export default function Branches() {
  const [selectedId, setSelectedId] = useState(BRANCHES[0].id);
  const selected = BRANCHES.find((b) => b.id === selectedId);

  return (
    <div className="br-root">
      <div className="br-side">
        <h3 className="br-title">ჩვენი ფილიალები</h3>
        <ul className="br-list">
          {BRANCHES.map((b) => {
            const open = b.id === selectedId;
            return (
              <li key={b.id} className={`br-item ${open ? "br-item--open" : ""}`}>
                <button
                  type="button"
                  className="br-row"
                  aria-expanded={open}
                  aria-controls={`br-${b.id}`}
                  onClick={() => setSelectedId(b.id)}
                >
                  <MapPin size={20} strokeWidth={2} className="br-row-pin" aria-hidden="true" />
                  <span className="br-row-text">
                    <span className="br-city">{b.city}</span>
                    <span className="br-kind">{b.kind}</span>
                  </span>
                </button>
                <div className="br-fold" id={`br-${b.id}`} inert={!open}>
                  <div className="br-fold-in">
                    <p className="br-address">{b.address}</p>
                    <p className="br-hours">
                      <Clock size={15} strokeWidth={2} aria-hidden="true" />
                      {b.hours}
                    </p>
                    <div className="br-actions">
                      <a className="br-btn br-btn--main" href={directionsUrl(b)} target="_blank" rel="noopener noreferrer">
                        <Navigation size={15} strokeWidth={2.2} aria-hidden="true" />
                        მარშრუტი
                      </a>
                      <a className="br-btn" href={`tel:${b.phone.replace(/\s/g, "")}`}>
                        <Phone size={15} strokeWidth={2.2} aria-hidden="true" />
                        {b.phone}
                      </a>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <BranchMap key={selected.id} branch={selected} />
    </div>
  );
}
