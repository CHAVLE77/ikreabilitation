import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        padding: "120px 24px 60px",
        textAlign: "center",
        color: "#fff",
        background: "linear-gradient(160deg, #0F1E5A, #213989)",
      }}
    >
      <h1 style={{ fontSize: "clamp(26px, 5vw, 42px)", fontWeight: 800, margin: 0 }}>
        გვერდი ვერ მოიძებნა
      </h1>
      <p style={{ margin: 0, opacity: 0.8 }}>შესაძლოა ბმული შეიცვალა ან არასწორად აიკრიფა.</p>
      <Link
        to="/"
        style={{ padding: "12px 24px", borderRadius: 12, background: "#FBBF24", color: "#0F1E5A", fontWeight: 700, textDecoration: "none" }}
      >
        მთავარ გვერდზე დაბრუნება
      </Link>
    </main>
  );
}
