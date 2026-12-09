// Displays question or answer content: text, image and/or audio
export default function ContentView({ content, size = 'large' }) {
  return (
    <div className={`content-view ${size}`}>
      {content.text.trim() && <p className="content-text">{content.text}</p>}
      {content.image && <img src={content.image} alt="" />}
      {content.audio && <audio src={content.audio} controls />}
    </div>
  )
}
