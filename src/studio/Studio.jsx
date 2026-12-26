import { useEffect, useRef, useState } from "react";
import { sections, stations } from "./layout";
import StudioPanel from "./StudioPanel";
import "./studio.css";

function RoomPrint({ name, work }) {
  const src = work?.thumbnail || work?.image;
  return (
    <div className="studio-print" data-print={name} aria-hidden="true">
      {src && <img key={src} alt="" src={src} onLoad={e => { e.currentTarget.classList.add("loaded"); }} />}
    </div>
  );
}

function Joystick({ game }) {
  function move(event) {
    const pad = event.currentTarget;
    if (!pad.hasPointerCapture(event.pointerId)) return;
    const { left, top, width, height } = pad.getBoundingClientRect();
    const x = (event.clientX - left) / width * 2 - 1;
    const y = (event.clientY - top) / height * 2 - 1;
    const length = Math.max(1, Math.hypot(x, y));
    pad.firstElementChild.style.transform = `translate(${x / length * 65}%, ${y / length * 65}%)`;
    game.current?.steer(x / length, y / length);
  }

  return (
    <div
      className="studio-stick"
      aria-hidden="true"
      onPointerDown={event => {
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event);
      }}
      onPointerMove={move}
      onLostPointerCapture={event => {
        event.currentTarget.firstElementChild.style.transform = "";
        game.current?.steer(0, 0);
      }}
    >
      <span />
    </div>
  );
}

export default function Studio({ Icon, navigate, view, selection, ...content }) {
  const stage = useRef(null);
  const game = useRef(null);
  const [state, setState] = useState("loading");
  const [near, setNear] = useState(null);
  const [target, setTarget] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [previous, setPrevious] = useState(null);
  const section = sections.find(item => item.id === view);
  const panel = section || (view === "index" ? { id: "index", title: "Studio index" } : null);
  function inspect(id, item) {
    if (id !== view) {
      setPrevious(id && section && id !== "index" && id !== previous?.id ? { ...section, item: selection } : null);
    }
    const params = new URLSearchParams();
    if (id) params.set("view", id);
    if (item) params.set("item", item);
    navigate(id ? `/studio?${params}` : "/studio", { historyMode: "replace" });
  }
  const callbacks = useRef(null);
  callbacks.current = { inspect, panel };

  useEffect(() => {
    let active = true;
    const fail = () => {
      if (!active) return;
      game.current?.dispose();
      game.current = null;
      setState("fallback");
    };
    import("./scene").then(({ createStudio }) => {
      if (!active) return;
      game.current = createStudio(stage.current, {
        inspect: id => callbacks.current.inspect(id),
        initial: callbacks.current.panel?.id,
        blocked: () => Boolean(callbacks.current.panel),
        near: setNear, target: setTarget, zoom: setZoom, fail,
      });
      setState("ready");
    }).catch(error => {
      console.warn("3D studio unavailable.", error);
      fail();
    });
    return () => {
      active = false;
      game.current?.dispose();
      game.current = null;
    };
  }, []);

  useEffect(() => {
    game.current?.focus(panel?.id);
  }, [view, state]);

  const ready = state === "ready";
  const wallArt = content.designsState === "error" ? content.studioPrints : content.designs;
  return (
    <main className="studio" id="main-content" data-closeup={zoom > 1} data-inspecting={Boolean(panel)}>
      <header className="studio-bar">
        <div className="studio-title">
          <Icon name="cube" size={28} />
          <h1>{content.profile.name}<span> / Studio</span></h1>
        </div>
        <nav aria-label="Studio controls">
          <button type="button" onClick={() => inspect("index")} aria-haspopup="dialog">
            <Icon name="menu" size={16} /> Index
          </button>
          <a href="/" aria-label="Exit 3D and return to the portfolio"><Icon name="back" size={16} /> Exit 3D</a>
        </nav>
      </header>

      <div className="studio-stage" ref={stage} role="group" aria-label="Walk around the studio" aria-describedby="studio-guide">
        <RoomPrint name="poster0" work={wallArt[0]} />
        <RoomPrint name="poster1" work={wallArt[1]} />
        <RoomPrint name="monitor" work={content.projects.find(project => project.thumbnail || project.image)} />
        {stations.map(item =>
          <button
            key={item.id}
            type="button"
            data-pin={item.id}
            aria-label={item.title}
            aria-haspopup="dialog"
            className={`studio-pin${(target || near)?.id === item.id ? " selected" : ""}`}
            onClick={() => game.current?.visit(item)}
            onFocus={event => {
              if (event.currentTarget.matches(":focus-visible")) game.current?.reveal(item);
            }}
            hidden={!ready}
          >
            <span><Icon name={item.icon} size={16} /><span>{item.title}</span></span>
          </button>
        )}
      </div>

      {!ready && <div className="studio-status" role="status">
        {state === "loading" ? "Opening the studio…" :
          <>
            <img src="/studio.webp" alt="Gervie’s studio with a coding desk, design gallery and arcade" />
            <p>3D is unavailable here. You can still explore all the work.</p>
            <button type="button" onClick={() => inspect("index")}>Explore portfolio</button>
          </>}
      </div>}

      {ready && <div className="studio-tools">
        <p id="studio-guide">
          <span className="studio-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows to walk</span>
          <span className="studio-pointer">Click the floor to move or a label to explore.</span>
          <span className="studio-touch">Drag the joystick or tap a marker.</span>
        </p>
        <Joystick game={game} />
        <div className="studio-prompt" aria-live="polite">
          {target ? <button type="button" aria-label={`Cancel walk to ${target.title}`} onClick={() => game.current?.cancel()}>Walking to {target.title} <Icon name="close" size={16} /></button>
            : near && <button type="button" className="studio-primary" onClick={() => inspect(near.id)}>
              <kbd>E</kbd> Open {near.title}
            </button>}
        </div>
        <div className="studio-zoom">
          <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => game.current?.zoom(-1)}><Icon name="minus" size={16} /></button>
          <button type="button" aria-label="Reset view" onClick={() => game.current?.zoom(0)}><Icon name="focus" size={16} /></button>
          <button type="button" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => game.current?.zoom(1)}><Icon name="plus" size={16} /></button>
        </div>
      </div>}

      {panel && <StudioPanel key={panel.id} section={panel} previous={previous} selection={selection} inspect={inspect} Icon={Icon} rendering={state} {...content} />}
    </main>
  );
}
