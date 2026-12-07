// Posts the newly published Novidades (src/config/patchNotes.ts) to the
// game's Discord #novidades channel through a channel webhook.
//
// Run by .github/workflows/discord-novidades.yml right after a Production
// deploy succeeds, so a note is only ever posted once the change is live.
// It posts every entry whose id is in the deployed commit but was not in the
// previous Production deploy (oldest first, at most MAX_POSTS). With no
// previous commit it posts only the newest entry.
//
// Usage: node --experimental-strip-types scripts/postDiscordNews.mjs <currentSha> [previousSha]
// Env:   DISCORD_WEBHOOK_URL — the channel webhook. Unset → prints what it
//        would post and exits 0 (the Discord isn't set up yet).
//        SITE_URL — link at the end of each post (default the production site).
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const MAX_POSTS = 5;
const NOTES_PATH = "src/config/patchNotes.ts";
const SITE_URL = process.env.SITE_URL || "https://hordenova.vercel.app";
const GOLD = 0xd9a441;

const [currentSha, previousSha] = process.argv.slice(2);
if (!currentSha) {
  console.error("usage: postDiscordNews.mjs <currentSha> [previousSha]");
  process.exit(1);
}

const dir = mkdtempSync(join(tmpdir(), "novidades-"));

/** Loads PATCH_NOTES as it was at a given commit (null if unreadable there). */
async function notesAt(sha, tag) {
  let src;
  try {
    src = execFileSync("git", ["show", `${sha}:${NOTES_PATH}`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  } catch {
    return null;
  }
  const file = join(dir, `${tag}.ts`);
  writeFileSync(file, src);
  const mod = await import(pathToFileURL(file).href);
  return mod.PATCH_NOTES;
}

const current = await notesAt(currentSha, "current");
if (!current || current.length === 0) {
  console.log("No patch notes in the deployed commit — nothing to post.");
  process.exit(0);
}
const previous = previousSha ? await notesAt(previousSha, "previous") : null;

let fresh;
if (previous) {
  const seen = new Set(previous.map((n) => n.id));
  fresh = current.filter((n) => !seen.has(n.id));
} else {
  fresh = current.slice(0, 1);
}
fresh = fresh.slice(0, MAX_POSTS).reverse(); // oldest first, newest lands last in the channel

if (fresh.length === 0) {
  console.log("No new Novidades in this deploy — nothing to post.");
  process.exit(0);
}

const clip = (s, max) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

function toMessage(note) {
  const bullets = (note.highlights ?? []).map((h) => `• ${h.ptBR}`).join("\n");
  const body = [note.description.ptBR, bullets].filter(Boolean).join("\n\n");
  return {
    username: "HORDE NOVA",
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: clip(`Atualização no ar — ${note.title.ptBR}`, 256),
        url: SITE_URL,
        description: clip(`${body}\n\n▶ [Jogar agora](${SITE_URL})`, 4000),
        color: GOLD,
        footer: { text: `Novidades ${note.id} · ${note.dateIso}` },
      },
    ],
  };
}

const webhook = process.env.DISCORD_WEBHOOK_URL;
for (const note of fresh) {
  const message = toMessage(note);
  if (!webhook) {
    console.log(`[sem webhook] postaria ${note.id}:\n${JSON.stringify(message, null, 2)}`);
    continue;
  }
  const res = await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });
  if (!res.ok) {
    console.error(`Discord recusou ${note.id}: ${res.status} ${await res.text()}`);
    process.exit(1);
  }
  console.log(`Postado no Discord: ${note.id} — ${note.title.ptBR}`);
  await new Promise((r) => setTimeout(r, 1500)); // stay well under Discord's webhook rate limit
}
