import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import heroImg from '../assets/hero.png'
import { useAuth } from '../AuthContext'

const FEATURES = ['Many topics', 'Track your score', 'Play with friends', 'Free to use']

export default function Home() {
  const { user } = useAuth()
  const [contactMail, setContactMail] = useState(null)

  useEffect(() => {
    api
      .config()
      .then((c) => setContactMail(c.contact_mail))
      .catch(() => {}) // without the backend the contact line is just hidden
  }, [])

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
            We are a small team of developers (me and claude).
            We wanted to create a fun, free to use Quiz game to play with friends and family. We hope you enjoy it!
          </p>
          <p>
            Our goal is simple: help you discover new facts, keep your mind
            sharp and have a good time doing it.
          </p>
          {contactMail && (
            <>
              <br />
              <p>
                Share suggestions, errors and feedback with us via email
                <br />
                <a href={`mailto:${contactMail}`}>{contactMail}</a>
              </p>
            </>
          )}
        </div>
        <div id="features">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#documentation-icon"></use>
          </svg>
          <h2>How it Works</h2>
          <p>
            To play you need a Gamemaster how Hosts a quiz and shares the game code with the Players.
          </p>
          <p>
            The Players just see the Game board and cant interact, the Gamemaster controls the game flow.
          </p>
          <p>
            Together with your friends: You need a TV or a shared screen to see the game board and play together.
          </p>
          <p>
            Longdistance: Share the game Code with every Device and comunicate via Discord, Zoom or any other platform to play together.
          </p>
          {/* <ul>
            {FEATURES.map((f) => (
              <li key={f}>
                <span className="chip">{f}</span>
              </li>
            ))}
          </ul> */}
        </div>
      </section>

      <div className="ticks"></div>
      <footer id="spacer">© {new Date().getFullYear()} Quiz</footer>
    </>
  )
}
