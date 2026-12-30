// Self-hosts the face-mesh runtime so try-on photos never depend on a CDN.
import { cpSync, existsSync, mkdirSync, readdirSync } from "node:fs";
const from = "node_modules/@mediapipe/face_mesh";
const to = "public/vendor/face_mesh";
if (existsSync(from)) {
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(from)) if (f.startsWith("face_mesh")) cpSync(`${from}/${f}`, `${to}/${f}`);
}
