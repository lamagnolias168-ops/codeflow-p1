# Codeflow-P1 — Spec de mejoras del pipeline (cascos)

> Decisiones tomadas con Juandro en sesión de pruebas. Fuente de verdad para implementar.
> Estado: PLAN ESCRITO — implementación en próxima sesión (salvo lo marcado ✅ HECHO).
> Rama de trabajo: `feat/recraft-v4-i2i` (local, NO mergeada a master).

---

## ✅ Ya implementado en la rama (local, probado)
- **Recraft V4 en image-to-image**: `app/api/generate/route.js` → `model: "recraftv4"`, sin `style` (V4 rechaza `realistic_image`). Probado: genera OK.
- **Entrevista con Claude Haiku**: `app/api/interview/route.js` → nueva var `INTERVIEW_MODEL` (default `claude-haiku-4-5`) para no pisar el Sonnet de `instruction`. Probado: modo `live`.
- **Foto subida = lienzo**: `app/pipeline/diseno/page.jsx` → `baseImage = job.referenceImage || plantilla del modelo`. Probado con base64: genera sobre la foto subida. (PRIORIDAD #29)
- **.env.local local**: `RECRAFT_API_KEY` (nueva), `ANTHROPIC_API_KEY`, `INTERVIEW_MODEL=claude-haiku-4-5`, `PROMPT_MODEL=claude-sonnet-4-6`, `VISION_MODEL=claude-sonnet-4-6`, `CHAT_MODEL=claude-haiku-4-5`.

---

## 📋 Decisiones (pendientes de implementar)

### Generación / Recraft
1. **strength (keepLevel) default = ALTO (0.2)** — conservar casi todo el casco original (forma, visor, marca), aplicar diseño solo donde se indique. *(prioridad, junto con foto=lienzo)*
2. **1 variante por generación** (count=1) — rápido/barato, se itera con feedback.
3. **Resolución = elección MANUAL** — agregar selector en la UI (no fija).
26. **keepLevel fijo en alto, NO expuesto al cliente** (coherente con #1; una variable menos).
27. **Negative prompt fijo** — sumar siempre: "no deformar casco, no tapar visor, no texto extra, no marca de agua".
19. **Realismo: solo modificadores básicos** (cámara + luz neutra fijos), no variar por escena.

### Lienzo / forma / máscara
4. **Imagen de inspiración de diseño** — subir una imagen (ej. dragón) → Claude (Sonnet visión) la describe → ese texto se inyecta al prompt (Recraft i2i solo toma 1 imagen).
5. + 9. + 13. **Proteger zonas vía INPAINT con máscara real** (`/images/inpaint`): el diseño se aplica solo en la zona marcada; visor/ventilaciones intactos. **Máscara FIJA por modelo** (la zona disenable del integral es siempre igual).
12. **Preservar el logo del casco base** (si la foto base trae el logo EDGE, no pintar encima).

### Entrevista / prompt
18. **Prompt final en INGLÉS** — cliente responde en español, `instruction` (Sonnet) arma el prompt en inglés para Recraft.
20. **Prompt detallado y específico** (zona, estilo, colores, marca, forma, no-tocar).
25. **Entrevista: 6 preguntas** principales (ok así).

### Escena / video / entregable
8. **Escena la elige el cliente + poder subir referencias de escena.**
17. **Video cinemático con escena** (movimiento de cámara + ambiente), no solo 360 turntable. Requiere `HIGGSFIELD_API_KEY`.
7. **Vectorización SVG solo al APROBAR** (no en cada generación).
15. **Entregable = PNG + SVG editable + video** (paquete completo).
16. **Distribución (N8N): definir después.**

### Datos / persistencia / robustez
10. **Guardar jobs en Supabase** (tabla `design_jobs`, proyecto `jsfxjqrruwndvzgzqfna`).
11. **Historial de versiones navegable** (v1, v2, v3 + volver atrás).
21. **Copiar imágenes generadas a Supabase Storage** (no depender de URLs de img.recraft.ai que pueden expirar).
22. **Arreglar bug de manejo de errores**: `generate/route.js` hace `r.json()` sin chequear status → muestra "Unexpected token JSON" en vez del error real de Recraft (401, sin crédito, etc.). Chequear `r.ok` y devolver el texto real.
14. **Mostrar costos de API transparente** al cliente.
23. **Concurrencia: no por ahora** (pocos usuarios / fase prueba).
24. **Anónimo por ahora** (sin login; client_id demo).

### Despliegue
28. **Deploy a Vercel al final**: cuando se valide en local, subir la rama + merge + cargar `ANTHROPIC_API_KEY` y `RECRAFT_API_KEY` (nueva) en Vercel para que `codeflow-p1.vercel.app` funcione igual que local.
   - ⚠️ Recordatorio: la `RECRAFT_API_KEY` en Vercel hoy es la VIEJA (muerta). Hay que actualizarla.
   - ⚠️ Rotar las keys pegadas en chat (Recraft + Anthropic) por seguridad.

---

---

## 🔬 Ronda profunda (decisiones de arquitectura/implementación)

### Lienzo, máscara y forma
- **D1. Inpaint con máscara fija SOLO en el path plantilla.** Si el cliente sube su propia foto cruda → i2i con strength (sin máscara). PERO ver D5.
- **D2. Inpaint en vez de strength (path plantilla):** la zona marcada se regenera full (diseño fuerte) y el resto queda 100% intacto → resuelve la tensión "conservar forma vs diseño visible".
- **D5. Todo modelo se onboarda PRE-TRABAJADO con su máscara.** Siempre se genera sobre un modelo ya "masked"; la foto del cliente se convierte en un modelo trabajado (no i2i crudo). El visor se protege por la máscara del modelo.
- **D9. Onboarding de modelo semi-automático (Claude/CV):** subís foto → el sistema propone la máscara (detecta visor/zonas) → vos la ajustás → queda como modelo reusable.
- **D14. Máscaras en Supabase Storage** (PNG por modelo) + referencia en `helmet-models.json`/tabla.

### Procesos / arquitectura
- **D7+D10. Raster y vector = procesos separados, orquestados por UN job con dos outputs** (raster del casco render + vector solo si aplica, como pasos distintos internos).
- **D6. Generación async + polling** (evita el corte de 10s de Vercel Hobby).
- **D11. Estado del job async vive en Supabase (`design_jobs`)**; el front pollea desde ahí.
- **D12. ❌ DESCARTADO — seed NO funciona en V4.** Verificado contra la API: V4 acepta `random_seed` pero NO fija el resultado (mismo seed → imágenes distintas). La consistencia entre iteraciones la da el **inpaint** (la zona no marcada se preserva literal), no el seed.

### ⚠️ Hallazgos verificados contra la API/doc real de Recraft (2026-06-22)
- **Inpaint = `POST /v1/images/inpaint`. Máscara: BLANCO = rediseñar, NEGRO = preservar** (visor/ventilaciones → negro). Máx imagen 5MB / 16MP / 4096px.
- **❗ Inpaint SOLO soporta Recraft V3 (y V3 Vector), NO V4.** → split de modelos por path:
  - Path **plantilla con máscara** → **inpaint V3** (preciso, protege visor por máscara).
  - Path **foto del cliente sin máscara** → **i2i V4** (mejor calidad, visor protegido solo por prompt).
  - Decisión pendiente: si se prioriza máscara precisa, el render fino es V3; si se prioriza calidad V4, no hay inpaint. Evaluar al implementar.
- **V4 i2i NO acepta `style: realistic_image`** (omitir style). V3 sí.
- **Recraft V3 NO soporta `2048x2048`** (usar rectángulos válidos, ej. 2048x1024).

### Prompt / calidad
- **D4. Estructura de prompt = plantilla por secciones fija:** `[shape/model] + [design zone] + [style] + [colors] + [brand] + [protect] + [camera/light]`. Sonnet rellena slots.
- **D16. Quality gate solo en la versión a APROBAR:** Claude (visión) verifica visor intacto / forma respetada / diseño aplicado, antes de aprobar (no en cada iteración).
- **D8(repro). Guardar metadata por versión:** prompt final, modelo (v4), strength, escena, seed.

### Costo / robustez / storage
- **D13. Costo real desde Recraft:** leer el campo `credits` de cada respuesta y calcular costo real (no hardcodear 0.16/0.32).
- **D3(storage). Copiar a Supabase Storage SOLO al aprobar** (iteraciones intermedias quedan como URL Recraft).
- **D15. Degradación: error claro + reintento (recuperable) Y fallback degradado (caída total)** — el flujo nunca muere del todo. Va junto con el fix del bug de errores (#22).

---

## Orden sugerido de implementación
1. (HECHO) Foto=lienzo + V4 + Claude entrevista.
2. strength default alto + negative prompt + prompt inglés/detallado (instruction).
3. Inpaint con máscara fija por modelo (proteger visor).
4. Persistencia: Supabase jobs + Storage de imágenes + historial.
5. Imagen de inspiración (Claude visión → prompt).
6. Escena elegible + video cinemático (Higgsfield).
7. Deploy a Vercel + rotar keys.
