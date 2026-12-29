import React, { useEffect, useRef, useState } from "react";
import {
  Coffee,
  Scissors,
  Pizza,
  Flower2,
  Star,
  Gift,
  X,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  LoaderCircle,
} from "lucide-react";
export const symbols = {
  coffee: Coffee,
  scissors: Scissors,
  pizza: Pizza,
  flower: Flower2,
  star: Star,
  gift: Gift,
};
export const categories = {
  coffee: "Café",
  scissors: "Barbier",
  pizza: "Restaurant",
  flower: "Beauté",
  star: "Étoile",
  gift: "Cadeau",
};
export const units = (c, n) =>
  c.kind === "point"
    ? "point" + (n > 1 ? "s" : "")
    : "tampon" + (n > 1 ? "s" : "");
export const number = (n) => n.toLocaleString("fr-FR");
export const date = (
  n,
  opts = { day: "numeric", month: "short", year: "numeric" },
) => new Date(n).toLocaleDateString("fr-FR", opts);
export const initials = (name) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0))
    .join("")
    .toUpperCase();
export const link = (path) => window.location.origin + path;
export async function api(path, method = "GET", body = {}) {
  const res = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json", "X-CardApp": "1" },
    body: method === "GET" ? undefined : JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok)
    throw Object.assign(new Error(data.error || "Erreur du serveur."), {
      status: res.status,
    });
  return data;
}
export function Brand() {
  return (
    <div className="brand">
      <img src="/mark.svg" alt="" />
      CardApp
    </div>
  );
}
export function Avatar({ name }) {
  return (
    <span className={"avatar a" + ((name.charCodeAt(0) + name.length) % 6)}>
      {initials(name)}
    </span>
  );
}
export function Button({
  icon: Icon,
  children,
  variant = "primary",
  className = "",
  ...rest
}) {
  return (
    <button className={"btn " + variant + " " + className} {...rest}>
      {Icon && <Icon size={18} />}
      {children}
    </button>
  );
}
export function Spinner() {
  return (
    <div className="loading">
      <LoaderCircle className="spin" /> Chargement…
    </div>
  );
}
export function IconButton({ icon: Icon, title, ...rest }) {
  return (
    <button
      type="button"
      className="iconbtn"
      title={title}
      aria-label={title}
      {...rest}
    >
      <Icon size={20} />
    </button>
  );
}
export function CopyLink({ url, code = false }) {
  const [ok, set] = useState(false);
  return (
    <div className="copy">
      {code ? (
        <code tabIndex={0}>{url}</code>
      ) : (
        <input
          aria-label="Lien à copier"
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
        />
      )}
      <Button
        icon={ok ? Check : Copy}
        onClick={async (e) => {
          const input = e.currentTarget.previousElementSibling;
          try {
            await navigator.clipboard.writeText(url);
          } catch {
            if (code) window.getSelection().selectAllChildren(input);
            else input.select();
            if (!document.execCommand("copy")) return;
          }
          set(true);
          setTimeout(() => set(false), 2300);
        }}
      >
        {ok ? "Copié" : "Copier"}
      </Button>
    </div>
  );
}
export function Modal({ title, children, close, wide = false }) {
  const ref = useRef();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal-body">
        <div className="row modal-head">
          <h2>{title}</h2>
          <IconButton icon={X} title="Fermer" onClick={close} />
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Select({
  value,
  onChange,
  options,
  icon: Icon,
  label,
  small = false,
}) {
  return (
    <label className={"select " + (small ? "small" : "")}>
      {Icon && <Icon size={17} />}
      <span>{options.find(([v]) => v === value)?.[1]}</span>
      <ChevronDown size={16} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Pass({ card: c, balance = 0, sample = false }) {
  const Icon = symbols[c.symbol],
    b = sample ? Math.ceil(c.goal * 0.6) : balance;
  const amount = Math.min(b, c.goal);
  return (
    <div className="pass" style={{ "--tone": c.color }}>
      <div className="pass-top">
        <div className="card-title">
          {c.logo && <img src={c.logo} alt="" />}
          <strong>{c.title || "Votre enseigne"}</strong>
        </div>
        <div className="card-tag">Carte de fidélité</div>
      </div>
      {["coffee", "pizza", "scissors"].includes(c.symbol) ? (
        <img
          src={c.symbol === "coffee" ? "/moka.svg" : "/" + c.symbol + ".svg"}
          alt=""
          className="art"
        />
      ) : (
        <div className="art generic">
          <Icon />
          <Star />
          <Star />
        </div>
      )}
      <div className="pass-bottom">
        {c.kind === "stamp" ? (
          <div className="stamps" style={{ "--count": Math.max(7, c.goal) }}>
            {Array.from({ length: c.goal }, (_, i) => (
              <div key={i} className={i < amount ? "filled" : ""}>
                {i < amount ? <Icon /> : i + 1 === c.goal ? <Gift /> : i + 1}
              </div>
            ))}
          </div>
        ) : (
          <div className="points">
            <b>
              {b} / {c.goal} points
            </b>
            <div>
              <i style={{ width: (amount / c.goal) * 100 + "%" }} />
            </div>
          </div>
        )}
        <div className="reward-caption" title={c.reward}>
          <Gift />
          {c.reward || "Votre récompense"}{" "}
          {c.kind === "stamp" ? "après" : "dès"} {c.goal}{" "}
          {c.kind === "stamp" ? "visites" : "points"}
        </div>
      </div>
    </div>
  );
}
export function Pager({ page, setPage, total, size = 10 }) {
  return (
    total > size && (
      <div className="row pager">
        <span>
          {page * size + 1} – {Math.min(total, (page + 1) * size)} sur{" "}
          {number(total)}
        </span>
        <div className="inline">
          <IconButton
            title="Page précédente"
            disabled={page === 0}
            icon={ChevronLeft}
            onClick={() => setPage(page - 1)}
          />
          <IconButton
            title="Page suivante"
            disabled={(page + 1) * size >= total}
            icon={ChevronRight}
            onClick={() => setPage(page + 1)}
          />
        </div>
      </div>
    )
  );
}
export function Notice({ error }) {
  return error ? (
    <p className="error" role="alert">
      {error}
    </p>
  ) : null;
}
export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}
export function useTask() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function run(fn) {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return { error, busy, run };
}
export const badges = {
  join: ["Inscription", "green"],
  visit: ["Tampon ajouté", "purple"],
  reward: ["Récompense offerte", "orange"],
};
export function EventLabel({ event: e, card }) {
  const [label, color] = badges[e.type];
  return (
    <span className={"badge " + color}>
      <i />
      {e.type === "visit" && card.kind === "point"
        ? "+" + e.amount + " " + units(card, e.amount)
        : label}
    </span>
  );
}
