import { csvCell } from "./csv";
import React, { useState, useId, useEffect } from "react";
import {
  Users,
  Gift,
  ArrowDownRight,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Pencil,
  Share2,
  ChevronRight,
  Search,
  Download,
  ScanLine,
} from "lucide-react";
import {
  api,
  Notice,
  Pass,
  Button,
  Avatar,
  date,
  number,
  Pager,
  Empty,
  EventLabel,
  Select,
  units,
} from "./ui";
const DAY = 86400000;
function group(events, type, days) {
  const series = Array(days * 2).fill(0);
  for (const e of events) {
    const age = e.age;
    if (e.type === type && age < series.length)
      series[series.length - age - 1] += e.n;
  }
  return [series.slice(days), series.slice(0, days)];
}
function curve(arr, w, h, max, top = 0) {
  const pts = arr.map((v, i) => [
    (i * w) / (arr.length - 1),
    top + h - (h * v) / max,
  ]);
  // Catmull-Rom interpolation with bounded vertical control points.
  let path = "M" + pts[0].join(",");
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i],
      d = (b[0] - a[0]) / 3;
    const clamp = (y) =>
      Math.max(Math.min(a[1], b[1]), Math.min(Math.max(a[1], b[1]), y));
    const c1 = clamp(a[1] + (b[1] - (pts[i - 2] || a)[1]) / 6),
      c2 = clamp(b[1] - ((pts[i + 1] || b)[1] - a[1]) / 6);
    path += " C" + [a[0] + d, c1, b[0] - d, c2, ...b].join(" ");
  }
  return path;
}
function Gradient({ color, id }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0%" stopColor={color} stopOpacity=".23" />
        <stop offset="100%" stopColor={color} stopOpacity=".01" />
      </linearGradient>
    </defs>
  );
}
function Metric({ label, icon: Icon, color, data: [current, previous] }) {
  const id = useId(),
    sum = (a) => a.reduce((x, y) => x + y, 0);
  const a = sum(current),
    b = sum(previous),
    pct = b ? Math.round(((a - b) * 100) / b) : null;
  const spark =
    current.length > 14
      ? current.reduce((ar, n, i) => {
          const j = Math.floor((i * 15) / current.length);
          ar[j] = (ar[j] || 0) + n;
          return ar;
        }, [])
      : current;
  const path = curve(spark, 110, 37, Math.max(1, ...spark), 4);
  const Arrow = pct < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <section className="panel metric" style={{ "--accent": color }}>
      <div className="metric-name">
        <span>
          <Icon size={19} />
        </span>
        {label}
      </div>
      <div className="row metric-row">
        <div className="value">
          {number(a)}
          {pct !== null && (
            <span
              className={"trend " + (pct < 0 ? "negative" : "")}
              title="Évolution par rapport à la période précédente"
            >
              <Arrow size={14} strokeWidth={2.6} />
              {Math.abs(pct)} %
            </span>
          )}
        </div>
        <svg className="spark" viewBox="0 0 110 46" aria-hidden="true">
          <Gradient color={color} id={id} />
          <path d={path + " V46 H0Z"} fill={"url(#" + id + ")"} />
          <path
            d={path}
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </section>
  );
}
function Chart({ stats, now }) {
  const [type, set] = useState("visit"),
    [pos, hover] = useState(null);
  const [cur, prev] = stats[type],
    days = cur.length;
  const step = Math.max(
    1,
    Math.ceil(Math.max(...cur, ...prev) / 4 / (days > 7 ? 5 : 1)) *
      (days > 7 ? 5 : 1),
  );
  const max = 4 * step,
    path = curve(cur, 600, 200, max),
    i = pos === null ? null : Math.round((days - 1) * pos);
  const label = (k) =>
    date(now - DAY * (days - 1 - k), {
      day: "numeric",
      month: "short",
    }).replace(".", "");
  const n = days === 7 ? 4 : 6;
  return (
    <section className="panel chart">
      <div className="row">
        <h2>Fréquentation</h2>
        <Select
          small
          label="Mesure du graphique"
          value={type}
          onChange={set}
          options={[
            ["visit", "Visites"],
            ["join", "Nouveaux clients"],
            ["reward", "Récompenses"],
          ]}
        />
      </div>
      <div className="legend">
        <span>Cette période</span>
        <span>Période précédente</span>
      </div>
      <div
        className="plot"
        role="img"
        aria-label={
          "Évolution sur " +
          days +
          " jours, maximum observé " +
          Math.max(...cur)
        }
        onPointerLeave={() => hover(null)}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          hover(Math.max(0, Math.min(1, (e.clientX - b.x) / b.width)));
        }}
      >
        {[0, 1, 2, 3, 4].map((v) => (
          <div key={v} className="guide" style={{ top: v * 25 + "%" }}>
            <span>{max - v * step}</span>
          </div>
        ))}
        <svg viewBox="0 0 600 200" preserveAspectRatio="none">
          <Gradient id="area" color="#2543ed" />
          <path d={path + " V200 H0Z"} fill="url(#area)" />
          <path
            d={curve(prev, 600, 200, max)}
            stroke="#aebbf1"
            strokeWidth="2.1"
            strokeDasharray="5 6"
            fill="none"
          />
          <path d={path} stroke="#2543ed" strokeWidth="3" fill="none" />
        </svg>
        <div className="xlabels">
          {Array.from({ length: n }, (_, j) => (
            <span key={j}>{label(Math.round((j * (days - 1)) / (n - 1)))}</span>
          ))}
        </div>
        {i !== null && (
          <div
            className="cursor-line"
            style={{ left: (i / (days - 1)) * 100 + "%" }}
          >
            <i style={{ top: 100 - (cur[i] / max) * 100 + "%" }} />
            <div className={pos > 0.55 ? "tip flip" : "tip"}>
              <b>{label(i)}</b>
              <br />
              Actuel · {cur[i]}
              <br />
              Précédent · {prev[i]}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
function timeLabel(n) {
  const d = Math.floor((Date.now() - n) / 60000);
  if (d < 1) return "À l’instant";
  if (d < 60) return "Il y a " + d + " min";
  if (d < 1440) return "Il y a " + Math.floor(d / 60) + " h";
  return date(n, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
function Table({ rows, clients = false, open, cards }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            {(clients
              ? ["Client", "Carte", "Solde", "Dernier passage", ""]
              : ["Client", "Action", "Carte", "Date et heure", ""]
            ).map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const m = clients
                ? r
                : { id: r.member, name: r.name, card: r.card },
              c = cards.find((c) => c.id === m.card);
            return (
              <tr key={r.id} onClick={() => open("member", m.id)}>
                <td>
                  <button className="person">
                    <Avatar name={m.name} />
                    <span>
                      {m.name}
                      {clients && <small>{m.email || m.code}</small>}
                    </span>
                  </button>
                </td>
                {!clients && (
                  <td>
                    <EventLabel card={c} event={r} />
                  </td>
                )}
                <td className="table-card">
                  <div className="inline">
                    <span
                      className="chip-card"
                      style={{ backgroundColor: c.color }}
                    />
                    {c.title}
                  </div>
                </td>
                {clients && (
                  <td>
                    {m.balance} {units(c, m.balance)}
                  </td>
                )}
                <td className="muted time">
                  {clients ? date(m.last) : timeLabel(r.time)}
                </td>
                <td>
                  <ChevronRight size={17} color="#969aaa" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
function exportCSV(members, cards) {
  const data = [
    [
      "Nom",
      "E-mail",
      "Code",
      "Carte",
      "Solde",
      "Inscription",
      "Dernier passage",
    ],
    ...members.map((m) => [
      m.name,
      m.email,
      m.code,
      cards.find((c) => c.id === m.card).title,
      m.balance,
      date(m.joined),
      date(m.last),
    ]),
  ];
  const url = URL.createObjectURL(
    new Blob(
      ["\ufeff" + data.map((row) => row.map(csvCell).join(";")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "clients-cardapp.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export function Records({ data, open, clients }) {
  const [q, set] = useState(""),
    [page, setPage] = useState(0),
    [filter, setFilter] = useState("all");
  const { cards } = data;
  const [exporting, setExporting] = useState(false);
  const [result, setResult] = useState({ rows: [], total: 0 });
  useEffect(() => {
    let active = true;
    const timer = setTimeout(
      () =>
        api(clients ? "clients" : "history", "POST", { q, filter, page })
          .then((r) => {
            if (!active) return;
            if (page && page * 10 >= r.total) setPage(0);
            setResult(r);
          })
          .catch(
            (err) =>
              active && setResult({ rows: [], total: 0, error: err.message }),
          ),
      120,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [data, clients, q, filter, page]);
  const { rows } = result;
  async function download() {
    setExporting(true);
    try {
      const files = await api("clients", "POST", {
        q,
        filter,
        exportAll: true,
      });
      exportCSV(files.rows, cards);
    } catch (err) {
      setResult({ rows: [], total: 0, error: err.message });
    } finally {
      setExporting(false);
    }
  }
  return (
    <section className="panel records">
      <div className="tools">
        <label className="search">
          <Search size={18} />
          <input
            placeholder="Rechercher un client…"
            aria-label="Rechercher un client"
            value={q}
            maxLength={254}
            onChange={(e) => {
              set(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <Select
          label="Filtrer"
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(0);
          }}
          options={
            clients
              ? [
                  ["all", "Toutes les cartes"],
                  ["sleep", "Inactifs depuis 30 jours"],
                  ...cards.map((c) => [c.id, c.title]),
                ]
              : [
                  ["all", "Toutes les actions"],
                  ["visit", "Visites"],
                  ["join", "Inscriptions"],
                  ["reward", "Récompenses"],
                ]
          }
        />
        {clients && (
          <Button
            variant="light"
            onClick={download}
            disabled={exporting}
            icon={Download}
          >
            Exporter
          </Button>
        )}
      </div>
      {result.error ? (
        <Notice error={result.error} />
      ) : rows.length ? (
        <>
          <Table rows={rows} clients={clients} open={open} cards={cards} />
          <Pager page={page} setPage={setPage} total={result.total} />
        </>
      ) : (
        <Empty>Aucun résultat.</Empty>
      )}
    </section>
  );
}
export function CardBox({ card, open, options, choose, canEnroll = true }) {
  return (
    <section className="panel card-box">
      <div className="row">
        <h2>{options ? "Ma carte" : card.title}</h2>
        {options && options.length > 1 ? (
          <Select
            small
            label="Carte affichée"
            value={card.id}
            options={options.map((c) => [c.id, c.title])}
            onChange={choose}
          />
        ) : (
          <span
            className={
              "active-pill " + (card.active && canEnroll ? "" : "paused")
            }
          >
            <i />
            {!canEnroll ? "Pro requis" : card.active ? "Active" : "En pause"}
          </span>
        )}
      </div>
      <Pass card={card} sample />
      <div className="buttons">
        <Button
          variant="light"
          icon={Pencil}
          onClick={() => open("edit", card.id)}
        >
          Modifier
        </Button>
        <Button
          variant="tint"
          icon={Share2}
          disabled={!card.active || !canEnroll}
          title={
            !canEnroll
              ? "La formule Pro est nécessaire pour rouvrir les inscriptions."
              : undefined
          }
          onClick={() => open("share", card.id)}
        >
          Partager
        </Button>
      </div>
    </section>
  );
}
export function Overview({ data, open, go, days }) {
  const [selected, choose] = useState("");
  const { cards, events } = data,
    now = Date.now();
  const stats = Object.fromEntries(
    ["visit", "join", "reward"].map((k) => [k, group(data.counts, k, days)]),
  );
  if (!cards.length)
    return (
      <section className="panel welcome">
        <div className="stack">
          <h2>Créez votre première carte</h2>
          <p>
            Choisissez vos couleurs et votre récompense, puis partagez le QR
            code au comptoir.
          </p>
          <Button icon={Plus} onClick={() => open("edit")}>
            Créer ma carte
          </Button>
        </div>
        <Pass
          card={{
            title: data.shop.name,
            reward: "Un cadeau offert",
            kind: "stamp",
            goal: 8,
            symbol: "coffee",
            color: "#2543ed",
          }}
          sample
        />
      </section>
    );
  return (
    <>
      <div className="metrics">
        <Metric
          label="Nouveaux clients"
          icon={Users}
          color="#2543ed"
          data={stats.join}
        />
        <Metric
          label="Visites"
          icon={ScanLine}
          color="#2543ed"
          data={stats.visit}
        />
        <Metric
          label="Récompenses offertes"
          icon={Gift}
          color="#2543ed"
          data={stats.reward}
        />
      </div>
      <div className="feature">
        <Chart stats={stats} now={now} />
        <CardBox
          card={cards.find((c) => c.id === selected) || cards[0]}
          open={open}
          options={cards}
          choose={choose}
          canEnroll={
            data.billing.pro || (selected || cards[0].id) === cards.at(-1).id
          }
        />
      </div>
      <section className="panel recent">
        <div className="row recent-title">
          <h2>Activité récente</h2>
          <button className="textbtn" onClick={() => go("activity")}>
            Tout voir <ArrowRight size={16} />
          </button>
        </div>
        {events.length ? (
          <Table rows={events.slice(0, 5)} open={open} cards={cards} />
        ) : (
          <Empty>Les premières inscriptions et visites apparaîtront ici.</Empty>
        )}
      </section>
    </>
  );
}
