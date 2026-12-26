import { useState } from "react";

export const clean = text => text?.replace(/\s*\u2014\s*/g, ", ");

const games = [
  { slug:"typing", title:"Typing test", href:"/playground", icon:"code" },
  { slug:"aim", title:"Aim Lab", href:"/aim-lab", icon:"focus" },
  { slug:"climber", title:"Stack Climber", href:"/stack-climber", icon:"layers" },
];

export function exhibitsFor({ section, projects, projectsState, designs, designsState, studioPrints, careerImpact, workHistory }) {
  switch (section.id) {
    case "designs": return { kind:"gallery", items:designsState === "error" ? studioPrints : designs };
    case "projects": return { kind:"monitor", items:projectsState === "error" ? careerImpact : projects };
    case "stack": return { kind:"monitor", items:[] };
    case "impact": return { kind:"monitor", items:careerImpact };
    case "playground": return { kind:"arcade", items:games };
    case "experience": return { kind:"experience", items:workHistory };
    default: return { kind:section.id, items:[] };
  }
}

function Notice({ type, status }) {
  if (status === "loading") return <p role="status">Loading {type}…</p>;
  if (status === "error") return <div role="status"><p>Couldn’t load {type}.</p>
    <button type="button" onClick={() => window.location.reload()}>Try again</button></div>;
  return <p>No {type} are published right now. <a href="/contact">Get in touch</a></p>;
}

export function Artwork({ item, slot, choose, enlarge, status }) {
  const [failed, setFailed] = useState(false);
  const src = slot ? item?.thumbnail || item?.image : item?.image || item?.thumbnail;
  if (!item) return <div className="empty-frame"><Notice type="designs" status={status} /></div>;
  if (!src || failed) return <div className="empty-frame"><h3>{clean(item.title)}</h3>
    {!slot && status !== "error" && <a href={`/designs#${encodeURIComponent(item.slug)}`}>View design details</a>}</div>;
  return (
    <button type="button" className="gallery-print" onClick={() => slot ? choose(slot) : enlarge()}
      aria-label={`${slot ? "Show" : "Enlarge"} ${clean(item.title)}`} tabIndex={slot ? -1 : 0}>
      <img src={src} alt={clean(item.alt || item.title)} draggable="false" onError={() => setFailed(true)} />
    </button>
  );
}

function Screen({ item, section, inspect, projects, projectsState, coreStack, Icon }) {
  const highlights = section.id === "projects" && projectsState === "error";
  const project = section.id === "projects" && !highlights;
  const cover = project && (item?.image || item?.thumbnail);
  const [broken, setBroken] = useState(false);
  return (
    <div className="device-screen">
      <nav aria-label="Workstation">
        {[["projects","Projects"],["stack","Tech stack"],["impact","Engineering"]].map(([id,name]) =>
          <button key={id} type="button" aria-pressed={id === section.id} onClick={() => { if (id !== section.id) inspect(id); }}>{name}</button>)}
      </nav>
      {section.id === "stack" ?
        <div className="technology-screen">
          <ul>{coreStack.map(tool => <li key={tool}>{tool}</li>)}</ul>
          <a href="/stack">View full tech stack <Icon name="arrow" size={16} /></a>
        </div> : !item ?
        <div className="empty-screen"><Notice type="projects" status={projectsState} /></div> :
        <div className="workstation-story">
          {cover && !broken ?
            <a className="workstation-image" href={item.href} aria-label={clean(item.title)}>
              <img src={cover} alt={clean(item.imageAlt || item.title)} onError={() => setBroken(true)} />
            </a> :
            <div className="workstation-metric" aria-hidden="true">
              {item.metric || <Icon name="code" size={96} />}{item.unit && <small>{item.unit}</small>}
            </div>}
          <article>
            {highlights && <strong>{item.source}</strong>}
            <h3>{clean(item.title)}</h3>
            <p>{clean(item.summary || item.detail)}</p>
            {highlights && <div className="exhibit-offline">Case studies are offline. <button type="button" onClick={() => window.location.reload()}>Retry</button></div>}
            {(project || projects.some(p => p.href === item.href)) &&
              <a className="studio-primary" href={item.href}>Read case study <Icon name="arrow" size={16} /></a>}
          </article>
        </div>}
    </div>
  );
}

export function Display(props) {
  const { section, profile, socialLinks, item, Icon, inspect } = props;
  switch (section.id) {
    case "projects":
    case "impact":
    case "stack":
      return <Screen {...props} />;
    case "experience":
      return <article className="paper-content history-page">
        <p className="date-line">{item.period}</p>
        <h3>{item.company}</h3>
        <strong>{item.role}</strong>
        <ul>{item.highlights.map(line => <li key={line}>{clean(line)}</li>)}</ul>
        <button type="button" onClick={() => inspect("impact")}>Engineering work <Icon name="arrow" size={16} /></button>
      </article>;
    case "profile":
      return <article className="paper-content profile-badge">
        <img src={profile.portraitUrl} alt={profile.name} />
        <h3>{profile.name}</h3>
        <strong>{clean(profile.headline)}</strong>
        <p className="date-line">{profile.location}</p>
        <p>{clean(profile.bioPrimary)}</p>
        <p>{clean(profile.bioSecondary)}</p>
        <a className="resume-download" href={profile.resumeUrl} download>Download résumé <Icon name="download" size={16} /></a>
      </article>;
    case "contact":
      return <article className="paper-content contact-letter">
        <Icon name="mail" size={40} />
        <h3>{clean(profile.availabilityText)}</h3>
        <p>{profile.name}<br />{profile.location}</p>
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
        <div className="letter-links">
          {socialLinks.filter(link => /^https?:/i.test(link.url)).map(link =>
            <a target="_blank" rel="me noreferrer" key={link.url} href={link.url}>{link.platform}</a>)}
        </div>
        <a className="letter-action" href="/contact">Contact me <Icon name="arrow" size={16} /></a>
      </article>;
    case "playground":
      return <article className="arcade-screen">
        <Icon name={item.icon} size={64} />
        <h3>{item.title}</h3>
        <a className="studio-primary" href={item.href}><Icon name="play" size={20} /> Play game</a>
      </article>;
  }
}
