export function createClientRedirectResponse(targetPath: string, message = "Redirecting...") {
  const targetJson = JSON.stringify(targetPath);
  const messageJson = JSON.stringify(message);

  return new Response(
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="refresh" content="0;url=${targetPath}" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(message)}</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        background: #fff;
        color: #111;
        font-family: Arial, sans-serif;
      }
    </style>
  </head>
  <body>
    <script>
      window.location.replace(${targetJson});
    </script>
    <noscript>${escapeHtml(message)}</noscript>
  </body>
</html>`,
    {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store"
      }
    }
  );
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
