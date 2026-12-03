import React, { useState, useEffect, useMemo } from "react";
import "./App.css";
import balayaImg from "./assets/balaya.png";
import kelawallaImg from "./assets/kelawalla.jpg";
import thalapathImg from "./assets/thalapath.jpg";
import salayaImg from "./assets/salaya.png";
import sawaraImg from "./assets/sawara.jpg";
import prawnsImg from "./assets/prawns.png";

const KEY = "fishPricesV1";
const DEFAULT_IMGS = {
  balaya: balayaImg,
  kelawalla: kelawallaImg,
  thalapath: thalapathImg,
  salaya: salayaImg,
  sawara: sawaraImg,
  prawns: prawnsImg,
};
const defaultImgFor = (name) =>
  DEFAULT_IMGS[(name || "").trim().toLowerCase()] || null;

const dk = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const shiftDate = (base, offset) => {
  const [y, m, d] = base.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + offset);
  const p = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
};

const daysBetween = (from, to) => {
  if (!from || !to) return [];
  const start = from <= to ? from : to;
  const end = from <= to ? to : from;
  const list = [];
  let cur = end;
  for (let i = 0; i < 60; i++) {
    list.push(cur);
    if (cur === start) break;
    cur = shiftDate(cur, -1);
  }
  return list;
};

const fmt = (k) => {
  const [y, m, d] = k.split("-");
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
};

const fmtWithYear = (k) => {
  const [y, m, d] = k.split("-");
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const fmtFull = (k) => {
  const [y, m, d] = k.split("-");
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const weekdayShort = (k) => {
  const [y, m, d] = k.split("-");
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    weekday: "short",
  });
};

const CENTER_COLORS = [
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
  "#06b6d4",
];

const centerColor = (name, centers) => {
  const idx = centers.indexOf(name);
  return CENTER_COLORS[(idx >= 0 ? idx : 0) % CENTER_COLORS.length];
};

const FISH = [
  ["Balaya", "🐟", 1100],
  ["Kelawalla", "🐠", 1500],
  ["Thalapath", "🐟", 1800],
  ["Paraw", "🐡", 1300],
  ["Salaya", "🐟", 450],
  ["Hurulla", "🐟", 650],
  ["Prawns", "🦐", 2400],
  ["Sawara", "🐟", 2200],
];

const CENTERS = [
  "Peliyagoda",
  "Galle",
  "Valaichenai",
  "Trincomalee",
  "Ambalangoda",
];

function seed() {
  const fish = FISH.map((f, i) => ({
    id: "f" + i,
    name: f[0],
    emoji: f[1],
    img: defaultImgFor(f[0]),
  }));
  const prices = {};
  for (let o = -6; o <= 0; o++) {
    const day = {};
    fish.forEach((f, i) => {
      day[f.id] = {};
      CENTERS.forEach((c, j) => {
        const wob = Math.sin((o + 7) * (i + 2) + j * 1.7) * 0.06;
        day[f.id][c] = Math.round((FISH[i][2] * (1 + j * 0.015 + wob)) / 5) * 5;
      });
    });
    prices[dk(o)] = day;
  }
  return { fish, centers: [...CENTERS], prices, migratedSawara: true };
}

function load() {
  let s = null;
  try {
    s = JSON.parse(localStorage.getItem(KEY));
  } catch (e) {
    s = null;
  }
  if (!s || !s.fish) s = seed();
  if (!s.migratedSawara) {
    if (!s.fish.some((f) => f.name.trim().toLowerCase() === "sawara")) {
      const idx = FISH.findIndex((f) => f[0] === "Sawara");
      const id = "f" + idx;
      s.fish.push({ id, name: "Sawara", emoji: "🐟", img: sawaraImg });
      Object.keys(s.prices || {})
        .sort()
        .forEach((d, o) => {
          s.prices[d][id] = s.prices[d][id] || {};
          (s.centers || CENTERS).forEach((c, j) => {
            const wob = Math.sin((o + 7) * (idx + 2) + j * 1.7) * 0.06;
            s.prices[d][id][c] =
              Math.round((FISH[idx][2] * (1 + j * 0.015 + wob)) / 5) * 5;
          });
        });
    }
    s.migratedSawara = true;
  }
  if (!s.migratedValaichenai && Array.isArray(s.centers)) {
    const idx = s.centers.indexOf("Valachchena");
    if (idx !== -1) {
      s.centers[idx] = "Valaichenai";
      Object.values(s.prices || {}).forEach((day) => {
        Object.values(day || {}).forEach((byCenter) => {
          if (byCenter && "Valachchena" in byCenter) {
            if (!("Valaichenai" in byCenter)) {
              byCenter.Valaichenai = byCenter.Valachchena;
            }
            delete byCenter.Valachchena;
          }
        });
      });
    }
    s.migratedValaichenai = true;
  }
  s.fish = s.fish.map((f) => {
    const def = defaultImgFor(f.name);
    return !f.img && def ? { ...f, img: def } : f;
  });
  const t = dk(0);
  if (!s.prices[t]) {
    const ks = Object.keys(s.prices).sort();
    const last = ks[ks.length - 1];
    s.prices[t] = JSON.parse(JSON.stringify(s.prices[last] || {}));
  }
  return s;
}

function Img({ f }) {
  const src = f.img || defaultImgFor(f.name);
  return src ? (
    <img className="img" src={src} alt={f.name} />
  ) : (
    <div className="img" aria-hidden="true">
      {f.emoji || "🐟"}
    </div>
  );
}

function App() {
  const today = dk(0);
  const [s, setS] = useState(load);
  const [view, setView] = useState("all");
  const [center, setCenter] = useState(s.centers[0] || "");
  const [selectedDate, setSelectedDate] = useState(today);
  const [allFrom, setAllFrom] = useState(today);
  const [allTo, setAllTo] = useState(today);
  const [rangeFrom, setRangeFrom] = useState(() => dk(-6));
  const [rangeTo, setRangeTo] = useState(today);
  const [trendMode, setTrendMode] = useState("week");
  const [fCenter, setFCenter] = useState("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState({ key: "date", dir: "desc" });
  const [showFishPicker, setShowFishPicker] = useState(false);
  const [edit, setEdit] = useState(false);
  const [nf, setNf] = useState("");
  const [nc, setNc] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) {
      // Ignore storage quota errors
    }
  }, [s]);

  const upd = (fn) =>
    setS((p) => {
      const n = JSON.parse(JSON.stringify(p));
      fn(n);
      return n;
    });

  const setPrice = (date, fid, c, v) =>
    upd((n) => {
      n.prices[date] = n.prices[date] || {};
      n.prices[date][fid] = n.prices[date][fid] || {};
      n.prices[date][fid][c] = v === "" ? "" : Number(v);
    });

  const addFish = () => {
    const nm = nf.trim();
    if (!nm) return;
    upd((n) => {
      n.fish.push({ id: "f" + Date.now(), name: nm, emoji: "🐟", img: null });
    });
    setNf("");
  };

  const addCenter = () => {
    const nm = nc.trim();
    if (!nm || s.centers.includes(nm)) return;
    upd((n) => {
      n.centers.push(nm);
    });
    setNc("");
  };

  const hiddenSet = useMemo(
    () => new Set(s.hiddenFish || []),
    [s.hiddenFish]
  );

  const selectedFish = useMemo(
    () => s.fish.filter((f) => !hiddenSet.has(f.id)),
    [s.fish, hiddenSet]
  );

  const toggleFish = (id) =>
    upd((n) => {
      const cur = new Set(n.hiddenFish || []);
      if (cur.has(id)) cur.delete(id);
      else cur.add(id);
      n.hiddenFish = Array.from(cur);
    });

  const selectAllFish = () =>
    upd((n) => {
      n.hiddenFish = [];
    });

  const clearAllFish = () =>
    upd((n) => {
      n.hiddenFish = n.fish.map((f) => f.id);
    });

  const days = useMemo(() => {
    if (trendMode === "range") {
      return daysBetween(rangeFrom, rangeTo).slice().reverse();
    }
    const list = [];
    for (let o = -6; o <= 0; o++) {
      list.push(shiftDate(selectedDate, o));
    }
    return list;
  }, [selectedDate, trendMode, rangeFrom, rangeTo]);

  const changeSelectedDate = (next) => {
    if (!next) return;
    setSelectedDate(next);
    setAllFrom(next);
    setAllTo(next);
  };

  const g = (d, f, c) => {
    const v = s.prices[d] && s.prices[d][f] && s.prices[d][f][c];
    return v === undefined ? null : v;
  };

  const allMatrix = useMemo(() => {
    const q = query.trim().toLowerCase();
    let dates = daysBetween(allFrom, allTo);
    if (sortBy.key === "date" && sortBy.dir === "asc") {
      dates = dates.slice().reverse();
    }

    let centers =
      fCenter === "all" ? s.centers : s.centers.filter((c) => c === fCenter);
    let fish = [...selectedFish];

    if (q) {
      const fishMatches = fish.filter((f) => f.name.toLowerCase().includes(q));
      const centerMatches = centers.filter((c) => c.toLowerCase().includes(q));
      const dateMatches = dates.filter(
        (d) =>
          d.toLowerCase().includes(q) || fmtWithYear(d).toLowerCase().includes(q)
      );

      if (fishMatches.length) fish = fishMatches;
      else if (centerMatches.length) centers = centerMatches;
      else if (dateMatches.length) dates = dateMatches;
      else fish = [];
    }

    if (sortBy.key === "fish") {
      const dir = sortBy.dir === "asc" ? 1 : -1;
      fish.sort((a, b) => a.name.localeCompare(b.name) * dir);
    }

    return { dates, fish, centers };
  }, [selectedFish, s.centers, allFrom, allTo, fCenter, query, sortBy]);

  const summary = useMemo(() => {
    let low = null;
    let high = null;
    let sum = 0;
    let count = 0;
    for (const d of allMatrix.dates) {
      for (const f of allMatrix.fish) {
        for (const c of allMatrix.centers) {
          const v = g(d, f.id, c);
          if (typeof v === "number" && v > 0) {
            const rec = { date: d, fish: f, center: c, price: v };
            if (!low || v < low.price) low = rec;
            if (!high || v > high.price) high = rec;
            sum += v;
            count += 1;
          }
        }
      }
    }
    return {
      low,
      high,
      avg: count ? Math.round(sum / count) : null,
      totalCells:
        allMatrix.dates.length * allMatrix.fish.length * allMatrix.centers.length,
    };
  }, [allMatrix, s.prices]);

  const toggleSort = (key) => {
    setSortBy((prevSort) =>
      prevSort.key === key
        ? { key, dir: prevSort.dir === "asc" ? "desc" : "asc" }
        : {
            key,
            dir: key === "date" || key === "price" ? "desc" : "asc",
          }
    );
  };

  const sortArrow = (key) => {
    if (sortBy.key !== key) return " ↕";
    return sortBy.dir === "asc" ? " ↑" : " ↓";
  };

  const hasCustomFilter =
    selectedDate !== today ||
    allFrom !== today ||
    allTo !== today ||
    selectedFish.length < s.fish.length ||
    fCenter !== "all" ||
    query.trim() !== "";

  const resetFilters = () => {
    setSelectedDate(today);
    setAllFrom(today);
    setAllTo(today);
    setRangeFrom(dk(-6));
    setRangeTo(today);
    selectAllFish();
    setFCenter("all");
    setQuery("");
  };

  return (
    <div className="wrap">
      <header className="top">
        <div className="brand">
          <h1>🐟 Daily Fish Prices</h1>
          <div className="sub">
            Sri Lanka wholesale & retail fish rates (Rs. per kg)
          </div>
        </div>
        <div className="top-actions">
          <div className="date-box" aria-label="Selected date">
            <span className="date-label">
              {selectedDate === today ? "Today" : "Selected Date"}
            </span>
            <span>📅 {fmtFull(selectedDate)}</span>
            <div className="date-controls">
              <button
                type="button"
                className="date-step"
                title="Previous day"
                aria-label="Previous day"
                onClick={() => changeSelectedDate(shiftDate(selectedDate, -1))}
              >
                ‹
              </button>
              <input
                type="date"
                className="date-input"
                aria-label="Change displayed date"
                value={selectedDate}
                onChange={(e) => changeSelectedDate(e.target.value)}
              />
              <button
                type="button"
                className="date-step"
                title="Next day"
                aria-label="Next day"
                onClick={() => changeSelectedDate(shiftDate(selectedDate, 1))}
              >
                ›
              </button>
              {selectedDate !== today && (
                <button
                  type="button"
                  className="today-reset"
                  onClick={() => changeSelectedDate(today)}
                >
                  Today
                </button>
              )}
            </div>
          </div>
          <button
            className={edit ? "edit-btn on" : "edit-btn"}
            onClick={() => setEdit(!edit)}
          >
            {edit ? "✓ Done Editing" : "✏️ Update Prices"}
          </button>
        </div>
      </header>

      <div className="stats" aria-label="Summary">
        <div className="stat-card">
          <span className="stat-k">Average Shown</span>
          <strong className="stat-v">
            {summary.avg ? `Rs. ${summary.avg.toLocaleString()}` : "–"}
          </strong>
          <span className="stat-sub">Across {summary.totalCells} displayed prices</span>
        </div>
        <div className="stat-card">
          <span className="stat-k">Lowest Shown</span>
          <strong className="stat-v dn">
            {summary.low
              ? `Rs. ${summary.low.price.toLocaleString()}`
              : "–"}
          </strong>
          {summary.low && (
            <span className="stat-sub">
              {summary.low.fish.name} · {summary.low.center}
            </span>
          )}
        </div>
        <div className="stat-card">
          <span className="stat-k">Highest Shown</span>
          <strong className="stat-v up">
            {summary.high
              ? `Rs. ${summary.high.price.toLocaleString()}`
              : "–"}
          </strong>
          {summary.high && (
            <span className="stat-sub">
              {summary.high.fish.name} · {summary.high.center}
            </span>
          )}
        </div>
      </div>

      <div className="toolbar">
        <div className="tabs" role="tablist" aria-label="View mode">
          <button
            role="tab"
            aria-selected={view === "all"}
            className={view === "all" ? "on" : ""}
            onClick={() => setView("all")}
          >
            All Details
          </button>
          <button
            role="tab"
            aria-selected={view === "today"}
            className={view === "today" ? "on" : ""}
            onClick={() => setView("today")}
          >
            Compare Centers
          </button>
          <button
            role="tab"
            aria-selected={view === "week"}
            className={view === "week" ? "on" : ""}
            onClick={() => setView("week")}
          >
            Day Trend
          </button>
        </div>

        <button
          type="button"
          aria-expanded={showFishPicker}
          className={
            showFishPicker || selectedFish.length < s.fish.length
              ? "picker-toggle on"
              : "picker-toggle"
          }
          onClick={() => setShowFishPicker((v) => !v)}
        >
          🐟 Show Fish ({selectedFish.length}/{s.fish.length}) {showFishPicker ? "▴" : "▾"}
        </button>

        {view === "week" && (
          <>
            <select
              aria-label="Select center for day trend"
              value={center}
              onChange={(e) => setCenter(e.target.value)}
            >
              {s.centers.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              aria-label="Day trend date option"
              value={trendMode}
              onChange={(e) => setTrendMode(e.target.value)}
            >
              <option value="week">Default Week (7 Days)</option>
              <option value="range">Custom Date Range...</option>
            </select>
            {trendMode === "range" && (
              <div className="range-inputs">
                <input
                  type="date"
                  aria-label="Trend from date"
                  value={rangeFrom}
                  onChange={(e) => e.target.value && setRangeFrom(e.target.value)}
                />
                <span className="range-sep">–</span>
                <input
                  type="date"
                  aria-label="Trend to date"
                  value={rangeTo}
                  onChange={(e) => e.target.value && setRangeTo(e.target.value)}
                />
              </div>
            )}
          </>
        )}

        {view === "all" && (
          <div className="filters">
            <input
              type="search"
              className="search-input"
              aria-label="Search fish or center"
              placeholder="🔍 Search fish or center..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="range-inputs" aria-label="Select date range from calendar">
              <span className="range-lbl">From</span>
              <input
                type="date"
                aria-label="From date"
                value={allFrom}
                onChange={(e) => e.target.value && setAllFrom(e.target.value)}
              />
              <span className="range-lbl">To</span>
              <input
                type="date"
                aria-label="To date"
                value={allTo}
                onChange={(e) => e.target.value && setAllTo(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter by center"
              value={fCenter}
              onChange={(e) => setFCenter(e.target.value)}
            >
              <option value="all">All centers</option>
              {s.centers.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {hasCustomFilter && (
              <button className="ghost-btn" onClick={resetFilters}>
                Reset
              </button>
            )}
            <span className="count-badge">
              {allMatrix.dates.length}{" "}
              {allMatrix.dates.length === 1 ? "day" : "days"} ·{" "}
              {allMatrix.fish.length} fish
            </span>
          </div>
        )}
      </div>

      {showFishPicker && (
        <div className="fish-picker" aria-label="Select fish categories to display">
          <span className="picker-label">
            Show Fish ({selectedFish.length}/{s.fish.length}):
          </span>
          <div className="picker-chips">
            {s.fish.map((f) => {
              const active = !hiddenSet.has(f.id);
              const thumb = f.img || defaultImgFor(f.name);
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  className={active ? "fish-chip on" : "fish-chip"}
                  onClick={() => toggleFish(f.id)}
                >
                  {thumb ? (
                    <img className="chip-img" src={thumb} alt="" />
                  ) : (
                    <span aria-hidden="true">{f.emoji || "🐟"}</span>
                  )}
                  <span>{f.name}</span>
                  <span className="chip-mark">{active ? "✓" : "+"}</span>
                </button>
              );
            })}
          </div>
          <div className="picker-actions">
            {selectedFish.length < s.fish.length && (
              <button type="button" className="ghost-btn" onClick={selectAllFish}>
                All
              </button>
            )}
            {selectedFish.length > 0 && (
              <button type="button" className="ghost-btn" onClick={clearAllFish}>
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      <div className="sc">
        <table className={view === "all" ? "all-tbl" : ""}>
          {view === "all" ? (
            <>
              <thead>
                <tr>
                  <th>
                    <button className="sort-btn" onClick={() => toggleSort("date")}>
                      Days{sortArrow("date")}
                    </button>
                  </th>
                  <th>
                    <button className="sort-btn" onClick={() => toggleSort("fish")}>
                      Category{sortArrow("fish")}
                    </button>
                  </th>
                  {allMatrix.centers.map((c) => (
                    <th key={c} className="num">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allMatrix.dates.length === 0 ||
                allMatrix.fish.length === 0 ||
                allMatrix.centers.length === 0 ? (
                  <tr>
                    <td colSpan={allMatrix.centers.length + 2} className="empty">
                      <div>No matching prices found.</div>
                      <button className="ghost-btn" onClick={resetFilters}>
                        Show today’s prices
                      </button>
                    </td>
                  </tr>
                ) : (
                  allMatrix.dates.flatMap((d, di) => {
                    const isLastDate = di === allMatrix.dates.length - 1;
                    return allMatrix.fish.map((f, fi) => {
                      const isFirstFish = fi === 0;
                      const isLastFish = fi === allMatrix.fish.length - 1;
                      return (
                        <tr
                          key={`${d}-${f.id}`}
                          className={isLastFish ? "group-end" : ""}
                        >
                          {isFirstFish && (
                            <td
                              className={
                                isLastDate
                                  ? "date-group-cell last-group"
                                  : "date-group-cell"
                              }
                              rowSpan={allMatrix.fish.length}
                            >
                              <div className="dg-date">
                                <span>{fmtWithYear(d)}</span>
                                {d === today && <span className="today-pill">Today</span>}
                              </div>
                              <div className="dg-meta">
                                {weekdayShort(d)} · {allMatrix.fish.length} fish
                              </div>
                            </td>
                          )}
                          <td>
                            <div className="fish">
                              <Img f={f} />
                              <span>{f.name}</span>
                            </div>
                          </td>
                          {allMatrix.centers.map((c) => {
                            const v = g(d, f.id, c);
                            return (
                              <td key={c} className="num">
                                {edit ? (
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    aria-label={`${f.name} price at ${c} on ${d}`}
                                    value={v == null ? "" : v}
                                    onChange={(e) =>
                                      setPrice(d, f.id, c, e.target.value)
                                    }
                                  />
                                ) : (
                                  <span className="price-val">
                                    {v == null || v === ""
                                      ? "–"
                                      : `Rs. ${v.toLocaleString()}`}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    });
                  })
                )}
              </tbody>
            </>
          ) : view === "today" ? (
            <>
              <thead>
                <tr>
                  <th>Fish ({fmtWithYear(selectedDate)})</th>
                  {s.centers.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                  <th>Average</th>
                </tr>
              </thead>
              <tbody>
                {selectedFish.length === 0 ? (
                  <tr>
                    <td colSpan={s.centers.length + 2} className="empty">
                      <div>No fish categories selected.</div>
                      <button className="ghost-btn" onClick={selectAllFish}>
                        Show all fish
                      </button>
                    </td>
                  </tr>
                ) : (
                  selectedFish.map((f) => {
                  const rowVals = s.centers
                    .map((c) => g(selectedDate, f.id, c))
                    .filter((v) => typeof v === "number" && v > 0);
                  const minVal = rowVals.length ? Math.min(...rowVals) : null;
                  const avgVal = rowVals.length
                    ? Math.round(rowVals.reduce((a, b) => a + b, 0) / rowVals.length)
                    : null;
                  return (
                    <tr key={f.id}>
                      <td>
                        <div className="fish">
                          <Img f={f} />
                          <span>{f.name}</span>
                        </div>
                      </td>
                      {s.centers.map((c) => {
                        const v = g(selectedDate, f.id, c);
                        const isBest = !edit && minVal != null && v === minVal;
                        return (
                          <td key={c} className={isBest ? "best-cell" : ""}>
                            {edit ? (
                              <input
                                type="number"
                                inputMode="numeric"
                                value={v == null ? "" : v}
                                onChange={(e) => setPrice(selectedDate, f.id, c, e.target.value)}
                              />
                            ) : (
                              <span className="price-val">
                                {v == null || v === "" ? "–" : `Rs. ${v.toLocaleString()}`}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="avg-cell">
                        {avgVal != null ? `Rs. ${avgVal.toLocaleString()}` : "–"}
                      </td>
                    </tr>
                  );
                })
                )}
              </tbody>
            </>
          ) : (
            <>
              <thead>
                <tr>
                  <th>Fish – {center}</th>
                  {days.map((d) => (
                    <th key={d}>{fmt(d)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedFish.length === 0 ? (
                  <tr>
                    <td colSpan={days.length + 1} className="empty">
                      <div>No fish categories selected.</div>
                      <button className="ghost-btn" onClick={selectAllFish}>
                        Show all fish
                      </button>
                    </td>
                  </tr>
                ) : (
                  selectedFish.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <div className="fish">
                        <Img f={f} />
                        <span>{f.name}</span>
                      </div>
                    </td>
                    {days.map((d) => {
                      const v = g(d, f.id, center);
                      return (
                        <td key={d}>
                          {edit ? (
                            <input
                              type="number"
                              inputMode="numeric"
                              value={v == null ? "" : v}
                              onChange={(e) => setPrice(d, f.id, center, e.target.value)}
                            />
                          ) : (
                            <span className="price-val">
                              {v == null || v === "" ? "–" : `Rs. ${v.toLocaleString()}`}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  ))
                )}
              </tbody>
            </>
          )}
        </table>
      </div>

      {edit && (
        <div className="panel">
          <div className="panel-group">
            <input
              placeholder="New fish name"
              value={nf}
              onChange={(e) => setNf(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addFish()}
            />
            <button onClick={addFish}>+ Add fish</button>
          </div>
          <div className="panel-group">
            <input
              placeholder="New center"
              value={nc}
              onChange={(e) => setNc(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCenter()}
            />
            <button onClick={addCenter}>+ Add center</button>
          </div>
        </div>
      )}

      <div className="note">
        Sample prices are shown at first. Use “Update Prices” to enter real prices each day. Data is saved automatically in this browser.
      </div>
    </div>
  );
}

export default App;
