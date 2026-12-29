/* the remake's own page: one battle, in the new look. Nothing here is
   imported by the original game, which still starts from main.jsx. */

import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "../index.css";
import "./remake.css";
import { WEAPONS } from "../core/data.js";
import { unlockAudio, preloadAudio, preloadCritical, preloadWeapons, playActionSelect, setRemakeMusic } from "../view/audio.js";
import { createStage } from "./stage.js";
import { createDuel, SHOTS } from "./duel.js";
import { scroll } from "./ornament.js";

setRemakeMusic();

/* the gilt frame round a portrait: a double rule with a scroll grown out
   of each corner, drawn by the hand that did the armour */
function Frame() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, x = c.getContext("2d"), W = c.width, H = c.height, m = 22;
    x.clearRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#f0cf86"); g.addColorStop(0.45, "#a87a30"); g.addColorStop(0.6, "#e2b961"); g.addColorStop(1, "#7a5521");
    x.strokeStyle = x.fillStyle = g;
    x.lineWidth = 5; x.strokeRect(m, m, W - m * 2, H - m * 2);
    x.lineWidth = 1.5; x.strokeRect(m + 8, m + 8, W - m * 2 - 16, H - m * 2 - 16);
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      x.save(); x.translate(sx > 0 ? m : W - m, sy > 0 ? m : H - m); x.scale(sx, sy);
      scroll(x, 0, 6, 0.12, 27, 1, 1); scroll(x, 6, 0, Math.PI / 2 - 0.12, 27, -1, 1);
      x.beginPath(); x.arc(2, 2, 6, 0, 7); x.fill();
      x.restore();
    }
  }, []);
  return <canvas ref={ref} width={272} height={320} aria-hidden="true" />;
}

function Side({ u, odds, face, right }) {
  const k = u.hp / u.maxHp;
  return (
    <div className={"rm-side" + (right ? " r" : "")}>
      <div className="rm-face">{face && <img src={face} alt="" />}<Frame /></div>
      <div className="rm-body">
        <div className="rm-name rm-cap">{u.name}</div>
        <div className="rm-cls">{u.cls}, level {u.lvl}, {WEAPONS[u.weaponKey].name}</div>
        <div className="rm-hp">
          <span className="rm-hpn" aria-label={`${u.hp} of ${u.maxHp} HP`}>{u.hp}</span>
          <div className="rm-bar"><i className="lag" style={{ transform: `scaleX(${k})` }} /><i className="now" style={{ transform: `scaleX(${k})` }} /></div>
        </div>
        <div className="rm-odds">
          <span>Dmg<b>{odds.dmg}</b>{odds.doubles && <em>x2</em>}</span>
          <span>Hit<b>{odds.acc}</b></span>
          <span>Crit<b>{odds.crit}</b></span>
        </div>
      </div>
    </div>
  );
}

function Remake() {
  const mount = useRef(null), duel = useRef(null), stageRef = useRef(null);
  const [view, setView] = useState(null);
  const [load, setLoad] = useState(0);
  const [faces, setFaces] = useState({});
  const [begun, setBegun] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let dead = false, stage;
    const q = new URLSearchParams(location.search);
    const small = Math.min(window.innerWidth, window.innerHeight) < 520;
    createStage(mount.current, { quality: q.get("quality") === "low" || small ? 0 : 1, onProgress: setLoad }).then((s) => {
      if (dead) return s.dispose();
      stage = stageRef.current = s;
      duel.current = createDuel(s, setView);
      setFaces({ kaelen: s.portrait("kaelen"), garrick: s.portrait("garrick") });
      s.cut(SHOTS.title);
      s.move({ ...SHOTS.title, pos: [-3.0, 0.95, 7.2] }, 16000);
      if (import.meta.env.DEV) window.__remake = { stage: s, duel: duel.current, begin: () => setBegun(true) };
      if (!q.has("still")) s.start();
      setLoad(2);
    }).catch((e) => { console.error(e); setError(true); });
    return () => { dead = true; stage?.dispose(); };
  }, []);

  const begin = () => {
    preloadAudio(); preloadCritical(); preloadWeapons(["sword", "axe"]); unlockAudio(); playActionSelect();
    setBegun(true);
    stageRef.current.move(SHOTS.wide, 1700);
  };

  return (
    <main className="rm">
      <div className="rm-stage" ref={mount} />
      {load === 2 && !begun && (
        <section className="rm-title">
          <h1 className="rm-cap">Ashfen<br />Pass</h1>
          <p>Kaelen meets the warlord Garrick on the terrace of the keep. Only one of them leaves it.</p>
          <button className="rm-btn rm-cap" onClick={begin}>Draw steel</button>
        </section>
      )}
      {begun && view && (
        <>
          <footer className={"rm-foot" + (view.quiet ? " quiet" : "")}>
            <Side u={view.kaelen} odds={view.forecast.kaelen} face={faces.kaelen} />
            <div className="rm-mid">
              {view.over
                ? <button className="rm-btn rm-cap" onClick={() => { playActionSelect(); duel.current.reset(); }}>Fight again</button>
                : <button className="rm-btn rm-cap" disabled={view.busy} onClick={() => { playActionSelect(); duel.current.attack(); }}>Attack</button>}
            </div>
            <Side u={view.garrick} odds={view.forecast.garrick} face={faces.garrick} right />
          </footer>
          {view.pops.map((p) => <div key={p.id} className={"rm-pop rm-cap " + p.kind} style={{ left: p.x + "%", top: p.y + "%" }}>{p.text}</div>)}
          {view.banner && <div className="rm-banner rm-cap" role="status">{view.banner.text}</div>}
          {view.over && (
            <div className={"rm-end " + view.over} role="status">
              <div className="rm-cap">{view.over === "win" ? "Victory" : "Defeat"}</div>
              <p>{view.over === "win" ? "Garrick has fallen. The keep is yours." : "Kaelen has fallen."}</p>
            </div>
          )}
        </>
      )}
      {load !== 2 && (
        <div className="rm-load">
          {error ? "This scene could not start. It needs a browser with WebGL 2 turned on." : <>Lighting the candles<span><i style={{ width: `${Math.min(1, load) * 100}%` }} /></span></>}
        </div>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<Remake />);
