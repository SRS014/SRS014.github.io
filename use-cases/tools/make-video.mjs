// Turns a real screen recording (WebM from capture.mjs --video) into a silent MP4, a poster JPG and
// WebVTT captions timed from capture-log.json. Speeds the recording up so loading waits don't drag.
//
//   FFMPEG=<path to ffmpeg> node make-video.mjs <capDir> <outBase> <captions.json> [speed]
// captions.json: { "<shot name>": "caption text", ... }  (one caption per captured shot)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [capDir, outBase, captionsFile, speedArg] = process.argv.slice(2);
const speed = Number(speedArg ?? 4);
const ffmpeg = process.env.FFMPEG;
const log = JSON.parse(readFileSync(join(capDir, "capture-log.json"), "utf8"));
const captions = JSON.parse(readFileSync(captionsFile, "utf8"));
// Use the exact recording this capture run wrote. Playwright never clears _video, so an older
// recording from an earlier run could otherwise be picked and mismatch the caption timings.
const webm = log.find((l) => l.video)?.video;
if (!webm || !existsSync(webm)) throw new Error(`capture-log.json names no recording that exists (${webm ?? "none"}). Re-run capture.mjs with --video.`);

execFileSync(ffmpeg, ["-y", "-i", webm, "-an", "-vf", `setpts=PTS/${speed},scale=1280:-2,fps=30`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "26", "-movflags", "+faststart", `${outBase}.mp4`], { stdio: "ignore" });

const ts = (s) => { const ms = Math.max(0, Math.round(s * 1000)); const h = String(Math.floor(ms / 3600000)).padStart(2, "0"); const m = String(Math.floor(ms / 60000) % 60).padStart(2, "0"); const sec = String(Math.floor(ms / 1000) % 60).padStart(2, "0"); return `${h}:${m}:${sec}.${String(ms % 1000).padStart(3, "0")}`; };
const shots = log.filter((l) => l.status === "captured" && captions[l.name]);
let vtt = "WEBVTT\n\n";
shots.forEach((s, i) => {
  const start = s.start / speed;
  const end = (shots[i + 1]?.start ?? s.end) / speed;
  vtt += `${i + 1}\n${ts(start)} --> ${ts(Math.max(end, start + 1.5))}\n${captions[s.name]}\n\n`;
});
writeFileSync(`${outBase}.vtt`, vtt);

// Poster: the frame at the end of the shot named "poster" in captions, or the last shot.
const posterShot = shots.find((s) => s.name === captions.__poster) ?? shots.at(-1);
execFileSync(ffmpeg, ["-y", "-ss", String(Math.max(0, posterShot.end / speed - 0.3)), "-i", `${outBase}.mp4`, "-frames:v", "1", "-q:v", "3", `${outBase}-poster.jpg`], { stdio: "ignore" });
console.log(`wrote ${outBase}.mp4, .vtt (${shots.length} cues), -poster.jpg; ${(log.filter((l) => l.end).at(-1).end / speed).toFixed(0)} s`);
