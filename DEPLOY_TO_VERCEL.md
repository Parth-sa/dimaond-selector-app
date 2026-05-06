# Deploying to Vercel (Shopify public app)

Summary
- Remove secrets from git history, rotate any leaked tokens.
- Create a Vercel project linked to this GitHub repo.
- Set environment variables in Vercel (production + preview).
- Configure your Shopify Partner App URLs and redirect URIs.

Quick steps

1) Sanitize repository and rotate secrets

- You must rotate any leaked Shopify token immediately from the Shopify Partner/Admin UI.
- Use `git filter-repo` or the BFG to remove the secret(s) from the repository history.

Example using `git filter-repo` (recommended):

```bash
# create a local mirror
git clone --mirror git@github.com:Parth-sa/dimaond-selector-app.git repo.git
cd repo.git

# create a replacements file (replace the token with REDACTED)
cat > replacements.txt <<'EOF'
# Replace the actual token string below. Format: <old>=><new>
literal:shpat_REPLACE_WITH_YOUR_TOKEN==>REDACTED
EOF

# run filter-repo to replace the token across history
git filter-repo --replace-text replacements.txt

# push cleaned history back (force)
git push --force
```

If you prefer removing the file entirely from history (if it contains many secrets):

```bash
git clone --mirror git@github.com:Parth-sa/dimaond-selector-app.git repo.git
cd repo.git
git filter-repo --path scripts/create-hidden-diamond-product.ps1 --invert-paths
git push --force
```

2) Prepare your local repo (we already sanitized the script to read from env vars)

```bash
# Ensure you have a clean working tree
git fetch origin
git checkout main
git pull

# Make sure .env is in .gitignore (already added)
cp .env.example .env
# Fill .env with values (locally for development)
```

3) Create and configure the Vercel project

- In Vercel dashboard, create a new project and import this GitHub repository.
- Set the root to the repository root; Vercel will detect Next.js automatically.
- Under Settings → Environment Variables, add the production and preview env vars from your `.env`:
  - `SHOPIFY_API_KEY`
  - `SHOPIFY_API_SECRET`
  - `SHOPIFY_APP_URL` (set to your production Vercel URL, e.g. https://my-app.vercel.app)
  - `SHOPIFY_SCOPES`
  - `SHOPIFY_APP_HANDLE`
  - `SHOPIFY_ADMIN_API_VERSION` (optional)
  - `SHOPIFY_ADMIN_ACCESS_TOKEN` (if needed)
  - `SHOPIFY_USE_EXPIRING_OFFLINE_TOKENS`
  - `SHOPIFY_ACCESS_TOKEN` (for admin scripts, keep secret)

4) Shopify Partner App configuration

- In partners.shopify.com → Apps → your app, set:
  - App URL: `https://<your-vercel-domain>`
  - Allowed redirection URLs: `https://<your-vercel-domain>/api/auth/callback`
  - Whitelisted redirection URL(s) for OAuth must include `https://<your-vercel-domain>/api/auth/callback`

5) Finalize and deploy

- Trigger a deployment from Vercel (push to `main` or use the Vercel UI).
- If GitHub push is blocked by GitHub push protection (secret scanning), follow the unblock link in your repo security page after rotating the secret.

Notes & troubleshooting
- If GitHub blocks pushes due to detected secrets, rotate the secret and use the GitHub Security → Secret scanning → Unblock UI to allow the cleaned push.
- This repository contains scripts that call the Admin API; ensure tokens used there are short-lived or rotated regularly.
- After deployment, register an example merchant and test the OAuth flow to confirm redirect URLs and env variables are correct.
