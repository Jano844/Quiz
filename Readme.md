## Start dev mode

```
./dev.sh
```

Starts the backend (http://localhost:8000, auto-reload) and the frontend (http://localhost:5173, hot reload).
Ctrl+C stops both. Needs `uv` and `npm`.

Manually, in two terminals:

```
cd back && uv run uvicorn main:app --reload
cd front/quiz && npm run dev
```

## Deployment

See [DEPLOY.md](DEPLOY.md).
