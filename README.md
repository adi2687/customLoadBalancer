# Load Balancer (Node.js)

A simple Express-based load balancer that routes requests to multiple backend servers using a **least-connections** strategy and a basic **health check**.


## Project Structure

- `load.js` - Load balancer (reverse proxy) running on `:3000`
- `server1.js` - Backend instance 1 (listens on `PORT1` from `.env`)
- `server2.js` - Backend instance 2 (listens on `PORT2` from `.env`)
- `.env` - Port configuration for `server1.js` and `server2.js`
- `package.json` - Node dependencies and npm scripts

## Prerequisites

- Node.js (recommended: Node 18+ so `fetch` is available)
- npm

## Setup

```bash
npm install
```

Create/verify `.env`:

```env
PORT1=3001
PORT2=3002
MONGOURL=mongodb://localhost:27017/loadbalancer
```

Notes:

- The load balancer targets backends at `http://localhost:3001` and `http://localhost:3002` (currently hardcoded in `load.js`).
- `MONGOURL` is currently not used by the servers unless you wire it in.

## Run

Open **3 terminals** in `loadbalancer/` and run:

### 1) Start server 1

```bash
npm run server1
```

### 2) Start server 2

```bash
npm run server2
```

### 3) Start the load balancer

```bash
npm run lb
```

The load balancer listens on:

- `http://localhost:3000`


## Endpoints

### Load Balancer

- `GET /` (and any path) is proxied to one of the backend servers.

### Backend Servers

- `GET /` - sample route
- `GET /health` - health check route used by the load balancer

## How routing works

- The load balancer maintains an in-memory list of servers:
  - `url`
  - `connections` (active in-flight requests)
  - `healthy` (updated by periodic health checks)
- For each incoming request, it selects the **healthy** server with the **lowest** `connections` count.
- When the proxied response finishes, it decrements the `connections` counter.
## Testing  
- autocannon -c 20 -d 10 http://localhost:3000
## Notes / Troubleshooting

- If a backend does not respond quickly to `/health`, the load balancer may mark it as down depending on your health-check implementation.
- If you simulate slow routes, prefer slowing `GET /` or `GET /test`, but keep `GET /health` fast so health checks remain reliable.
  