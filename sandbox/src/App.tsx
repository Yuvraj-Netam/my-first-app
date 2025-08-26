import React, { useEffect, useState, useRef } from "react";

// ClassScoreboard - single-file React component
// Usage: drop into a Vite/CRA project (src/App.jsx), TailwindCSS enabled.
// Default export a React component, ready to build & deploy.

export default function ClassScoreboard() {
  // session metadata
  const [rangeStart, setRangeStart] = useState(49);
  const [rangeEnd, setRangeEnd] = useState(68);
  const [title, setTitle] = useState("");

  // students: { id, name, till }
  const [students, setStudents] = useState([]);

  // doubts: array of { id, q }
  const [doubts, setDoubts] = useState([]);

  const [newName, setNewName] = useState("");
  const [presentMode, setPresentMode] = useState(false);

  const nextId = useRef(1);

  // localStorage keys
  const LS_KEY = "class_scoreboard_v1";

  useEffect(() => {
    // load state from localStorage
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed) {
          setRangeStart(parsed.rangeStart ?? 49);
          setRangeEnd(parsed.rangeEnd ?? 68);
          setTitle(parsed.title ?? "");
          setStudents(parsed.students ?? []);
          setDoubts(parsed.doubts ?? []);
          nextId.current = parsed.nextId ?? 1;
        }
      }
    } catch (e) {
      console.warn("failed to load saved session", e);
    }
  }, []);

  useEffect(() => {
    // persist
    const payload = {
      rangeStart,
      rangeEnd,
      title,
      students,
      doubts,
      nextId: nextId.current,
    };
    localStorage.setItem(LS_KEY, JSON.stringify(payload));
  }, [rangeStart, rangeEnd, title, students, doubts]);

  // student operations
  function addStudent(name) {
    if (!name || !name.trim()) return;
    const student = { id: nextId.current++, name: name.trim(), till: null };
    setStudents((s) => [...s, student]);
    setNewName("");
  }

  function removeStudent(id) {
    setStudents((s) => s.filter((x) => x.id !== id));
  }

  function updateTill(id, value) {
    setStudents((s) =>
      s.map((st) => (st.id === id ? { ...st, till: value === "" ? null : Number(value) } : st))
    );
  }

  function incTill(id) {
    setStudents((s) =>
      s.map((st) => {
        if (st.id !== id) return st;
        const curr = st.till ?? rangeStart - 1;
        const next = Math.min(rangeEnd, curr + 1);
        return { ...st, till: next };
      })
    );
  }

  function decTill(id) {
    setStudents((s) =>
      s.map((st) => {
        if (st.id !== id) return st;
        const curr = st.till ?? rangeStart - 1;
        const next = Math.max(rangeStart - 1, curr - 1);
        return { ...st, till: next === rangeStart - 1 ? null : next };
      })
    );
  }

  // doubts
  function addDoubt(q) {
    if (!q) return;
    const qn = String(q).trim();
    if (!qn) return;
    const id = Date.now() + Math.random();
    setDoubts((d) => [...d, { id, q: qn }]);
  }

  function removeDoubt(id) {
    setDoubts((d) => d.filter((x) => x.id !== id));
  }

  // controls
  function resetAll() {
    if (!confirm("Reset all students and doubts for a new round?")) return;
    setStudents([]);
    setDoubts([]);
    setTitle("");
  }

  function clearDoubts() {
    if (!confirm("Clear all doubts?")) return;
    setDoubts([]);
  }

  // export/import JSON
  function exportJSON() {
    const payload = { rangeStart, rangeEnd, title, students, doubts };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `class_scoreboard_${new Date().toISOString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        setRangeStart(parsed.rangeStart ?? 49);
        setRangeEnd(parsed.rangeEnd ?? 68);
        setTitle(parsed.title ?? "");
        setStudents(parsed.students ?? []);
        setDoubts(parsed.doubts ?? []);
      } catch (err) {
        alert("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  }

  // present mode (full-screen large whiteboard)
  function togglePresent() {
    setPresentMode((p) => !p);
  }

  // handy sorted students for display: sort by till desc (null last), then name
  const sortedStudents = [...students].sort((a, b) => {
    const at = a.till === null ? -Infinity : a.till;
    const bt = b.till === null ? -Infinity : b.till;
    if (at === bt) return a.name.localeCompare(b.name);
    return bt - at;
  });

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Class Scoreboard</h1>
            <p className="text-sm text-gray-600">Teacher view — no login. Share your screen.</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
            <div className="flex gap-2 items-center">
              <label className="text-sm">Range</label>
              <input
                className="w-16 p-1 rounded border"
                type="number"
                value={rangeStart}
                onChange={(e) => setRangeStart(Number(e.target.value))}
              />
              <span className="px-1">—</span>
              <input
                className="w-16 p-1 rounded border"
                type="number"
                value={rangeEnd}
                onChange={(e) => setRangeEnd(Number(e.target.value))}
              />
            </div>

            <input
              aria-label="session title"
              placeholder="Optional: session title (e.g., Q49–68 Test)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="p-1 rounded border ml-2"
            />

            <div className="flex gap-2 ml-0 sm:ml-2">
              <button onClick={togglePresent} className="px-3 py-1 rounded bg-indigo-600 text-white">
                {presentMode ? "Exit Present" : "Present Mode"}
              </button>

              <button onClick={exportJSON} className="px-3 py-1 rounded border">
                Export
              </button>

              <label className="px-3 py-1 rounded border cursor-pointer">
                Import
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => importJSON(e.target.files[0])}
                />
              </label>

              <button onClick={resetAll} className="px-3 py-1 rounded border text-red-600">
                Reset
              </button>
            </div>
          </div>
        </header>

        <main className="grid md:grid-cols-3 gap-6">
          {/* Left: controls */}
          <section className="col-span-1 bg-white p-4 rounded shadow">
            <h2 className="font-semibold mb-2">Controls</h2>

            <div className="flex gap-2 mb-3">
              <input
                className="flex-1 p-2 border rounded"
                placeholder="Add student name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addStudent(newName);
                }}
              />
              <button
                onClick={() => addStudent(newName)}
                className="px-3 py-1 bg-green-600 text-white rounded"
              >
                Add
              </button>
            </div>

            <div className="mb-3">
              <h3 className="text-sm font-medium mb-2">Quick actions</h3>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => {
                    // fill sample students
                    const sample = ["Manav", "Jeya", "Diya", "Kusay", "Aarya", "Daanish"];
                    const prepared = sample.map((n) => ({ id: nextId.current++, name: n, till: null }));
                    setStudents((s) => [...s, ...prepared]);
                  }}
                  className="px-3 py-1 rounded border"
                >
                  Add sample names
                </button>

                <button onClick={clearDoubts} className="px-3 py-1 rounded border">
                  Clear doubts
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium mb-2">Doubts</h3>
              <DoubtForm onAdd={(q) => addDoubt(q)} />
              <div className="mt-3">
                {doubts.length === 0 ? (
                  <p className="text-sm text-gray-500">No doubts yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {doubts.map((d) => (
                      <li key={d.id} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                        <span className="font-medium">Q{d.q}</span>
                        <div className="flex gap-2">
                          <button onClick={() => removeDoubt(d.id)} className="px-2 py-1 rounded border">
                            Resolve
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          {/* Middle: whiteboard scoreboard (presentation) */}
          <section
            className={`col-span-2 ${presentMode ? "md:col-span-2" : "md:col-span-2"} bg-white p-6 rounded shadow flex flex-col`}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-baseline gap-3">
                  <h2 className="text-3xl font-bold">{title || `Q${rangeStart} — ${rangeEnd}`}</h2>
                </div>
                <p className="text-sm text-gray-600 mt-1">Share your screen — teacher only view</p>
              </div>

              <div className="flex gap-2 items-center">
                <button onClick={() => window.print()} className="px-3 py-1 rounded border">
                  Print
                </button>
                <button
                  onClick={() => setStudents((s) => s.map((st) => ({ ...st, till: rangeEnd }))) }
                  className="px-3 py-1 rounded border"
                >
                  Mark all done
                </button>
              </div>
            </div>

            <div className="mt-6 flex-1 flex flex-col md:flex-row gap-6">
              <div className={`flex-1 ${presentMode ? "" : "max-h-[60vh] overflow-auto"}`}>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {sortedStudents.length === 0 ? (
                    <div className="col-span-full text-center text-gray-500 py-8">No students yet — add names</div>
                  ) : (
                    sortedStudents.map((st) => (
                      <div
                        key={st.id}
                        className={`p-4 rounded shadow-sm flex flex-col justify-between ${presentMode ? "h-36" : ""}`}
                      >
                        <div>
                          <div className="text-xl font-semibold">{st.name}</div>
                          <div className="text-sm text-gray-500">{st.till ? `Till Q${st.till}` : "No progress"}</div>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <button onClick={() => decTill(st.id)} className="px-2 py-1 rounded border">
                            –
                          </button>
                          <input
                            aria-label={`till-${st.name}`}
                            className="w-20 p-1 border rounded text-center"
                            type="number"
                            min={rangeStart}
                            max={rangeEnd}
                            value={st.till ?? ""}
                            onChange={(e) => updateTill(st.id, e.target.value)}
                          />
                          <button onClick={() => incTill(st.id)} className="px-2 py-1 rounded border">
                            +
                          </button>

                          <button onClick={() => removeStudent(st.id)} className="ml-auto text-sm text-red-600">
                            Remove
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <aside className="w-full md:w-80 bg-gray-50 p-3 rounded">
                <h3 className="font-semibold mb-2">Doubts</h3>
                {doubts.length === 0 ? (
                  <p className="text-sm text-gray-500">No doubts reported.</p>
                ) : (
                  <ul className="space-y-2">
                    {doubts.map((d) => (
                      <li key={d.id} className="flex items-center justify-between bg-white p-2 rounded shadow-sm">
                        <div>
                          <div className="text-sm font-medium">Q{d.q}</div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              // jump: when teacher clicks a doubt, let's pre-fill the till box for quick update
                              // find students who have null till and set to that question? we just copy q to clipboard
                              navigator.clipboard?.writeText(String(d.q));
                              alert(`Q${d.q} copied to clipboard`);
                            }}
                            className="px-2 py-1 rounded border text-xs"
                          >
                            Copy
                          </button>

                          <button onClick={() => removeDoubt(d.id)} className="px-2 py-1 rounded border text-xs">
                            Resolve
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </aside>
            </div>

            <div className="mt-4 text-right text-xs text-gray-500">Saved locally in your browser (localStorage)</div>
          </section>
        </main>

        <footer className="mt-8 text-center text-sm text-gray-500">
          Built for classroom use — no login. Ready to deploy.
        </footer>
      </div>
    </div>
  );
}

function DoubtForm({ onAdd }) {
  const [q, setQ] = useState("");
  return (
    <div className="flex gap-2">
      <input
        className="flex-1 p-2 border rounded"
        placeholder="Enter question number (e.g., 52)"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            onAdd(q);
            setQ("");
          }
        }}
      />
      <button
        onClick={() => {
          onAdd(q);
          setQ("");
        }}
        className="px-3 py-1 bg-indigo-600 text-white rounded"
      >
        Add
      </button>
    </div>
  );
}
