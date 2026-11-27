// Requests outside any locale (rare; middleware redirects most) land here.
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, background: "#f6f2ec", color: "#1b1916" }}>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontWeight: 400, fontSize: "2.5rem" }}>Page not found</h1>
          <a href="/en" style={{ color: "inherit" }}>Return home</a>
        </div>
      </body>
    </html>
  );
}
