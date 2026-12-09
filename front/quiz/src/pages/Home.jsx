import { Link } from 'react-router-dom'
import heroImg from '../assets/hero.png'
import { useAuth } from '../AuthContext'

const FEATURES = ['Many topics', 'Track your score', 'Play with friends', 'Free to use']

export default function Home() {
  const { user } = useAuth()

  return (
    <>
      <section id="center">
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <span className="mark" aria-hidden="true">?</span>
        </div>
        <div>
          <h1>{user ? `Welcome back, ${user.username}!` : 'Welcome to Quiz'}</h1>
          <p className="tagline">
            Test your knowledge, learn something new every day and challenge
            your friends.
          </p>
        </div>
        <div className="actions">
          <Link to="/create" className="btn btn-primary">
            Create
          </Link>
          <Link to="/host" className="btn btn-primary">
            Host
          </Link>
          <Link to="/play" className="btn btn-primary">
            Play
          </Link>
        </div>
      </section>

      <div className="ticks"></div>

      <section id="next-steps">
        <div id="about">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#social-icon"></use>
          </svg>
          <h2>About us</h2>
          <p>
            We are a small team who love learning and a good challenge. We
            built Quiz to make learning fun: short quizzes you can play
            anywhere, any time.
          </p>
          <p>
            Our goal is simple: help you discover new facts, keep your mind
            sharp and have a good time doing it.
          </p>
        </div>
        <div id="features">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#documentation-icon"></use>
          </svg>
          <h2>What you get</h2>
          <p>Create a free account and start playing right away.</p>
          <ul>
            {FEATURES.map((f) => (
              <li key={f}>
                <span className="chip">{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="ticks"></div>
      <footer id="spacer">© {new Date().getFullYear()} Quiz</footer>
    </>
  )
}
