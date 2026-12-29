import React, { useEffect, useState } from "react";
import { ScanLine, LogOut } from "lucide-react";
import { api, Brand, Button, Notice, CopyLink, useTask } from "./ui";
import { Scanner, Member } from "./actions";

export function Team({ staff, refresh }) {
  const { run, error, busy } = useTask();
  const [code, setCode] = useState("");
  function invite(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = form.elements.name.value;
    run(async () => {
      const result = await api("staff", "POST", { name });
      setCode(result.invitation);
      form.reset();
      await refresh();
    });
  }
  return (
    <section className="panel stack padded">
      <h2>Accès en caisse</h2>
      <p>
        Un code ouvre une seule session de 8 h. L’employé peut scanner, créditer
        une visite et remettre une récompense.
      </p>
      <form onSubmit={invite} className="stack">
        <label>
          Prénom de l’employé
          <input name="name" required maxLength={56} />
        </label>
        <Button disabled={busy} variant="light">
          Créer un accès
        </Button>
      </form>
      {code && (
        <>
          <p>
            Transmettez ce code en privé sous 24 h. Sur la page de connexion,
            choisissez « Accès employé en caisse ».
          </p>
          <CopyLink url={code} code />
          <button className="textbtn" onClick={() => setCode("")}>
            Masquer le code
          </button>
        </>
      )}
      <Notice error={error} />
      {staff.map((s) => (
        <div className="row" key={s.id}>
          <span>
            {s.name}
            <small>
              {" "}
              ·{" "}
              {s.pending
                ? s.expires > Date.now()
                  ? "En attente"
                  : "Expiré"
                : s.active
                  ? "Connecté"
                  : "Session terminée"}
            </small>
          </span>
          <button
            className="textbtn danger"
            disabled={busy}
            onClick={() => {
              if (confirm("Retirer immédiatement cet accès en caisse ?"))
                run(async () => {
                  await api("staff/" + s.id, "DELETE");
                  setCode("");
                  await refresh();
                });
            }}
          >
            Révoquer
          </button>
        </div>
      ))}
    </section>
  );
}

export function Counter({ data, refresh }) {
  const [scan, setScan] = useState(false),
    [member, setMember] = useState(null),
    [notice, say] = useState("");
  const { run, error } = useTask();
  function close() {
    setMember(null);
    setScan(false);
  }
  useEffect(() => {
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, []);
  return (
    <main className="customer stack">
      <Brand />
      <section className="panel stack padded">
        <h1>{data.shop.name}</h1>
        <p>Caisse · {data.shop.employee}</p>
        {notice && <p role="status">{notice}</p>}
        <Button
          icon={ScanLine}
          onClick={() => {
            say("");
            setScan(true);
          }}
        >
          Scanner une carte
        </Button>
        <Button
          icon={LogOut}
          variant="light"
          onClick={() =>
            run(async () => {
              await api("logout", "POST");
              location.replace("/connexion");
            })
          }
        >
          Fermer la caisse
        </Button>
        <Notice error={error} />
      </section>
      {scan && (
        <Scanner
          data={data}
          close={close}
          open={(_, m) => {
            setScan(false);
            setMember(m);
          }}
        />
      )}
      {member && (
        <Member
          data={data}
          member={member}
          close={close}
          finish={async (message) => {
            close();
            say(message);
            await refresh();
          }}
        />
      )}
    </main>
  );
}
