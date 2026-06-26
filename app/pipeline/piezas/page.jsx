"use client";

import { useEffect, useRef, useState } from "react";
import StepShell from "../../_components/StepShell";
import { getStep, nextSlug, prevSlug } from "../../_lib/steps";
import { useJob } from "../../_lib/useJob";
import helmetModels from "../../_lib/helmet-models.json";

const SLUG = "piezas";

function modelBaseImage(helmetModel) {
  const id = typeof helmetModel === "string" ? helmetModel : helmetModel?.id;
  const m = helmetModels.models.find((x) => x.id === id);
  let src = m?.imagen_base || null;
  // ruta relativa (/helmet-bases/..) -> absoluta, para que fal pueda fetchearla
  if (src && !src.startsWith("http") && typeof window !== "undefined") src = window.location.origin + src;
  return src;
}

const LABELS = {
  proteger: { color: [34, 197, 94], txt: "Proteger (no cambia)" },
  editable: { color: [239, 68, 68], txt: "Editable (se diseña)" },
};
const BUILD_COLOR = [250, 204, 21]; // amarillo = pieza en construcción

export default function PiezasPage() {
  const step = getStep(SLUG);
  const { job, update, ready } = useJob();
  const [pieces, setPieces] = useState([]);
  const [building, setBuilding] = useState({ points: [], box: null, maskDataUri: null });
  const [mode, setMode] = useState("add"); // add | remove | box
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [imgEl, setImgEl] = useState(null);

  const baseRef = useRef(null);
  const overlayRef = useRef(null);
  const idRef = useRef(0);
  const drag = useRef(null); // {x0,y0} en coords de imagen
  const cacheRef = useRef(new Map()); // id -> {canvas, key} máscaras ya pintadas (evita parpadeo)

  const helmetSrc = ready ? modelBaseImage(job.helmetModel) || job.baseImage || job.referenceImage : null;

  useEffect(() => {
    if (!helmetSrc) return;
    const im = new Image();
    im.onload = () => setImgEl(im);
    im.src = helmetSrc;
  }, [helmetSrc]);

  useEffect(() => {
    if (!imgEl) return;
    const b = baseRef.current, o = overlayRef.current;
    b.width = o.width = imgEl.naturalWidth;
    b.height = o.height = imgEl.naturalHeight;
    b.getContext("2d").drawImage(imgEl, 0, 0);
  }, [imgEl]);

  useEffect(() => { redraw(); }, [pieces, building, imgEl, mode]);

  // Devuelve (cacheado) un canvas con la máscara ya recoloreada. Solo carga/procesa
  // la imagen la PRIMERA vez por (id, color); después la reusa → sin parpadeo.
  function ensureCanvas(id, dataUri, rgb, alpha) {
    const key = `${rgb.join(",")}-${alpha}-${dataUri.length}`;
    const hit = cacheRef.current.get(id);
    if (hit && hit.key === key) return Promise.resolve(hit.canvas);
    return new Promise((resolve) => {
      const m = new Image();
      m.onload = () => {
        const c = document.createElement("canvas");
        c.width = imgEl.naturalWidth; c.height = imgEl.naturalHeight;
        const cx = c.getContext("2d");
        cx.drawImage(m, 0, 0, c.width, c.height);
        const data = cx.getImageData(0, 0, c.width, c.height);
        const d = data.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > 128) { d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = alpha; }
          else d[i + 3] = 0;
        }
        cx.putImageData(data, 0, 0);
        cacheRef.current.set(id, { canvas: c, key });
        resolve(c);
      };
      m.onerror = () => resolve(null);
      m.src = dataUri;
    });
  }

  async function redraw() {
    const o = overlayRef.current;
    if (!o || !imgEl) return;
    // 1) preparamos TODAS las capas (cacheadas) antes de tocar el canvas
    const layers = [];
    for (const p of pieces) layers.push(await ensureCanvas(p.id, p.maskDataUri, LABELS[p.label].color, 120));
    let buildLayer = null;
    if (building.maskDataUri) buildLayer = await ensureCanvas("building", building.maskDataUri, BUILD_COLOR, 150);
    // 2) componemos de UNA sola vez (síncrono) → sin parpadeo
    const ctx = o.getContext("2d");
    ctx.clearRect(0, 0, o.width, o.height);
    for (const c of layers) if (c) ctx.drawImage(c, 0, 0);
    if (buildLayer) ctx.drawImage(buildLayer, 0, 0);
    if (building.box) {
      const b = building.box;
      ctx.strokeStyle = mode === "erasebox" ? "rgb(239,68,68)" : "rgb(250,204,21)";
      ctx.lineWidth = Math.max(2, o.width / 300);
      ctx.strokeRect(b.x_min, b.y_min, b.x_max - b.x_min, b.y_max - b.y_min);
    }
  }

  function coords(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const W = imgEl.naturalWidth, H = imgEl.naturalHeight;
    let x = ((e.clientX - rect.left) / rect.width) * W;
    let y = ((e.clientY - rect.top) / rect.height) * H;
    // acotar a los bordes de la imagen (evita coords fuera de rango → fal 422)
    x = Math.max(0, Math.min(W - 1, x));
    y = Math.max(0, Math.min(H - 1, y));
    return { x, y };
  }

  async function runSegment(points, box) {
    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/segment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: helmetSrc, prompts: points, box }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error([data.error, data.details].filter(Boolean).join(" — ") || "Error");
      setBuilding((b) => ({ ...b, maskDataUri: data.maskDataUri }));
    } catch (err) {
      setError(String(err.message || err));
    } finally {
      setLoading(false);
    }
  }

  // --- interacciones ---
  function onPointerDown(e) {
    if (!imgEl || loading) return;
    const c = coords(e);
    if (mode === "box" || mode === "erasebox") { drag.current = { x0: c.x, y0: c.y }; return; }
    const label = mode === "remove" ? 0 : 1;
    const points = [...building.points, { x: c.x, y: c.y, label }];
    setBuilding((b) => ({ ...b, points }));
    runSegment(points, building.box);
  }
  function onPointerMove(e) {
    if ((mode !== "box" && mode !== "erasebox") || !drag.current) return;
    const c = coords(e);
    const box = {
      x_min: Math.min(drag.current.x0, c.x), y_min: Math.min(drag.current.y0, c.y),
      x_max: Math.max(drag.current.x0, c.x), y_max: Math.max(drag.current.y0, c.y),
    };
    setBuilding((b) => ({ ...b, box }));
  }
  async function onPointerUp() {
    if ((mode === "box" || mode === "erasebox") && drag.current && building.box) {
      const b = building.box;
      const ok = b.x_max - b.x_min > 8 && b.y_max - b.y_min > 8;
      if (mode === "box" && ok) {
        runSegment(building.points, building.box);
      } else if (mode === "erasebox" && ok && building.maskDataUri) {
        // borrar (negro) la máscara dentro del recuadro — client-side, sin fal
        const newUri = await eraseInBox(building.maskDataUri, b);
        cacheRef.current.delete("building");
        setBuilding((bb) => ({ ...bb, maskDataUri: newUri, box: null }));
      } else {
        setBuilding((bb) => ({ ...bb, box: null }));
      }
    }
    drag.current = null;
  }

  function eraseInBox(dataUri, box) {
    return new Promise((resolve) => {
      const m = new Image();
      m.onload = () => {
        const c = document.createElement("canvas");
        c.width = imgEl.naturalWidth; c.height = imgEl.naturalHeight;
        const cx = c.getContext("2d");
        cx.drawImage(m, 0, 0, c.width, c.height);
        cx.fillStyle = "black"; // negro = quitar de la selección
        cx.fillRect(box.x_min, box.y_min, box.x_max - box.x_min, box.y_max - box.y_min);
        resolve(c.toDataURL("image/png"));
      };
      m.onerror = () => resolve(dataUri);
      m.src = dataUri;
    });
  }

  function confirmPiece() {
    if (!building.maskDataUri) return;
    const piece = { id: ++idRef.current, maskDataUri: building.maskDataUri, label: "proteger" };
    setPieces((p) => [...p, piece]);
    setBuilding({ points: [], box: null, maskDataUri: null });
  }
  function cancelBuild() { setBuilding({ points: [], box: null, maskDataUri: null }); }
  function toggle(id) {
    setPieces((ps) => ps.map((p) => p.id === id ? { ...p, label: p.label === "proteger" ? "editable" : "proteger" } : p));
  }
  function remove(id) { setPieces((ps) => ps.filter((p) => p.id !== id)); }

  function handleNext() {
    update({ pieces: pieces.map(({ id, label, maskDataUri }) => ({ id, label, maskDataUri })) });
  }

  function downloadComposite() {
    if (!imgEl) return;
    const c = document.createElement("canvas");
    c.width = imgEl.naturalWidth; c.height = imgEl.naturalHeight;
    const ctx = c.getContext("2d");
    ctx.drawImage(baseRef.current, 0, 0);
    ctx.drawImage(overlayRef.current, 0, 0);
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = "casco-con-mascaras.png";
    a.click();
  }

  if (ready && !helmetSrc) {
    return (
      <StepShell step={step} backHref={`/pipeline/${prevSlug(SLUG)}`}>
        <p className="text-center text-slate-400">Primero elegí el modelo de casco en el paso anterior.</p>
      </StepShell>
    );
  }

  const modeBtn = (m, label) => (
    <button
      onClick={() => setMode(m)}
      className={`rounded px-3 py-1.5 text-xs font-medium transition ${mode === m ? "bg-sky-500 text-white" : "bg-white/10 text-slate-300 hover:bg-white/20"}`}
    >{label}</button>
  );

  return (
    <StepShell
      step={step}
      onNext={handleNext}
      nextHref={`/pipeline/${nextSlug(SLUG)}`}
      backHref={`/pipeline/${prevSlug(SLUG)}`}
      nextLabel="Guardar piezas"
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {modeBtn("add", "➕ Agregar")}
            {modeBtn("remove", "➖ Quitar")}
            {modeBtn("box", "▭ Caja")}
            {modeBtn("erasebox", "▭➖ Borrar caja")}
            <span className="ml-1 text-[11px] text-slate-500">
              {mode === "add" && "clic en la pieza"}
              {mode === "remove" && "clic en lo que SOBRA (resta)"}
              {mode === "box" && "arrastrá un recuadro sobre la pieza"}
              {mode === "erasebox" && "arrastrá un recuadro sobre lo que querés BORRAR"}
              {loading && " · ⏳"}
            </span>
          </div>
          <div className="relative inline-block w-full overflow-hidden rounded-lg border border-white/10">
            <canvas ref={baseRef} className="w-full" />
            <canvas
              ref={overlayRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={onPointerUp}
              className={`absolute inset-0 w-full ${mode === "box" || mode === "erasebox" ? "cursor-crosshair" : "cursor-pointer"}`}
            />
          </div>
          {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

          {/* controles de la pieza en construcción */}
          {(building.maskDataUri || building.points.length || building.box) && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-2">
              <span className="text-xs text-yellow-300">Pieza en construcción (amarillo)</span>
              <button onClick={confirmPiece} disabled={!building.maskDataUri} className="ml-auto rounded bg-green-600 px-3 py-1 text-xs font-medium hover:bg-green-500 disabled:opacity-40">✓ Confirmar</button>
              <button onClick={cancelBuild} className="rounded bg-white/10 px-2 py-1 text-xs hover:bg-white/20">Cancelar</button>
            </div>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs text-slate-400">Piezas confirmadas — tildá proteger/editable:</p>
          {pieces.length === 0 ? (
            <p className="text-sm text-slate-600">Aún no confirmaste ninguna. Marcá una pieza y apretá ✓ Confirmar.</p>
          ) : (
            <ul className="space-y-2">
              {pieces.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3">
                  <span className="h-4 w-4 rounded" style={{ background: `rgb(${LABELS[p.label].color.join(",")})` }} />
                  <span className="flex-1 text-sm">Pieza {i + 1}</span>
                  <button onClick={() => toggle(p.id)} className="rounded bg-white/10 px-2 py-1 text-xs hover:bg-white/20">{LABELS[p.label].txt}</button>
                  <button onClick={() => remove(p.id)} className="text-xs text-slate-500 hover:text-red-400">✕</button>
                </li>
              ))}
            </ul>
          )}
          {pieces.length > 0 && (
            <button onClick={downloadComposite} className="mt-3 rounded bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20">
              ⬇ Descargar imagen con máscaras
            </button>
          )}
          <p className="mt-4 text-[11px] text-slate-600">
            🟢 Proteger = queda exacto. 🔴 Editable = el diseño lo pinta. Para piezas que sobresalen (spoiler, mentonera) usá <b>▭ Caja</b> o <b>➖ Quitar</b>.
          </p>
        </div>
      </div>
    </StepShell>
  );
}
