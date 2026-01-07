import express from "express";
import dotenv from "dotenv";
import crypto from "crypto";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.SQS_PORT || 4000;
const TIMEOUT = 10_000;

const queue = [];
const dlq=[]
// PUSH
app.post("/push", (req, res) => {
  queue.push({
    id: crypto.randomUUID(),
    body: req.body.body,
    visibleAt: Date.now(),
    receiptHandle: null,
  });
  console.log("Pushed job:", req.body.body);
  res.json({ success: true });
});

// RECEIVE
app.post("/receive", (req, res) => {
  const now = Date.now();
  const msg = queue.find(m => m.visibleAt <= now);

  if (!msg) {
    return res.json({ message: null });
  }

  msg.receiptHandle = crypto.randomUUID();
  msg.visibleAt = now + TIMEOUT;

  res.json({
    id: msg.id,
    body: msg.body,
    receiptHandle: msg.receiptHandle,
  });
});

// EXTEND VISIBILITY
app.post("/extend", (req, res) => {
  const { receiptHandle } = req.body;

  const msg = queue.find(m => m.receiptHandle === receiptHandle);
  if (!msg) {
    return res.status(400).json({ success: false, msg: "invalid handle" });
  }

  msg.visibleAt = Date.now() + TIMEOUT;
  res.json({ success: true });
});

// DELETE
app.post("/delete", (req, res) => {
  const { receiptHandle } = req.body;

  const index = queue.findIndex(m => m.receiptHandle === receiptHandle);
  if (index === -1) {
    return res.status(400).json({ success: false, msg: "not found" });
  }

  queue.splice(index, 1);
  res.json({ success: true });
});
app.post("/dlqadd",(req,res)=>{
    const {body}=req.body 
    console.log("adding to dlq nody us ",body)
    dlq.push(body)
    res.json({success:true,msg:"added in dlq"})
})
app.listen(PORT, () => {
  console.log(`✅ Mini SQS running on port ${PORT}`);
});
