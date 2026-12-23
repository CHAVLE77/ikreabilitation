// ცენტრის საკუთარი ფოტოები (/team/) საიტზე ვერტიკალური 4:5 ვერსიით ჩანს,
// რომ ზედმეტად არ მიიზუმოს. სხვა სურათები უცვლელია.
export default function TeamPhoto({ src, alt, style, loading = "lazy" }) {
  const source = src.startsWith("/team/") ? src.replace("/team/", "/team/portrait/") : src;
  return <img src={source} alt={alt} loading={loading} style={style} />;
}
