import { useState } from "react";
import { ArrowUpRight, Heart, Star } from "lucide-react";
import "../googleReview.css";

/* კლინიკის იდენტიფიკატორი Google Maps-ზე */
const PLACE_ID = "ChIJZ_91NxKHZ0ARGUndIj-j24c";
const WRITE_URL = `https://search.google.com/local/writereview?placeid=${PLACE_ID}`;
const READ_URL = `https://search.google.com/local/reviews?placeid=${PLACE_ID}`;

/* კომპიუტერზე არჩეულ ვარსკვლავს ბმულის ბოლო რიცხვით ვცდილობთ გადავცეთ. ეს
   Google-ის არაოფიციალური გზაა: თუ აღარ იმუშავებს, ფორმა მაინც გაიხსნება.
   ტელეფონზე იგივე ბმული ფორმის ნაცვლად ძიებას ხსნის, ამიტომ იქ ჩვეულებრივია. */
const isPhone = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const rateUrl = (n) =>
  !n || isPhone()
    ? WRITE_URL
    : `https://www.google.com/search?hl=ka&q=${encodeURIComponent("ირმა ხვიჩიას რეაბილიტაციის ცენტრი")}&ludocid=9789597706583099673#lrd=0x406787123775ff67:0x87dba33f22dd4919,3,${n}`;

/* არჩეული შეფასება ამ მოწყობილობაზე ინახება და განახლებისას არ ქრება */
const STORE_KEY = "ikr-google-rating";
const readRating = () => {
  try {
    const n = Number(localStorage.getItem(STORE_KEY));
    return n >= 1 && n <= 5 ? Math.round(n) : 0;
  } catch {
    return 0;
  }
};

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/* ყველა შეფასება, დაბალიც, ერთსა და იმავე ადგილას მიდის.
   გამოქვეყნება მხოლოდ თვითონ მომხმარებელს შეუძლია, თავისი Google-ანგარიშით. */
export default function GoogleReview() {
  const [rating, setRating] = useState(readRating);
  const [hovered, setHovered] = useState(0);
  const shown = hovered || rating;
  const rate = (n) => {
    setRating(n);
    try {
      localStorage.setItem(STORE_KEY, String(n));
    } catch {
      /* localStorage მიუწვდომელია: არჩევანი მხოლოდ ამ ვიზიტზე დარჩება */
    }
  };

  return (
    <section className="gr-root" aria-labelledby="gr-title">
      <div className="gr-text">
        <h3 className="gr-title" id="gr-title">შეაფასეთ ჩვენი კლინიკა</h3>
        <p className="gr-sub">
          აირჩიეთ ვარსკვლავები და შეფასება Google-ზე გამოაქვეყნეთ. ის სხვა ოჯახებს არჩევანში დაეხმარება.
        </p>
        <a className="gr-read" href={READ_URL} target="_blank" rel="noopener noreferrer">
          სხვების შეფასებები
          <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
        </a>
      </div>

      <div className="gr-rate">
        <div className="gr-ask" aria-live="polite">
          {rating ? (
            <p className="gr-thanks">
              <Heart size={20} strokeWidth={2} aria-hidden="true" />
              მადლობა შეფასებისთვის!
            </p>
          ) : (
            <p className="gr-legend">რამდენ ვარსკვლავს დაგვიწერთ?</p>
          )}
        </div>
        <div className="gr-stars" role="group" aria-label="შეფასება ვარსკვლავებით" onPointerLeave={() => setHovered(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <a
              key={n}
              href={rateUrl(n)}
              target="_blank"
              rel="noopener noreferrer"
              className={`gr-star ${n <= shown ? "gr-star--on" : ""}`}
              aria-label={`${n} ვარსკვლავი, იხსნება Google-ის ფანჯარა`}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(n)}
              onClick={() => rate(n)}
            >
              <Star size={44} strokeWidth={1.5} aria-hidden="true" />
            </a>
          ))}
        </div>
        <a className="gr-btn" href={rateUrl(rating)} target="_blank" rel="noopener noreferrer">
          <GoogleMark />
          {rating ? "გაგრძელება Google-ზე" : "Google-ზე შეფასება"}
        </a>
        <p className="gr-hint">
          {rating
            ? `Google-ის ფანჯარაში ${rating} ვარსკვლავი დაადასტურეთ და გამოაქვეყნეთ.`
            : "ვარსკვლავზე დაჭერით Google-ის ფანჯარა გაიხსნება"}
        </p>
      </div>
    </section>
  );
}
