import express from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import serverconfig from "./instances/server.config.js";
import cors from "cors"; 
import allowedOrigins from "./instances/allowedOrigins.js";
const app = express();
app.use(cors({
  origin:allowedOrigins,
  credentials:true
}))
let rrindex=0
const servers = serverconfig;

const proxies = Object.fromEntries(
  servers.map((server) => [
    server.url,
    createProxyMiddleware({
      target: server.url,
      changeOrigin: true,
    }),
  ])
);

setInterval(async () => {
  for (const server of servers) {
    try {
      const res = await fetch(server.url + "/health");
      server.healthy = res.ok;
    } catch (err) {
      server.healthy = false;
      console.error(`❌ Server down: ${server.url}`);
    }
  }
}, 5000);

function getLeast() {
  const healthyServers = servers.filter((s) => s.healthy);
  if (healthyServers.length === 0) return null;
  const minconnections=Math.min(...healthyServers.map(s=>s.connections)) 
  const eligiblecandidates= healthyServers.filter(s=>s.connections===minconnections)
  const server= eligiblecandidates[rrindex%eligiblecandidates.length]
  rrindex+=1
  return server
}

app.use((req, res) => {
  const server = getLeast();

  if (!server) {
    return res
      .status(503)
      .json({ success: false, msg: "No servers available" });
  }

  server.connections++;
  console.log(
    `➡️ Routing to ${server.url} | connections: ${server.connections}`
  );

  const decrement = () => {
    server.connections = Math.max(0, server.connections - 1);
    console.log(
      `✅ Finished ${server.url} | connections: ${server.connections}`
    );
  };

  res.on("finish", decrement);
  res.on("close", decrement);

  proxies[server.url](req, res);
});

app.listen(3000, () => {
  console.log("🚀 Load balancer running on port 3000");
});
