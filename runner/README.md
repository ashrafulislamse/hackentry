# HackEntry Agent Runner (browser-use, self-hosted)

Runs the Hackathon Hunter agent on a headful Chromium inside this container and
exposes the same JSON API shape the HackEntry UI already polls from Coasty.

## Endpoints (all require `X-Runner-Key` header except /health)

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness + config check (`llmSet`, etc.) |
| POST | `/runs` | Start a mission. Body: `{mode, preferences, maxHackathons, devpostEmail?, devpostPassword?, name?, github?, portfolio?, resumeUrl?}` → `{runId}` |
| GET | `/runs/{id}` | Status: `{status, stepsCompleted, timeline, result, error, awaitingHuman, awaitingHumanReason, mode}` |
| GET | `/runs/{id}/screenshot` | `{screenshot: {src: "data:image/jpeg;base64,..."}}` or `null` |
| POST | `/runs/{id}/resume` | Approve and continue past the pause gate |
| DELETE | `/runs/{id}` | Stop + kill the agent |

## Run states (same names the UI already knows)

`queued → running → (awaiting_human) → succeeded | failed | stopped`

## The pause gate

The agent pauses (status `awaiting_human`) when a step looks like a CAPTCHA or
a final submit, or when `await human approval` appears in the agent's plan.
The UI's existing "Approve & Resume" button calls `POST /runs/{id}/resume`.

## Files

- `app.py` — FastAPI service + agent orchestration
- `agent_prompt.py` — mission prompt (mirrors `functions/api/coasty/start.ts`)
- `requirements.txt`
- `Dockerfile` — Chromium + Xvfb + the runner; memory-capped at runtime

## Deploy (on the VPS)

```bash
docker build -t hackentry-runner .
docker run -d --name hackentry-runner \
  -p 127.0.0.1:8787:8787 \
  --memory=2g --shm-size=1g \
  --restart unless-stopped \
  -e RUNNER_KEY=change-me \
  -e GEMINI_API_KEY=your-key \
  hackentry-runner
```

The container binds to `127.0.0.1` only — put Caddy/nginx in front for TLS.
