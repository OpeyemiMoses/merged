import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "brand", "mascots");

// Load .env from repo root without logging secrets
const envPath = path.join(rootDir, ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const SHARED_STYLE = [
  "Ultra-high-craft 3D designer vinyl toy mascot rendered in Cinema 4D & Octane Render with Pixar studio lighting ($2,000 commercial brand mascot quality).",
  "Single standalone floating glossy spherical creature-head orb (NO human body, NO neck, NO glass helmet bubble around it, NO ushanka hat, NO nerd glasses).",
  "Flanked by two cute small floating glossy magnetic mini-orb ear pods on the left and right sides.",
  "Topped with an oversized, ultra-tactile stitched quilted puffer streetwear cap/beanie with plush matte-nylon volume and crisp seams.",
  "Bold, charming, expressive 2D/3D vinyl-toy cartoon eyes and mouth cleanly printed/inlaid onto the glossy curved orb face.",
  "Sharp glowing electric lightning energy veins branching gracefully across the glossy orb surface around the cheeks, brow, and chin.",
  "Centered front-facing 3/4 dynamic slight head tilt with soft global illumination, crisp clearcoat reflections, zero background clutter, isolated cleanly on a completely transparent background (alpha channel PNG, no drop shadow box, no text labels, no watermarks)."
].join(" ");

const MASCOTS = [
  {
    id: "aapl",
    file: "mascot-aapl.png",
    prompt: `${SHARED_STYLE} Character variant (AAPL): Glossy deep obsidian-black vinyl orb head with luminous ice-platinum and glowing silver-white electric lightning veins (#E2E8F0) cracking across the black surface. Wearing an oversized crisp cloud-white quilted puffer streetwear beanie cap with a chunky 3D brushed-chrome metallic Apple logo emblem pin mounted right on the front center of the puffer cap. Cheeky confident half-lid smirk cartoon expression with crisp white-and-black glossy eyes and a tiny subtle Base Blue (#0052FF) stitched accent tag on the cap side.`,
  },
  {
    id: "nvda",
    file: "mascot-nvda.png",
    prompt: `${SHARED_STYLE} Character variant (NVDA): Glossy deep obsidian-black vinyl orb head with vibrant glowing neon emerald-green electric lightning veins (#76B900) crackling brightly across the dark glossy orb surface. Wearing an oversized matte charcoal-and-white quilted puffer streetwear beanie cap with a chunky 3D beveled metallic neon-green NVIDIA eye logo emblem pin mounted right on the front center of the puffer cap. Playful hype wide-eyed excited cartoon grin expression with glowing green-tinted highlights in the glossy clearcoat.`,
  },
  {
    id: "msft",
    file: "mascot-msft.png",
    prompt: `${SHARED_STYLE} Character variant (MSFT): Glossy satin porcelain-white vinyl orb head with luminous glowing Base Blue and electric sky-cyan lightning veins (#0052FF / #00A4EF) branching cleanly across the porcelain-white orb face. Wearing an oversized vivid Base Royal-Blue (#0052FF) quilted puffer streetwear beanie cap with a chunky 3D beveled glossy four-square Microsoft window logo enamel pin (red, green, blue, yellow) mounted right on the front center of the puffer cap. Cheeky playful winking cartoon face sticking its little pink tongue out with joyful energy.`,
  },
  {
    id: "amzn",
    file: "mascot-amzn.png",
    prompt: `${SHARED_STYLE} Character variant (AMZN): Glossy deep obsidian-black vinyl orb head with luminous glowing solar amber-gold and warm orange electric lightning veins (#FF9900) branching brightly across the black glossy orb surface. Wearing an oversized vibrant Base Royal-Blue (#0052FF) quilted puffer streetwear beanie cap with a chunky 3D glossy golden-orange Amazon 'a' with curved smile arrow emblem pin mounted right on the front center of the puffer cap. Warm charismatic one-eye wink and happy smile cartoon expression.`,
  },
  {
    id: "tsla",
    file: "mascot-tsla.png",
    prompt: `${SHARED_STYLE} Character variant (TSLA): Glossy satin porcelain-white vinyl orb head with luminous glowing kinetic crimson-red electric lightning veins (#E82127) crackling brightly across the white glossy orb surface. Wearing an oversized sleek matte obsidian-black quilted puffer streetwear beanie cap with subtle Base Blue (#0052FF) trim and a chunky 3D metallic crimson-red and chrome Tesla 'T' shield logo emblem pin mounted right on the front center of the puffer cap. Bold cool confident smirk cartoon expression with a sleek miniature translucent chrome-blue visor tucked up on the brim.`,
  },
];

async function generateWithOpenAI(mascot, apiKey) {
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-image-1",
      prompt: mascot.prompt,
      size: "1024x1024",
      quality: "high",
      background: "transparent",
      output_format: "png",
    }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${txt}`);
  }
  const data = await res.json();
  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) throw new Error("No b64_json returned by OpenAI");
  return Buffer.from(b64, "base64");
}

async function generateWithGemini(mascot, apiKey) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `${mascot.prompt} Render on a clean pure solid flat white (#FFFFFF) background with zero cast shadows so background removal produces crisp edges.`,
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ["IMAGE"],
      },
    }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${txt}`);
  }
  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const imgPart = parts.find((p) => p.inlineData?.data);
  if (!imgPart) throw new Error("No inlineData image returned by Gemini");
  return Buffer.from(imgPart.inlineData.data, "base64");
}

async function main() {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (!openaiKey && !geminiKey) {
    console.error("Missing OPENAI_API_KEY or GEMINI_API_KEY in .env");
    process.exit(1);
  }

  fs.mkdirSync(outDir, { recursive: true });
  const provider = openaiKey ? "openai" : "gemini";
  console.log(`Generating 5 Merged Orb 3D mascots using provider=${provider}...`);

  for (const m of MASCOTS) {
    const dest = path.join(outDir, m.file);
    console.log(`-> Rendering ${m.id.toUpperCase()} (${m.file})...`);
    const buf =
      provider === "openai"
        ? await generateWithOpenAI(m, openaiKey)
        : await generateWithGemini(m, geminiKey);
    fs.writeFileSync(dest, buf);
    console.log(`   Saved ${dest} (${(buf.length / 1024).toFixed(1)} KB)`);
  }
  console.log("All 5 mascots generated successfully.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
