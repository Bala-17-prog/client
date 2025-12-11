import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api"; // USE CENTRALIZED AXIOS

const ExamPortal = () => {
  const [questions, setQuestions] = useState([]);
  const [selectedDomain, setSelectedDomain] = useState("");
  const [examStarted, setExamStarted] = useState(false);
  const [answers, setAnswers] = useState({});
  const isSubmittingRef = useRef(false);
  const navigate = useNavigate();
  
  const currentUser = localStorage.getItem("username");

  // --- SECURITY VIOLATION ---
  const handleViolation = async () => {
    if (isSubmittingRef.current) return;
    try {
      await api.post("/api/users/block", { username: currentUser });
      alert("⛔ SECURITY VIOLATION: Tab Switch Detected.\nYour account is BLOCKED.");
      localStorage.clear();
      window.location.href = "/login";
    } catch (err) {
      localStorage.clear();
      window.location.href = "/login";
    }
  };

  useEffect(() => {
    if (!examStarted) return;

    const onHidden = () => document.hidden && handleViolation();
    const onBlur = () => handleViolation();

    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("blur", onBlur);

    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("blur", onBlur);
    };
  }, [examStarted]);


  // --- FETCH QUESTIONS ---
  const fetchQuestions = async () => {
    if (!selectedDomain) return;

    try {
      const res = await api.get(
        `/api/questions/student-fetch?domain=${selectedDomain.trim()}`
      );

      if (res.data.active) {
        setQuestions(res.data.questions);
      } else {
        setQuestions([]);
        if (examStarted) {
          alert("Exam Ended by Admin");
          setExamStarted(false);
        }
      }
    } catch (err) {
      console.error("Error Fetching:", err);
    }
  };

  useEffect(() => {
    fetchQuestions();
    const interval = setInterval(fetchQuestions, 5000);
    return () => clearInterval(interval);
  }, [selectedDomain]);


  // --- START EXAM ---
  const handleStartExam = () => {
    if (!currentUser) return navigate("/login");

    setExamStarted(true);

    // Fullscreen mode
    document.documentElement.requestFullscreen().catch(() => {});
  };


  // --- ANSWER UPDATE ---
  const handleAnswerChange = (qId, value) => {
    setAnswers({ ...answers, [qId]: value });
  };


  // --- SUBMIT EXAM ---
  const handleSubmitExam = async () => {
    isSubmittingRef.current = true;

    setTimeout(async () => {
      if (!window.confirm("Submit Exam?")) {
        isSubmittingRef.current = false;
        return;
      }

      try {
        await api.post("/api/results/submit", {
          username: currentUser,
          domain: selectedDomain,
          answers,
          violationCount: 0,
        });

        alert("✅ Submitted Successfully!");

        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }

        navigate("/login");
      } catch (err) {
        alert("❌ Error submitting exam");
        isSubmittingRef.current = false;
      }
    }, 200);
  };


  // --- RENDER INPUT FIELD ---
  const renderInput = (q) => {
    // MCQ
    if (q.type === "mcq" && q.options?.length > 0) {
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {q.options.map((opt, i) => (
            <label
              key={i}
              style={{
                background: "rgba(255,255,255,0.05)",
                padding: "10px",
                borderRadius: "8px",
                cursor: "pointer",
                display: "flex",
                gap: "10px",
              }}
            >
              <input
                type="radio"
                name={`q_${q._id}`}
                value={opt}
                onChange={() => handleAnswerChange(q._id, opt)}
                checked={answers[q._id] === opt}
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      );
    }

    // Code Snippet
    if (q.type === "code_snippet") {
      return (
        <div>
          <pre
            style={{
              background: "#111",
              padding: "15px",
              borderRadius: "5px",
              color: "#00f2ff",
              overflowX: "auto",
              fontFamily: "monospace",
            }}
          >
            <code>{q.codeSnippet}</code>
          </pre>
          <textarea
            rows="3"
            placeholder="Explain or complete code..."
            style={glassInput}
            onChange={(e) => handleAnswerChange(q._id, e.target.value)}
          />
        </div>
      );
    }

    // Descriptive / Fill-in
    return (
      <textarea
        rows="4"
        placeholder="Type your answer..."
        style={glassInput}
        onChange={(e) => handleAnswerChange(q._id, e.target.value)}
      />
    );
  };


  const glassInput = {
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.1)",
    color: "#fff",
    padding: "15px",
    borderRadius: "10px",
    width: "100%",
    outline: "none",
  };


  return (
    <div
      style={{
        padding: "40px",
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: examStarted ? "flex-start" : "center",
      }}
    >
      {/* BEFORE START */}
      {!examStarted ? (
        <div className="glass-panel" style={{ padding: "40px", maxWidth: "500px" }}>
          <h1 style={{ color: "#00f2ff" }}>WELCOME, {currentUser}</h1>

          <select
            value={selectedDomain}
            onChange={(e) => setSelectedDomain(e.target.value)}
            style={glassInput}
          >
            <option value="">-- Select Domain --</option>
            <option value="Fullstack developer">Fullstack developer</option>
            <option value="IOT Engineer">IOT Engineer</option>
            <option value="UI/UX Designer">UI/UX Designer</option>
            <option value="Game developer">Game developer</option>
            <option value="3D designer">3D designer</option>
            <option value="App Developer">App Developer</option>
          </select>

          {selectedDomain && (
            <p style={{ color: questions.length > 0 ? "#00f2ff" : "#ff0055" }}>
              {questions.length > 0 ? "✅ Exam is LIVE." : "⏳ Waiting for Admin..."}
            </p>
          )}

          <button
            disabled={questions.length === 0}
            onClick={handleStartExam}
            className="neon-btn"
            style={{ opacity: questions.length > 0 ? 1 : 0.5 }}
          >
            START EXAM
          </button>
        </div>
      ) : (
        <>
          {/* DURING EXAM */}
          <div className="glass-panel" style={{ padding: "40px", maxWidth: "800px" }}>
            <h2 style={{ color: "#00f2ff" }}>{selectedDomain}</h2>

            {["1", "2", "3"].map((sec) => {
              const secQuestions = questions.filter((q) => q.section === sec);
              if (secQuestions.length === 0) return null;

              return (
                <div key={sec}>
                  <h3 style={{ color: "#ff0055" }}>
                    SECTION {sec}:{" "}
                    {sec === "1" ? "MCQ" : sec === "2" ? "TECHNICAL" : "DESCRIPTIVE"}
                  </h3>

                  {secQuestions.map((q) => (
                    <div key={q._id}>
                      <h4 style={{ color: "white" }}>{q.questionText}</h4>
                      {renderInput(q)}
                    </div>
                  ))}
                </div>
              );
            })}

            <button onClick={handleSubmitExam} className="neon-btn" style={{ width: "100%" }}>
              SUBMIT
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default ExamPortal;
