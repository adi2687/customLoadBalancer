import dotenv from "dotenv";
dotenv.config();
const QUEUE_URL = process.env.SQS_URL;
if(!QUEUE_URL){
    throw new Error("SQS_URL not found in environment variables");
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
import { sendWelcomeEmail } from "./sqsfunctions/sendmail.js";

const maxTries = 3;
const jobmap = new Map();
function getFunction(name){
    const functions={
        "tsend":sendWelcomeEmail
    }
    return functions.find(f=>f[name])
}
async function worker() {
  while (true) {
    // RECEIVE MESSAGE
    let msg;
    try {
      const queueRes = await fetch(`${QUEUE_URL}/receive`, { method: "POST" });
      msg = await queueRes.json();
    } catch (error) {
      console.error("❌ Error receiving message", error);
      await sleep(60000);
      continue;
    }
    if (!msg || !msg.id) {
      await sleep(5000);
      continue;
    }

    console.log("🧑‍🏭 Picked job:", msg.body);

    // HEARTBEAT (extend visibility)
    const heartbeat = setInterval(async () => {
      try {
        await fetch(`${QUEUE_URL}/extend`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ receiptHandle: msg.receiptHandle }),
        });
        console.log("💓 Visibility extended");
      } catch (e) {
        console.error("❌ Heartbeat failed", e);
      }
    }, 5000);

    try {
      // DO WORK
      const functionname = getFunction(msg.body)
      console.log(functionname)
      const emailRes = await functionname(
        "adityakurani26@gmail.com",
        "aditya"
      );

      console.log("📧 Email response:", emailRes);

      // DEFENSIVE CHECK
      if (!emailRes || emailRes.success !== true) {
        throw new Error("Email sending failed");
      }

      // DELETE ON SUCCESS
      await fetch(`${QUEUE_URL}/delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiptHandle: msg.receiptHandle }),
      });

      console.log("✅ Job done & deleted");
      jobmap.delete(msg.id);
    } catch (err) {
      console.log("❌ Job failed:", err.message);

      const tries = (jobmap.get(msg.id)?.tries || 0) + 1;
      jobmap.set(msg.id, { tries });

      // RETRY
      if (tries < maxTries) {
        console.log(`🔁 Retrying job (${tries}/${maxTries})`);
        continue;
      }

      // MOVE TO DLQ
      try {
        const dlqRes = await fetch(`${QUEUE_URL}/dlqadd`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body: msg.body }),
        });

        const dlqData = await dlqRes.json();

        if (dlqRes.ok && dlqData.success) {
          console.log("☠️ Job added to DLQ");
        } else {
          console.log("❌ Failed to add job to DLQ", dlqData);
        }

        // DELETE AFTER DLQ
        await fetch(`${QUEUE_URL}/delete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ receiptHandle: msg.receiptHandle }),
        });

        jobmap.delete(msg.id);
      } catch (dlqErr) {
        console.error("❌ DLQ operation failed", dlqErr);
      }
    } finally {
      clearInterval(heartbeat);
    }
  }
}

worker();
