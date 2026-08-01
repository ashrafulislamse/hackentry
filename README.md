<p align="center">
  <img src="public/relayo-logo.svg" alt="Relayo logo" width="100" />
</p>

<h1 align="center">Relayo — Hackathon Hunter</h1>

<p align="center">
  <strong>An AI employee that discovers and applies to hackathons for you.</strong><br>
  Built for the <a href="https://coasty.ai">Coasty Computer-Use Workflow Challenge</a>.
</p>

<p align="center">
  <a href="https://relayo-d7r.pages.dev">
    <img src="https://img.shields.io/badge/🔗_Live_Demo-View%20Site-C9A961?style=for-the-badge&logo=vercel" alt="Live Demo" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-C9A961?style=for-the-badge" alt="License" />
  </a>
  <a href="https://nextjs.org">
    <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js" alt="Next.js" />
  </a>
  <a href="https://coasty.ai">
    <img src="https://img.shields.io/badge/Coasty-Challenge-C9A961?style=for-the-badge" alt="Coasty Challenge" />
  </a>
  <a href="https://coasty.ai/docs">
    <img src="https://img.shields.io/badge/Coasty-Docs-C9A961?style=for-the-badge" alt="Coasty Docs" />
  </a>
</p>

---

## Table of Contents

- [What is Relayo?](#what-is-relayo)
- [Live Demo](#live-demo)
- [Features](#features)
- [How it works](#how-it-works)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Run locally](#run-locally)
- [Deploy](#deploy)
- [Contributing](#contributing)
- [Environment Variables](#environment-variables)
- [Safety & Privacy](#safety--privacy)
- [Coasty Challenge](#coasty-challenge)
- [Resources](#resources)
- [License](#license)

---

## What is Relayo?

Relayo is an **AI employee** that operates a real Linux desktop in the cloud, opens a browser, and hunts hackathons on Devpost end-to-end.

It can run in two modes:

- **🔍 Discover** — Browse Devpost, read eligibility, prize, and deadline info, and report the best AI hackathons for you.
- **✅ Apply** — Log in, fill registration forms, upload your resume, and pause for human approval before every CAPTCHA or final submit.

You get a live mission-control view: the real VM screenshot and the agent's reasoning stream in real time.

---

## Live Demo

**[https://relayo-d7r.pages.dev](https://relayo-d7r.pages.dev)**

Open the demo, click **Deploy Hackathon Hunter**, and watch the agent navigate Devpost inside a real Coasty VM.

---

## Features

| Feature | Description |
|---------|-------------|
| 🖥️ **Real Browser VM** | Provisions a Coasty Linux desktop and controls a real Firefox browser. |
| 🔍 **Smart Discovery** | Reads hackathon listings, eligibility, prizes, and deadlines. |
| 🤖 **Autonomous Apply** | Logs in, fills forms, uploads resumes, and stops only for human approval. |
| ⚡ **Live Stream** | Real-time screenshot + reasoning timeline while the agent works. |
| 🛡️ **Human-in-the-Loop** | Pauses before CAPTCHAs, payments, and final submissions. |
| 🔒 **Privacy First** | Credentials are never stored or shown in the live stream. |

---

## How it works

```mermaid
graph LR
  UI[Next.js UI] -->|POST /api/coasty/start| API[Cloudflare Pages Function]
  API -->|provision + create run| VM[Coasty Linux VM]
  VM -->|logs + screenshots| API
  API -->|status + screenshot| UI
  UI -->|resume| Human[Human approval overlay]
```

1. The user picks a mode and clicks **Deploy**.
2. A Cloudflare Pages Function provisions a Coasty Linux desktop VM.
3. The agent receives a task prompt and starts controlling the browser.
4. The UI polls the status endpoint every few seconds for the latest screenshot and reasoning.
5. In **Apply** mode, the agent pauses when it needs human approval.

---

## Tech Stack

- **Frontend:** [Next.js 16](https://nextjs.org) + [Tailwind CSS 4](https://tailwindcss.com) + [Framer Motion](https://www.framer.com/motion/)
- **Backend:** [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/)
- **Database:** [Cloudflare D1](https://developers.cloudflare.com/d1/)
- **Storage:** [Cloudflare R2](https://developers.cloudflare.com/r2/) (resume uploads in Apply mode)
- **Agent Runtime:** [Coasty Computer-Use API](https://coasty.ai/docs)

---

## Project Structure

```text
relayo/
├── functions/          # Cloudflare Pages Functions API
├── public/             # Static assets (logo, favicon)
├── src/
│   ├── app/            # Next.js pages
│   ├── components/     # UI components
│   └── lib/            # API clients, stores, utilities
├── .env.example        # Example environment variables
├── LICENSE             # MIT License
└── README.md           # This file
```

---

## Run locally

```bash
# Clone the repo
git clone https://github.com/ashrafulislamse/relayo.git
cd relayo

# Install dependencies
npm install

# Add your Coasty API key
cp .env.example .env.local
# Edit .env.local and set COASTY_API_KEY

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Deploy

```bash
npm run deploy
```

This builds a static export and deploys it to Cloudflare Pages. The first deploy will ask you to create the Pages project.

Required Cloudflare resources:
- Pages project named `relayo`
- D1 database bound as `DB`
- R2 bucket bound as `RESUMES` (only needed for resume uploads in Apply mode)

Set your Coasty API key as a Pages secret:

```bash
npx wrangler pages secret put COASTY_API_KEY
```

---

## Environment Variables

| Variable | Required | Purpose |
|----------|----------|---------|
| `COASTY_API_KEY` | Yes | Your Coasty API key (server-side only) |

Use `npx wrangler pages secret put COASTY_API_KEY` in production.

---

## Safety & Privacy

- **Credentials are never stored.** Devpost email and password are sent only to the Coasty VM task prompt.
- **Live stream is redacted.** Passwords and emails are stripped from the reasoning timeline before it reaches the browser.
- **Human approval required.** Apply mode pauses before every CAPTCHA and final submission.

---

## Coasty Challenge

Submitted for the **Coasty Computer-Use Workflow Challenge**.

Post your project and tag **[@coastyai](https://x.com/coastyai)**.

---

## Contributing

Contributions are welcome! Please:

1. Fork the repo and create a branch.
2. Run `npm run lint` and `npm run build` before opening a PR.
3. Keep changes focused on one thing at a time.

---

## Resources

- [Coasty Documentation](https://coasty.ai/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/)
- [Coasty Challenge](https://coasty.ai)

---

## License

[MIT](LICENSE) © Asharful
