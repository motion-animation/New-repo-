'use strict';

const fs = require('fs');
const path = require('path');

async function getAccessToken() {
  const clientId = process.env.YT_CLIENT_ID;
  const clientSecret = process.env.YT_CLIENT_SECRET;
  const refreshToken = process.env.YT_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Missing YT_CLIENT_ID, YT_CLIENT_SECRET, or YT_REFRESH_TOKEN in GitHub Repository Secrets.');
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) {
    throw new Error(`OAuth2 token refresh failed (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token;
}

async function uploadVideoResumable(accessToken, videoPath, snippet, privacyStatus) {
  const fileSize = fs.statSync(videoPath).size;
  const initRes = await fetch(
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(fileSize),
        'X-Upload-Content-Type': 'video/mp4',
      },
      body: JSON.stringify({
        snippet: {
          title: snippet.title,
          description: snippet.description,
          tags: snippet.tags,
          categoryId: '27', // Education
        },
        status: {
          privacyStatus,
          selfDeclaredMadeForKids: false,
        },
      }),
    }
  );

  if (!initRes.ok) {
    throw new Error(`YouTube resumable init failed (${initRes.status}): ${await initRes.text()}`);
  }

  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) {
    throw new Error('Missing resumable upload Location header from YouTube API.');
  }

  console.log(`Uploading ${(fileSize / (1024 * 1024)).toFixed(1)} MB to YouTube (${privacyStatus})...`);
  const stream = fs.createReadStream(videoPath);
  const uploadRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Length': String(fileSize),
      'Content-Type': 'video/mp4',
    },
    body: stream,
    duplex: 'half',
  });

  if (!uploadRes.ok) {
    throw new Error(`YouTube video upload failed (${uploadRes.status}): ${await uploadRes.text()}`);
  }
  return await uploadRes.json();
}

async function setThumbnail(accessToken, videoId, thumbPath) {
  if (!thumbPath || !fs.existsSync(thumbPath)) {
    console.log(`Skipping thumbnail: file not found at ${thumbPath}`);
    return;
  }
  const ext = path.extname(thumbPath).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : 'image/jpeg';
  const bytes = fs.readFileSync(thumbPath);

  const res = await fetch(
    `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': mime,
        'Content-Length': String(bytes.length),
      },
      body: bytes,
    }
  );

  if (!res.ok) {
    console.warn(`Warning: Thumbnail upload failed (${res.status}): ${await res.text()}`);
  } else {
    console.log(`Thumbnail updated for video ${videoId}`);
  }
}

async function main() {
  const meta = JSON.parse(fs.readFileSync('metadata.json', 'utf8'));
  const title = (process.env.INPUT_TITLE || '').trim() || meta.title;
  const description = (process.env.INPUT_DESCRIPTION || '').trim() || meta.description;
  const tagsRaw = (process.env.INPUT_TAGS || '').trim();
  const tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : meta.tags;
  const thumbPath = (process.env.INPUT_THUMBNAIL || '').trim() || meta.thumbnail;
  const privacyStatus = (process.env.INPUT_PRIVACY || 'unlisted').trim();

  const videoPath = path.resolve('output/final_4k.mp4');
  if (!fs.existsSync(videoPath)) {
    throw new Error(`Video file not found: ${videoPath}`);
  }

  const accessToken = await getAccessToken();
  const result = await uploadVideoResumable(accessToken, videoPath, { title, description, tags }, privacyStatus);
  const videoId = result.id;

  await setThumbnail(accessToken, videoId, thumbPath);

  console.log('========================================');
  console.log(`YouTube Video ID : ${videoId}`);
  console.log(`Watch Link       : https://youtu.be/${videoId}`);
  console.log(`Privacy Status   : ${privacyStatus}`);
  console.log('========================================');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
