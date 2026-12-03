export default function PageIntro({ label, title, children }) {
  return (
    <header className="page-intro">
      <div className="shell">
        {label && <p className="eyebrow">{label}</p>}
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
    </header>
  );
}
