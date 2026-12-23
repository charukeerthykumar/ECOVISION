# EcoVision Frontend

## Development

```bash
npm install
npm run dev
```

The Vite development server proxies `/api` requests to `http://127.0.0.1:8000`.

## API configuration

The frontend uses `/api` by default. For a separately hosted backend, create a
`.env` file in this directory and set `VITE_API_BASE_URL` to the backend API
base URL, including the `/api` path, for example:

```env
VITE_API_BASE_URL=https://your-backend.example.com/api
```

Restart the Vite server after changing environment variables. Vite exposes
`VITE_` variables to the browser, so never put secrets in them. Configure the
backend CORS allow-list to include the deployed frontend origin.

## Production build

```bash
npm run build
```

The generated static site is written to `dist/`.
