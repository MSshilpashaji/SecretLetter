
import React, { useEffect, useState } from "react";
import "./App.css";

const API = "http://127.0.0.1:8000";

const emptyForm = {
  title: "",
  message: "",
  unlock_date: "",
};

// NAVBAR
function Navbar({ goToPage }) {
  return (
    <header className="navbar">
      <div className="logo" onClick={() => goToPage("home")}>
        SECRETLETTER
      </div>

      <nav className="nav-links">
        <button onClick={() => goToPage("how")}>
          How It Works
        </button>

        <button onClick={() => goToPage("faqs")}>
          FAQs
        </button>
      </nav>

      <div className="auth-buttons">
        <button
          className="login-button"
          onClick={() => goToPage("login")}
        >
          Log in
        </button>

        <button
          className="signup-button"
          onClick={() => goToPage("signup")}
        >
          Sign up
        </button>
      </div>
    </header>
  );
}

function App() {
  const [currentPage, setCurrentPage] = useState("home");
  const [showDashboard, setShowDashboard] = useState(false);

  const [letters, setLetters] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [userName, setUserName] = useState("");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [selectedLetter, setSelectedLetter] = useState(null);
  const [filter, setFilter] = useState("all");

  const [currentTime, setCurrentTime] = useState(new Date());

  // Live countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Navigation
  const goToPage = (page) => {
    setCurrentPage(page);
    setShowDashboard(false);
    setSelectedLetter(null);
    setError("");
  };

  const joinSecretLetter = () => {
    setShowDashboard(true);
    setSelectedLetter(null);
    setError("");
  };

  // Fetch all letters
  const fetchLetters = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/letters`);

      if (!response.ok) {
        throw new Error("Unable to fetch letters.");
      }

      const data = await response.json();
      setLetters(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (showDashboard) {
      fetchLetters();
    }
  }, [showDashboard]);

  // Form input handler
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Create or update a letter
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.title.trim() ||
      !form.message.trim() ||
      !form.unlock_date
    ) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        title: form.title,
        message: form.message,
        unlock_date: new Date(form.unlock_date).toISOString(),
      };

      const url = editingId
        ? `${API}/letters/${editingId}`
        : `${API}/letters`;

      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.detail || "Unable to save letter.");
      }

      setForm(emptyForm);
      setEditingId(null);

      await fetchLetters();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Check unlock status
  const isUnlocked = (letter) => {
    if (typeof letter.is_unlocked === "boolean") {
      return letter.is_unlocked;
    }

    return new Date(letter.unlock_date) <= currentTime;
  };

  // Countdown
  const getCountdown = (date) => {
    const difference = new Date(date) - currentTime;

    if (difference <= 0) {
      return "Ready to open!";
    }

    const days = Math.floor(
      difference / (1000 * 60 * 60 * 24)
    );

    const hours = Math.floor(
      (difference / (1000 * 60 * 60)) % 24
    );

    const minutes = Math.floor(
      (difference / (1000 * 60)) % 60
    );

    const seconds = Math.floor(
      (difference / 1000) % 60
    );

    return `${days}d ${hours}h ${minutes}m ${seconds}s`;
  };

  // Edit letter
  const editLetter = (letter) => {
    if (isUnlocked(letter)) {
      setError("Only locked letters can be edited.");
      return;
    }

    setEditingId(letter.id);

    setForm({
      title: letter.title || "",
      message: letter.message || "",
      unlock_date: new Date(letter.unlock_date)
        .toISOString()
        .slice(0, 16),
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Delete letter
  const deleteLetter = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this letter?"
    );

    if (!confirmed) return;

    try {
      setError("");

      const response = await fetch(`${API}/letters/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Unable to delete letter.");
      }

      if (selectedLetter?.id === id) {
        setSelectedLetter(null);
      }

      await fetchLetters();
    } catch (err) {
      setError(err.message);
    }
  };

  // View letter
  const viewLetter = async (letter) => {
    try {
      setError("");

      const response = await fetch(`${API}/letters/${letter.id}`);

      if (!response.ok) {
        throw new Error("Unable to open this letter.");
      }

      const data = await response.json();

      if (data.is_unlocked === false) {
        throw new Error("This letter is still locked.");
      }

      setSelectedLetter(data);
    } catch (err) {
      setError(err.message);
    }
  };

  // Filter letters
  const filteredLetters = letters.filter((letter) => {
    if (filter === "locked") return !isUnlocked(letter);
    if (filter === "unlocked") return isUnlocked(letter);
    return true;
  });

  // HOME PAGE
  const renderHome = () => (
    <main className="landing-hero">
      <Navbar goToPage={goToPage} />

      <section className="hero-content">
        <p className="hero-tagline">
          ✨ A little space for your future self
        </p>

        <h1>Write to Your Future Self</h1>

        <p className="hero-description">
          Capture your thoughts, dreams, and milestones today.
          <br />
          Years from now, revisit the person you used to be.
          <br />
          A quiet space to reflect, remember, and rediscover who you are becoming.
        </p>

        <div className="hero-form">
          <input
            type="text"
            placeholder="Enter your name"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
          />

          <button onClick={joinSecretLetter}>
            Join SecretLetter
          </button>
        </div>
      </section>

      <div className="hero-footer">
        <span>Write today. Remember tomorrow.</span>
        <span className="scroll-indicator">↓</span>
      </div>
    </main>
  );

  // HOW IT WORKS PAGE
  const renderHowItWorks = () => (
    <main className="info-page">
      <Navbar goToPage={goToPage} />

      <section className="info-content">
        <p className="hero-tagline">
          ✨ Your memories, your timeline
        </p>

        <h1>How It Works</h1>

        <p className="hero-description">
          A simple way to send a message to the person you will become.
        </p>

        <div className="steps-container">
          <article className="step-card">
            <span>01</span>
            <h2>Write Your Letter</h2>
            <p>
              Write your thoughts, dreams, goals, memories,
              or anything you want your future self to remember.
            </p>
          </article>

          <article className="step-card">
            <span>02</span>
            <h2>Choose a Date</h2>
            <p>
              Select a future date when you want your letter
              to become available.
            </p>
          </article>

          <article className="step-card">
            <span>03</span>
            <h2>Seal Your Letter</h2>
            <p>
              Save your message and let time do its work.
              Your letter will remain locked until its selected date.
            </p>
          </article>

          <article className="step-card">
            <span>04</span>
            <h2>Meet Your Future Self</h2>
            <p>
              Return when the time arrives and rediscover
              what you wrote to yourself.
            </p>
          </article>
        </div>

        <button className="primary-button" onClick={joinSecretLetter}>
          Create Your First Letter
        </button>
      </section>
    </main>
  );

  // FAQ PAGE
  const renderFAQs = () => (
    <main className="info-page">
      <Navbar goToPage={goToPage} />

      <section className="info-content faq-content">
        <p className="hero-tagline">
          ✨ A few things you might wonder
        </p>

        <h1>Frequently Asked Questions</h1>

        <p className="hero-description">
          Everything you need to know about your little time capsule.
        </p>

        <div className="faq-list">
          <details>
            <summary>What is SecretLetter?</summary>
            <p>
              SecretLetter is a personal time capsule where
              you can write messages to your future self
              and open them later.
            </p>
          </details>

          <details>
            <summary>Can I choose when to open my letter?</summary>
            <p>
              Yes. You can select a future date when
              creating your letter.
            </p>
          </details>

          <details>
            <summary>Can I open a locked letter early?</summary>
            <p>
              A letter is intended to remain locked until
              its selected unlock date.
            </p>
          </details>

          <details>
            <summary>Can I edit or delete my letters?</summary>
            <p>
              You can manage your letters from your dashboard.
              Editing availability depends on the letter status.
            </p>
          </details>

          <details>
            <summary>Is SecretLetter free?</summary>
            <p>
              SecretLetter is currently a personal project.
              Any future pricing or account features will be
              announced separately.
            </p>
          </details>
        </div>

        <button className="primary-button" onClick={joinSecretLetter}>
          Start Writing
        </button>
      </section>
    </main>
  );

  // LOGIN / SIGNUP PLACEHOLDER
  const renderAuthPage = () => (
    <main className="info-page">
      <Navbar goToPage={goToPage} />

      <section className="auth-placeholder">
        <h1>
          {currentPage === "login" ? "Welcome Back" : "Create Your Account"}
        </h1>

        <p>
          {currentPage === "login"
            ? "Your memories are waiting for you."
            : "Start creating memories for your future self."}
        </p>

        <p className="auth-note">
          Login and account registration are coming soon.
        </p>

        <button
          className="primary-button"
          onClick={() => goToPage("home")}
        >
          Back to Home
        </button>
      </section>
    </main>
  );

  // DASHBOARD
  const renderDashboard = () => (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>My SecretLetters ✉️</h1>
          <p>Your thoughts today. Your memories tomorrow.</p>
        </div>

        <button
          className="secondary-button"
          onClick={() => {
            setShowDashboard(false);
            setCurrentPage("home");
          }}
        >
          Back to Home
        </button>
      </header>

      <section className="dashboard-stats">
        <div className="stat-card">
          <h2>{letters.length}</h2>
          <p>Total Letters</p>
        </div>

        <div className="stat-card">
          <h2>{letters.filter((l) => !isUnlocked(l)).length}</h2>
          <p>Locked Letters</p>
        </div>

        <div className="stat-card">
          <h2>{letters.filter((l) => isUnlocked(l)).length}</h2>
          <p>Unlocked Letters</p>
        </div>
      </section>

      {error && <p className="error-message">{error}</p>}

      <section className="create-letter">
        <h2>
          {editingId ? "Edit Your Letter" : "Create a New Letter"}
        </h2>

        <form onSubmit={handleSubmit}>
          <label>Letter Title</label>

          <input
            name="title"
            type="text"
            placeholder="Give your letter a title..."
            value={form.title}
            onChange={handleChange}
            required
          />

          <label>Your Message</label>

          <textarea
            name="message"
            rows="6"
            placeholder="Write something for your future self..."
            value={form.message}
            onChange={handleChange}
            required
          />

          <label>Unlock Date</label>

          <input
            name="unlock_date"
            type="datetime-local"
            min={new Date(Date.now() + 60000)
              .toISOString()
              .slice(0, 16)}
            value={form.unlock_date}
            onChange={handleChange}
            required
          />

          <div className="form-actions">
            <button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId
                ? "Update Letter"
                : "Seal My Letter"}
            </button>

            {editingId && (
              <button
                type="button"
                className="cancel-button"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyForm);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="letters-section">
        <div className="letters-heading">
          <h2>Your Letters</h2>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Letters</option>
            <option value="locked">Locked</option>
            <option value="unlocked">Unlocked</option>
          </select>
        </div>

        {loading ? (
          <p>Loading your letters...</p>
        ) : filteredLetters.length === 0 ? (
          <div className="empty-state">
            <h3>No letters here yet ✨</h3>
            <p>
              Create your first letter and send a message
              to your future self.
            </p>
          </div>
        ) : (
          <div className="letter-grid">
            {filteredLetters.map((letter) => (
              <article className="letter-card" key={letter.id}>
                <span className="letter-status">
                  {isUnlocked(letter) ? "🔓 Unlocked" : "🔒 Locked"}
                </span>

                <h3>{letter.title}</h3>

                <p className="letter-date">
                  Opens: {new Date(letter.unlock_date).toLocaleString()}
                </p>

                <p className="countdown">
                  {isUnlocked(letter)
                    ? "Your letter is ready!"
                    : getCountdown(letter.unlock_date)}
                </p>

                <div className="letter-actions">
                  <button
                    onClick={() => viewLetter(letter)}
                    disabled={!isUnlocked(letter)}
                  >
                    Open
                  </button>

                  {!isUnlocked(letter) && (
                    <button onClick={() => editLetter(letter)}>
                      Edit
                    </button>
                  )}

                  <button
                    className="delete-button"
                    onClick={() => deleteLetter(letter.id)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedLetter && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedLetter(null)}
        >
          <div
            className="letter-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedLetter(null)}
            >
              ×
            </button>

            <p className="modal-tagline">
              💌 A message from your past self
            </p>

            <h2>{selectedLetter.title}</h2>

            <p className="modal-date">
              Unlock date:{" "}
              {new Date(selectedLetter.unlock_date).toLocaleString()}
            </p>

            <div className="letter-message">
              {selectedLetter.message}
            </div>
          </div>
        </div>
      )}
    </main>
  );

  return (
    <>
      {showDashboard
        ? renderDashboard()
        : currentPage === "home"
        ? renderHome()
        : currentPage === "how"
        ? renderHowItWorks()
        : currentPage === "faqs"
        ? renderFAQs()
        : renderAuthPage()}
    </>
  );
}

export default App;
