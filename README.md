# SafeSplit Backend

Backend API for the SafeSplit project. This server supports:

- AES-256-GCM encryption for asset contents
- Threshold-based secret sharing for reconstruction
- Context-aware access verification
- Nominee management for digital inheritance
- Dead Man Switch configuration and triggering
- Audit log tracking

## Run locally

```bash
npm install
npm start
```

## Frontend base URL

Use:

```bash
http://localhost:4000
```

## Main API routes

- `POST /api/assets/split`
- `GET /api/assets`
- `POST /api/assets/:id/reconstruct`
- `GET /api/context-rules`
- `PUT /api/context-rules`
- `POST /api/context-rules/verify`
- `GET /api/nominees`
- `POST /api/nominees`
- `DELETE /api/nominees/:id`
- `POST /api/nominees/:id/invite`
- `GET /api/dead-man-switch`
- `PUT /api/dead-man-switch`
- `POST /api/dead-man-switch/check-in`
- `POST /api/dead-man-switch/run`
- `GET /api/audit-logs`
