# Stream watch pages

The shared Worker serves public video pages at `stream.n3wth.com/<slug>`. The [video catalog](../../scripts/stream/videos.json) supplies the title, description, Mux playback ID, highest rendition dimensions, and optional original MP4. The [watch page](../../scripts/stream/watch-page.html) supplies the layout and controls for every catalog entry. Edit the template once to change every page.

## Publish a video

1. Import the video into Mux using a public playback ID for a public watch page. Wait for Mux to report it ready and check the HLS manifest. For adaptive 4K, set the 2160p ceiling when creating the asset. Use its delivered aspect ratio in the catalog. If an original download is needed, put the original MP4 in the `videos/` prefix of the `n3wth-personal` R2 bucket.
2. Add a catalog record on a feature branch. The publisher checks that new paths do not shadow existing routes. The catalog can hold a poster time, old path aliases, and an optional original download. The existing walkthrough also has an explicitly selected Basic versus Plus comparison.
3. Run `node --test scripts/stream/watch.test.mjs` and `node scripts/stream/publish.mjs --check`. Open a PR and wait for Site CI. Changes to this catalog do not deploy through the site workflows.
4. Publish the reviewed commit with the Cloudflare Workers credential on Studio. The command checks the Mux manifest, poster, original MP4 and live routes before deployment.

From either Mac, run this from the repository root with the reviewed commit checked out.

```sh
git archive HEAD scripts/stream packages/ui/public/fonts/SuisseIntl-{Book,Medium}.woff2 | ssh studio '
  set -e
  stream_checkout=$(mktemp -d)
  tar -xf - -C "$stream_checkout"
  source ~/.env.keys >/dev/null 2>&1
  export CLOUDFLARE_API_TOKEN
  cd "$stream_checkout"
  fnm exec --using=24 node scripts/stream/publish.mjs --publish
'
```

Use `--dry-run` in the same command to validate the live inputs and build a Worker candidate without publishing. The publisher updates only its marked region in the current `stream-n3wth` Worker module through Cloudflare's content-only API. The first run recognizes the existing watch route by its source digest. It rechecks the live module immediately before upload, leaves the Worker settings in place, and verifies the live watch pages, downloads and `/agents-team-demo`. Coordinate with Agents releases when publishing to the shared Worker.

Before changing the Worker, the publisher prints the path to a private snapshot of the previous module on the machine running it. If live checks fail, inspect the current Worker version first. Use the version history or the snapshot to restore the last good content if no newer release would be displaced. Verify the restored video and Agents routes.
