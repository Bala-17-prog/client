import React, { useState, useEffect } from "react";
import api from "../api";
import { useNavigate } from "react-router-dom";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, 
  PieChart, Pie, Legend 
} from "recharts";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("questions");

  const [results, setResults] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [blockedUsers, setBlockedUsers] = useState([]);

  const [domain, setDomain] = useState("Fullstack developer");
  const [session, setSession] = useState("1");
  const [questionText, setQuestionText] = useState("");
  const [type, setType] = useState("mcq");
  const [section, setSection] = useState("1");

  const [options, setOptions] = useState(["", "", "", ""]);
  const [codeSnippet, setCodeSnippet] = useState("");
  const [correctAnswer, setCorrectAnswer] = useState("");

  const [editingId, setEditingId] = useState(null);

  const [controlDomain, setControlDomain] = useState("Fullstack developer");
  const [controlSession, setControlSession] = useState("1");
  const [selectedResult, setSelectedResult] = useState(null);

  const [filterDomain, setFilterDomain] = useState("All");

  const navigate = useNavigate();

  // LOAD DATA
  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    try {
      const resResults = await api.get("/api/results/all");
      const resQuestions = await api.get("/api/questions/all-admin");
      const resBlocked = await api.get("/api/users/blocked");

      setResults(resResults.data);
      setQuestions(resQuestions.data);
      setBlockedUsers(resBlocked.data);
    } catch (err) {
      console.error("Data Fetch Error:", err);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  useEffect(() => {
    if (type === "mcq") setSection("1");
    else if (type === "fill_ups" || type === "code_snippet") setSection("2");
    else setSection("3");
  }, [type]);

  const handleOptionChange = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  // SAVE / UPDATE QUESTION
  const handleSaveQuestion = async (e) => {
    e.preventDefault();

    if (!questionText.trim()) return alert("⚠️ Question cannot be empty.");

    if (type === "mcq") {
      if (options.some((opt) => opt.trim() === ""))
        return alert("⚠️ Fill all 4 options.");
      if (!correctAnswer)
        return alert("⚠️ Select the correct answer.");
    }

    if (type === "code_snippet" && !codeSnippet.trim())
      return alert("⚠️ Paste code snippet.");

    try {
      const payload = {
        questionText,
        domain,
        session,
        type,
        section,
        options: type === "mcq" ? options : [],
        codeSnippet: type === "code_snippet" ? codeSnippet : "",
        correctAnswer: type === "mcq" ? correctAnswer : "",
      };

      if (editingId) {
        await api.put(`/api/questions/${editingId}`, payload);
        alert("Updated Successfully!");
        setEditingId(null);
      } else {
        await api.post("/api/questions/add", payload);
        alert("Added Successfully!");
      }

      setQuestionText("");
      setOptions(["", "", "", ""]);
      setCodeSnippet("");
      setCorrectAnswer("");

      fetchData();
    } catch (err) {
      alert("❌ Error saving question.");
    }
  };

  // CLEAR DATABASE
  const handleClearDatabase = async (target) => {
    const confirmation = prompt(
      `⚠️ Type "DELETE" to clear ${target.toUpperCase()}`
    );
    if (confirmation !== "DELETE") return;

    try {
      await api.delete(`/api/questions/reset-database?target=${target}`);
      alert(`${target.toUpperCase()} Cleared`);
      fetchData();
    } catch (err) {
      alert("Error clearing database.");
    }
  };

  const handleDeleteQuestion = async (id) => {
    if (window.confirm("Delete this question?")) {
      await api.delete(`/api/questions/${id}`);
      fetchData();
    }
  };

  const startEditing = (q) => {
    setEditingId(q._id);
    setQuestionText(q.questionText);
    setDomain(q.domain);
    setSession(q.session);
    setType(q.type || "descriptive");
    setOptions(q.options && q.options.length === 4 ? q.options : ["", "", "", ""]);
    setCodeSnippet(q.codeSnippet || "");
    setCorrectAnswer(q.correctAnswer || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ACTIVATE / STOP EXAM
  const handleActivateExam = async () => {
    await api.post("/api/questions/activate", {
      domain: controlDomain,
      session: controlSession,
      isActive: true,
    });
    alert("Exam Activated");
  };

  const handleStopExam = async () => {
    await api.post("/api/questions/activate", {
      domain: controlDomain,
      session: controlSession,
      isActive: false,
    });
    alert("Exam Stopped");
  };

  const handleUnblockUser = async (id) => {
    if (window.confirm("Unblock this user?")) {
      await api.post("/api/users/unblock", { userId: id });
      fetchData();
      alert("User Unblocked");
    }
  };

  const getQuestionText = (id) =>
    questions.find((q) => q._id === id)?.questionText || "Unknown";

  const passed = results.filter((r) => r.status === "Pass").length;
  const failed = results.filter((r) => r.status === "Fail").length;

  const pieData = [
    { name: "Pass", value: passed, color: "#00f2ff" },
    { name: "Fail", value: failed, color: "#ff0055" },
  ];

  const DomainOptions = () => (
    <>
      <option value="Fullstack developer">Fullstack developer</option>
      <option value="IOT Engineer">IOT Engineer</option>
      <option value="UI/UX Designer">UI/UX Designer</option>
      <option value="Game developer">Game developer</option>
      <option value="3D designer">3D designer</option>
      <option value="App Developer">App Developer</option>
    </>
  );

  const filteredQuestions = questions.filter((q) =>
    filterDomain === "All" ? true : q.domain === filterDomain
  );

  // UI STYLE
  const glassPanel = {
    background: "rgba(255,255,255,0.05)",
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "15px",
    padding: "20px",
    marginBottom: "20px",
  };

  const inputStyle = {
    width: "100%",
    padding: "12px",
    background: "#050505",
    border: "1px solid #333",
    color: "white",
    borderRadius: "8px",
    marginBottom: "10px",
  };

  const tabStyle = (isActive, color = "#00f2ff") => ({
    padding: "10px 20px",
    cursor: "pointer",
    borderBottom: isActive ? `2px solid ${color}` : "none",
    color: isActive ? color : "#888",
  });

  return (
    <div style={{ padding: "40px", minHeight: "100vh" }}>
      {/* HEADER */}
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <h1 style={{ color: "white" }}>ADMIN.DASHBOARD</h1>
        <button onClick={handleLogout} className="neon-btn" style={{borderColor:"#ff0055", color:"#ff0055"}}>
          LOGOUT
        </button>
      </div>

      {/* TABS */}
      <div style={{ display: "flex", gap: "20px", marginTop: "20px" }}>
        <div onClick={() => setActiveTab("questions")} style={tabStyle(activeTab === "questions")}>MANAGE QUESTIONS</div>
        <div onClick={() => setActiveTab("analytics")} style={tabStyle(activeTab === "analytics")}>ANALYTICS</div>
        <div onClick={() => setActiveTab("blocked")} style={tabStyle(activeTab === "blocked", "#ff0055")}>BLOCKED USERS</div>
      </div>

      {/* QUESTION MANAGEMENT */}
      {activeTab === "questions" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginTop:"20px" }}>
          
          {/* LEFT PANEL */}
          <div style={glassPanel}>
            <h2 style={{ color: "white" }}>
              {editingId ? "Edit Question" : "Add New Question"}
            </h2>

            <form onSubmit={handleSaveQuestion}>
              {/* Domain + Session */}
              <div style={{ display: "flex", gap:"10px" }}>
                <select value={domain} onChange={(e) => setDomain(e.target.value)} style={inputStyle}>
                  <DomainOptions />
                </select>
                <select value={session} onChange={(e) => setSession(e.target.value)} style={inputStyle}>
                  <option value="1">Session 1</option>
                  <option value="2">Session 2</option>
                  <option value="3">Session 3</option>
                </select>
              </div>

              {/* Type + Section */}
              <div style={{ display:"flex", gap:"10px" }}>
                <select value={type} onChange={(e) => setType(e.target.value)} style={inputStyle}>
                  <option value="mcq">MCQ</option>
                  <option value="fill_ups">Fill Ups</option>
                  <option value="code_snippet">Code Snippet</option>
                  <option value="descriptive">Q/A</option>
                </select>

                <input value={section} readOnly style={{...inputStyle, background:"#111"}} />
              </div>

              {/* Question */}
              <textarea
                rows="3"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                style={inputStyle}
                placeholder="Enter question..."
              />

              {/* MCQ OPTIONS */}
              {type === "mcq" && (
                <div>
                  {options.map((opt, i) => (
                    <input
                      key={i}
                      placeholder={`Option ${i + 1}`}
                      value={opt}
                      onChange={(e) => handleOptionChange(i, e.target.value)}
                      style={inputStyle}
                    />
                  ))}

                  <select value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)} style={inputStyle}>
                    <option value="">Select Correct Answer</option>
                    {options.map((opt, i) => opt && (
                      <option key={i} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* CODE SNIPPET */}
              {type === "code_snippet" && (
                <textarea
                  rows="4"
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  style={{ ...inputStyle, fontFamily: "monospace" }}
                  placeholder="// Code snippet..."
                />
              )}

              <button type="submit" className="neon-btn" style={{ width:"100%" }}>
                SAVE
              </button>
            </form>
          </div>

          {/* RIGHT PANEL */}
          <div>
            
            {/* Activate Exam */}
            <div style={{ ...glassPanel, border:"1px solid #00f2ff" }}>
              <h3 style={{ color:"#00f2ff" }}>Start Test Control</h3>

              <div style={{ display:"flex", gap:"10px" }}>
                <select value={controlDomain} onChange={(e)=>setControlDomain(e.target.value)} style={inputStyle}>
                  <DomainOptions />
                </select>
                <select value={controlSession} onChange={(e)=>setControlSession(e.target.value)} style={inputStyle}>
                  <option value="1">Session 1</option>
                  <option value="2">Session 2</option>
                  <option value="3">Session 3</option>
                </select>
              </div>

              <button onClick={handleActivateExam} className="neon-btn">ACTIVATE</button>
              <button onClick={handleStopExam} className="neon-btn" style={{borderColor:"red", color:"red"}}>STOP</button>
            </div>

            {/* DANGER ZONE */}
            <div style={{ ...glassPanel, border:"1px solid #ff0055" }}>
              <h3 style={{ color:"#ff0055" }}>⚠️ Danger Zone</h3>
              <button onClick={() => handleClearDatabase("results")} className="neon-btn" style={{borderColor:"#ff0055", color:"#ff0055"}}>
                CLEAR RESULTS
              </button>
              <button onClick={() => handleClearDatabase("questions")} className="neon-btn" style={{borderColor:"#ff0055", color:"#ff0055"}}>
                CLEAR QUESTIONS
              </button>
            </div>

            {/* Question List */}
            <div style={{ ...glassPanel, maxHeight:"300px", overflowY:"auto" }}>
              <h3 style={{ color:"white" }}>Questions ({filteredQuestions.length})</h3>

              <select value={filterDomain} onChange={(e)=>setFilterDomain(e.target.value)} style={inputStyle}>
                <option value="All">All Domains</option>
                <DomainOptions />
              </select>

              {filteredQuestions.map((q) => (
                <div key={q._id} style={{ padding:"10px", borderBottom:"1px solid #333" }}>
                  <div style={{ display:"flex", justifyContent:"space-between" }}>
                    <span style={{ color:"#00f2ff" }}>{q.type} | {q.domain} | S{q.session}</span>
                    <div>
                      <button onClick={() => startEditing(q)} style={{color:"#aaa", background:"none", border:"none", cursor:"pointer"}}>EDIT</button>
                      <button onClick={() => handleDeleteQuestion(q._id)} style={{color:"red", background:"none", border:"none", cursor:"pointer"}}>DEL</button>
                    </div>
                  </div>
                  <p style={{ color:"white" }}>{q.questionText}</p>
                </div>
              ))}
            </div>

          </div>
        </div>
      )}

      {/* ANALYTICS */}
      {activeTab === "analytics" && (
        <div style={{ marginTop:"20px" }}>
          <div style={glassPanel}>
            <h3 style={{ color:"white" }}>Success Rate</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={pieData} innerRadius={60} outerRadius={80} dataKey="value">
                  <Cell fill="#00f2ff" />
                  <Cell fill="#ff0055" />
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div style={{ ...glassPanel, maxHeight:"400px", overflowY:"auto" }}>
            <h3 style={{ color:"white" }}>Recent Results</h3>
            {results.map((res) => (
              <div key={res._id} style={{ borderBottom:"1px solid #333", padding:"10px" }}>
                <p style={{ color:"white" }}>{res.username}</p>
                <p style={{ color:"#aaa" }}>{res.domain}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BLOCKED USERS */}
      {activeTab === "blocked" && (
        <div style={{ ...glassPanel, marginTop:"20px" }}>
          <h3 style={{ color:"#ff0055" }}>Blocked Users ({blockedUsers.length})</h3>
          {blockedUsers.map((u) => (
            <div key={u._id} style={{ display:"flex", justifyContent:"space-between", padding:"10px", borderBottom:"1px solid #333" }}>
              <span style={{ color:"white" }}>{u.username}</span>
              <button className="neon-btn" onClick={() => handleUnblockUser(u._id)} style={{borderColor:"#00f2ff", color:"#00f2ff"}}>
                UNBLOCK
              </button>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
