// Shared frame for simple pages: title + content, followed by the same
// ticks/footer as the Home page.
export default function PageLayout({ title, children }) {
  return (
    <>
      <section id="center">
        <h1>{title}</h1>
        {children}
      </section>
      <div className="ticks"></div>
      <footer id="spacer">© {new Date().getFullYear()} Quiz</footer>
    </>
  )
}
