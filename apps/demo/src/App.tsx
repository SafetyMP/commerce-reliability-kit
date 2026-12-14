import { batchHref, drafts, readCall, readPolicy, readTrace } from "./outbox.ts";
import { Outbox } from "./Outbox.tsx";
import { useEffect, useRef, useState } from "react";
import {
  CommerceCase,
  initialAssumptions,
  type SupportAction,
} from "./CommerceCase.tsx";
import { CartonReplay } from "./CartonReplay.tsx";
import { type ReplayOptions, readReplay } from "./carton.ts";
import { TechnicalTrace, type Stage, type Trial } from "./TechnicalTrace.tsx";
import type { Offer, StockPacket } from "./StockProbe.tsx";
import type { Variant } from "./types.ts";
import { initialView, observeHash, skipToMain } from "./navigation.ts";

type Selection = ReplayOptions & {
  variant: Variant;
  action: SupportAction | null;
  opened: boolean;
  stock: StockPacket;
  offer: Offer | null;
  stage: Stage;
  trial: Trial;
};
function readHash(hash: string): Selection {
  const q = new URLSearchParams(hash.split("?")[1]);
  const v = q.get("packet"),
    a = q.get("response"),
    s = q.get("stage");
  const offer = q.get("offer");
  return {
    ...readReplay(q),
    opened: q.has("opened") || q.has("response") || q.has("packet"),
    stock: q.get("stock") === "count" ? "count" : "inspection",
    offer: offer === "3" || offer === "5" || offer === "6" ? Number(offer) as Offer : null,
    variant: v === "corrected" || v === "insufficient" ? v : "faulty",
    action: a === "close" || a === "follow" || a === "confirm" ? a : null,
    stage: s === "balance" || s === "handoff" || s === "stock" ? s : "capture",
    trial: q.get("trial") === "original" ? "original" : "reconciled",
  };
}
function link(view: string, state: Selection) {
  const query = new URLSearchParams({
    stock: state.stock,
    stage: state.stage,
    trial: state.trial,
  });
  if (state.revision !== "correction") query.set("revision", state.revision);
  if (state.reversed) query.set("reverse", "1");
  if (state.missing) query.set("missing", "1");
  if (state.opened) query.set("packet", state.variant);
  if (state.offer !== null) query.set("offer", String(state.offer));
  if (state.action) query.set("response", state.action);
  return "#" + view + "?" + query;
}
const hash = () => (typeof window === "undefined" ? "" : window.location.hash);
export function App() {
  const [call, setCall] = useState(() => readCall(hash()));
  const [policy, setPolicy] = useState(() => readPolicy(hash()));
  const [trace, setTrace] = useState(() => readTrace(hash()));
  const [view, setView] = useState(initialView);
  const [selected, setSelected] = useState(() => readHash(hash()));
  const [values, setValues] = useState(initialAssumptions);
  const [investment, setInvestment] = useState("");
  const main = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const change = (patch: Partial<Selection>) => {
    const next = { ...selected, ...patch };
    setSelected(next);
    window.history.replaceState(null, "", link(view, next));
  };
  useEffect(
    () =>
      observeHash(window, (nextView) => {
        setView(nextView);
        setCall(readCall(hash()));
        setPolicy(readPolicy(hash()));
        setTrace(readTrace(hash()));
        setSelected(readHash(hash()));
        if (nextView === "case" && readTrace(hash())) return;
        main.current?.focus();
        window.scrollTo(0, 0);
      }),
    [],
  );
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => skipToMain(e, document)}>
        Skip to content
      </a>
      <nav aria-label="Demo" className={view === "case" ? "shop-nav" : ""}>
        <div>
          <b><a className="brand" href="#case">Commerce Reliability Kit</a></b>
          {view === "case" && !trace
            ? <a href={batchHref(policy, drafts[0], call)}>Technical evidence</a>
            : <a href={batchHref(policy, undefined, view === "case" ? call : undefined)}>Back to dispatch outbox</a>}
        </div>
      </nav>
      <main className={view === "case" ? "shop-page" : ""} id="main" ref={main} tabIndex={-1}>
        {view === "case" ? (
          <Outbox trace={trace} policy={policy} setPolicy={setPolicy} call={call} setCall={setCall}
            values={values} onValues={setValues} investment={investment} onInvestment={setInvestment} />
        ) : view === "replay" ? (
          <CartonReplay options={selected} onChange={change} />
        ) : view === "support" ? (
          <CommerceCase
            heading={heading}
            variant={selected.variant}
            opened={selected.opened}
            onOpen={() => change({ opened: true })}
            stock={selected.stock}
            offer={selected.offer}
            selectStock={(stock) => change({ stock })}
            selectOffer={(offer) => change({ offer })}
            onVariant={(variant) => change({ variant })}
            action={selected.action}
            onAction={(action) => change({ action })}
            values={values}
            onValues={setValues}
            replayHref={link("replay", selected)}
            technicalHref={link("technical", { ...selected, stage: selected.action ? "handoff" : "capture" })}
            investment={investment}
            onInvestment={setInvestment}
          />
        ) : (
          <TechnicalTrace
            {...selected}
            selectStock={(stock) => change({ stock })}
            selectOffer={(offer) => change({ offer })}
            selectVariant={(variant) => change({ variant, opened: true })}
            selectStage={(stage) => change({ stage })}
            selectTrial={(trial) => change({ trial })}
            permalink={link("technical", selected)}
          />
        )}
      </main>
      <footer>
        {(view === "technical" || view === "replay") &&
          <><a href={link("support", selected)}>Return to the service call</a> · </>}
        Synthetic records ·{" "}
        <a href="https://github.com/SafetyMP/commerce-reliability-kit">
          Project source
        </a>
      </footer>
    </>
  );
}
