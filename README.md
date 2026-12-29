# forgefaith-website
Forge Faith — Daily Devotions for Men of Purpose

## Bible reader

The public Bible pages under `/bible` are generated from `data/bsb.json` and the Firebase audio manifest:

```bash
npm run build
npm test
```

Vercel runs the same build so chapter HTML is created at deploy time. Chapter audio streams from Firebase Storage; the site does not re-host the MP3s.

A verse range is shareable as a query string, for example `/bible/john/3?from=16&to=21`. Clear returns the reader to `/bible`.
