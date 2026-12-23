export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <span className="footer-brand">TaskFlow – Smart Task Management System</span>
        <span className="footer-divider" aria-hidden="true">·</span>
        <span className="footer-credit">Designed &amp; Developed by <strong>Ashirbad Pattnaik</strong></span>
        <span className="footer-divider" aria-hidden="true">·</span>
        <span className="footer-year">© {currentYear}</span>
      </div>
    </footer>
  )
}
