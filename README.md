# HeavenAuth Frontend

## Render deployment

This app uses React Router. It currently uses `HashRouter`, so app routes look like `/#/login` and refresh correctly on static hosting.

If you switch back to `BrowserRouter`, add this Render Static Site rewrite rule:

```text
Source: /*
Destination: /index.html
Action: Rewrite
```

Render documents this as the standard setup for static sites with client-side routing.
