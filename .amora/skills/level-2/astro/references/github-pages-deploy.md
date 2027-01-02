# Astro GitHub Pages Deployment

Deploy static Astro sites to GitHub Pages using `output: 'static'` and the official `withastro/action` + `actions/deploy-pages` workflow.

## Astro Config (`astro.config.mjs`)

- Set `site` to the published origin (for example `https://<owner>.github.io` or a custom domain `https://example.com`).
- Set `base` to `/<repo-name>` when publishing under a repository subpath, or omit/`/` when publishing on a custom domain or user root site.
- Ensure all internal links and `public/` asset URLs account for `import.meta.env.BASE_URL`; import local fonts and stylesheets through Vite (`src/assets/`) so Vite resolves `base` automatically with zero build warnings.

## GitHub Actions Workflow

- Trigger deployment on pushes to the site's publishing branch (`gh-pages` in this repository) and `workflow_dispatch`.
- Grant minimal permissions: `contents: read`, `pages: write`, `id-token: write`.
- Use `actions/checkout@v7` with `persist-credentials: false`, `withastro/action@v6` for build + artifact upload, and `actions/deploy-pages@v4` in a separate `deploy` job referencing the `github-pages` environment.
- In GitHub repository settings under **Pages -> Build and deployment**, select **GitHub Actions** as the source.
