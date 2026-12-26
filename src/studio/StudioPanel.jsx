import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { sections } from "./layout";
import { Artwork, Display, exhibitsFor, clean } from "./exhibits/content";
import "./exhibits/exhibits.css";

const keyFor = item => item?.slug || item?.initials || item?.metric;
const number = value => String(value).padStart(2,"0");

function StudioIndex({ inspect, Icon }) {
  return <nav className="exhibit-index" aria-label="Portfolio sections">
    {sections.map(entry => <button type="button" key={entry.id} onClick={() => inspect(entry.id)}>
      <Icon name={entry.icon} size={24} />{entry.title}
    </button>)}
  </nav>;
}

function Enlarged({ item, close, Icon, print }) {
  const [zoom, setZoom] = useState(false);
  return <div className="art-study">
    <div className="art-study-actions">
      <button type="button" autoFocus onClick={close}><Icon name="back" size={16} /> Gallery</button>
      <button type="button" onClick={() => setZoom(!zoom)}>{zoom ? "Fit image" : "Zoom in"}</button>
    </div>
    <div className="art-scroll" data-zoom={zoom} tabIndex={0}>
      <img src={item.image || item.thumbnail} alt={clean(item.alt || item.title)} />
    </div>
    <div className="art-study-info">
      <h3>{clean(item.title)}</h3>
      {item.description && <p>{clean(item.description)}</p>}
      {print ? <p>Sole District PH studio print</p> :
        <a href={`/designs#${encodeURIComponent(item.slug)}`}>Open in design archive</a>}
    </div>
  </div>;
}

export default function StudioPanel(props) {
  const { section, previous, selection, inspect, Icon, rendering, designsState } = props;
  const { kind, items } = exhibitsFor(props);
  const gallery = kind === "gallery";
  const prints = gallery && designsState === "error";
  const isIndex = kind === "index";
  const count = items.length;
  const index = Math.max(0,items.findIndex(entry => keyFor(entry) === selection));
  const item = items[index];
  const multiple = count > 1;
  const dialog = useRef(null);
  const stage = useRef(null);
  const engine = useRef(null);
  const gesture = useRef({});
  const [enlarged, setEnlarged] = useState(false);
  const [failed, setFailed] = useState(false);
  const flat = failed || rendering === "fallback";
  const slots = gallery && multiple && !flat ? [-1,0,1] : [0];

  useLayoutEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    return () => modal.close();
  }, []);

  useEffect(() => {
    if (rendering !== "ready" || flat || isIndex) return;
    let active = true;
    function fallback() { if (active) setFailed(true); }
    import("./exhibits/stage").then(({ mountExhibit }) => {
      if (active) engine.current = mountExhibit(stage.current,kind,fallback);
    }).catch(error => {
      console.warn("Exhibit rendering unavailable",error);
      fallback();
    });
    return () => {
      active = false;
      engine.current?.dispose();
      engine.current = null;
    };
  }, [kind,rendering,flat,isIndex,multiple]);

  function choose(step) {
    if (!multiple || !step) return;
    const next = (index + step + count) % count;
    engine.current?.turn(step);
    inspect(section.id, keyFor(items[next]));
  }
  function keyDown(event) {
    if (event.target.tagName === "SELECT" || enlarged || !multiple || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      choose(event.key === "ArrowRight" ? 1 : -1);
    }
  }
  function gestureStart(event) {
    if (event.isPrimary && event.button === 0) {
      gesture.current = {pointer:event.pointerId,x:event.clientX,y:event.clientY};
    }
  }
  function gestureEnd(event) {
    const start = gesture.current;
    if (start.pointer !== event.pointerId) return;
    const dx = event.clientX-start.x;
    const dy = event.clientY-start.y;
    start.pointer = null;
    if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.4 && multiple) {
      start.swiped = true;
      choose(dx<0 ? 1 : -1);
    }
  }
  function seeFrame() {
    setEnlarged(false);
    requestAnimationFrame(() => stage.current?.querySelector('[data-slot="0"] button')?.focus());
  }
  return <dialog className="exhibit" role="dialog" ref={dialog} aria-labelledby="exhibit-heading"
    data-exhibit={section.id} data-kind={kind} data-flat={flat} onKeyDown={keyDown}
    onCancel={event => { event.preventDefault(); if (enlarged) seeFrame(); else inspect(null); }}>
    <div className="exhibit-layout" inert={enlarged}>
      <header className="exhibit-top">
        <button type="button" aria-label="Back to studio" onClick={() => inspect(null)}>
          <Icon name="back" size={20} /><span>Back to studio</span>
        </button>
        <h2 id="exhibit-heading"><Icon name={section.icon || "cube"} size={20} />{prints ? "Studio prints" : section.title}</h2>
        {!isIndex && <button type="button" onClick={() => inspect("index")} aria-label="Studio index">
          <Icon name="menu" size={20} /><span>Index</span>
        </button>}
      </header>
      {isIndex ? <StudioIndex inspect={inspect} Icon={Icon} /> :
        <div ref={stage} className="exhibit-stage" onPointerDown={gestureStart} onPointerUp={gestureEnd}
          onClickCapture={event => {
            if (event.detail && gesture.current.swiped) { event.preventDefault(); event.stopPropagation(); }
          }}>
          <div className="exhibit-planes">
            {slots.map(slot => {
              const entry = slot ? items[(index+slot+count)%count] : item;
              return <div className="exhibit-plane" key={slot} data-slot={slot} aria-hidden={slot !== 0}>
                {gallery ?
                  <Artwork key={entry?.slug} item={entry} slot={slot} status={designsState} choose={choose} enlarge={() => setEnlarged(true)} /> :
                  <Display key={index} {...props} item={item} />}
              </div>;
            })}
          </div>
        </div>}
      {!isIndex && <div className="exhibit-controls">
        {multiple && <button type="button" aria-label="Previous" onClick={() => choose(-1)}><Icon name="back" size={20} /></button>}
        <div className="exhibit-caption" aria-live="polite" aria-atomic="true">
          {gallery && item && <div className="art-name">
            <strong>{clean(item.title)}</strong>
            <span>{prints ? "Sole District PH (archive offline)" : clean(item.collectionTitle || item.category)}</span>
          </div>}
          {count > 0 && <span className="page-number">{number(index+1)} / {number(count)}</span>}
          {multiple && <select aria-label={`Choose from ${section.title}`} value={index} onChange={event => choose(Number(event.target.value)-index)}>
            {items.map((entry,i) => <option key={keyFor(entry)} value={i}>
              {number(i+1)}. {clean(entry.title || entry.company)}
            </option>)}
          </select>}
          {gallery && item && <button type="button" onClick={() => setEnlarged(true)}>Enlarge</button>}
          {previous && previous.id !== section.id && <button type="button" onClick={() => inspect(previous.id,previous.item)}>Back to {previous.title}</button>}
        </div>
        {multiple && <button type="button" aria-label="Next" onClick={() => choose(1)}><Icon name="back" size={20} /></button>}
      </div>}
    </div>
    {enlarged && item && <Enlarged item={item} close={seeFrame} Icon={Icon} print={prints} />}
  </dialog>;
}
