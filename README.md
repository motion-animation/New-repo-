# 4K Ethical Hacking Documentary — 1-Tap Phone-Only Guide

Everything runs in **one single GitHub Actions run** — 4K rendering, 360p preview generation, AND unlisted/private YouTube upload.

## Step 1 — Add YouTube Secrets in GitHub (One-Time Setup)
1. Open your repository in the **GitHub mobile browser**.
2. Go to **Settings** → **Secrets and variables** → **Actions**.
3. Tap **New repository secret** and add these 3 secrets:
   - `YT_CLIENT_ID`
   - `YT_CLIENT_SECRET`
   - `YT_REFRESH_TOKEN`

## Step 2 — Upload This Project & Voiceover
1. Unzip `video-project.zip` into your repository root (`public/`, `scripts/`, `.github/workflows/`, `package.json`, `metadata.json`).
2. Upload your narration audio to **`public/voiceover.mp3`**.
3. Studio SFX are already in `public/sfx/` and auto-generated in the workflow.

## Step 3 — Run Everything in 1 Tap
1. Tap **Actions** → **Render 4K Video & Auto-Upload (Unlisted/Private)** → **Run workflow**.
2. Choose `unlisted` or `private` (default: `unlisted`), optionally edit Title/Description/Tags (or leave blank to edit later in YouTube Studio), and tap **Run workflow**.
3. Wait for all jobs to turn **green**:
   - **Artifacts:** Download `preview-360p` (`preview_360p.mp4`) to watch and verify on your phone.
   - **YouTube Link:** Open the **Auto-Upload 4K to YouTube** job log to get your `https://youtu.be/<id>` link.
4. Once satisfied, update the title/description/thumbnail and switch it to **Public** in the YouTube Studio app.
