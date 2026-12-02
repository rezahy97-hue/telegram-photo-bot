const express = require("express");
const TelegramBot = require("node-telegram-bot-api");

const app = express();
app.use(express.json({ limit: "10mb" }));

const TOKEN = process.env.BOT_TOKEN;
const CHAT_ID = process.env.CHAT_ID;

if (!TOKEN || !CHAT_ID) {
  throw new Error("BOT_TOKEN و CHAT_ID تنظیم نشده‌اند");
}

const bot = new TelegramBot(TOKEN);

app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="fa" dir="rtl">
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <h2>ارسال عکس با اجازه شما</h2>
    <p>با اجازه دوربین، خودتان عکس می‌گیرید و قبل از ارسال آن را تأیید می‌کنید.</p>
    <button id="start">اجازه دوربین</button>
    <br><br>
    <video id="video" autoplay playsinline width="280"></video>
    <br>
    <button id="capture" disabled>گرفتن عکس</button>
    <canvas id="canvas" hidden></canvas>
    <br>
    <img id="preview" width="280">
    <br>
    <button id="send" disabled>تأیید و ارسال عکس</button>
    <script>
      const video = document.getElementById("video");
      const canvas = document.getElementById("canvas");
      const preview = document.getElementById("preview");
      const capture = document.getElementById("capture");
      const send = document.getElementById("send");
      let photo = null;

      document.getElementById("start").onclick = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user" }
          });
          video.srcObject = stream;
          capture.disabled = false;
        } catch {
          alert("اجازه دوربین داده نشد.");
        }
      };

      capture.onclick = () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext("2d").drawImage(video, 0, 0);
        photo = canvas.toDataURL("image/jpeg");
        preview.src = photo;
        send.disabled = false;
      };

      send.onclick = async () => {
        if (!photo || !confirm("عکس برای ربات تلگرام ارسال شود؟")) return;
        const response = await fetch("/send-photo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photo })
        });
        alert(response.ok ? "عکس ارسال شد." : "ارسال ناموفق بود.");
      };
    </script>
    </html>
  `);
});

app.post("/send-photo", async (req, res) => {
  try {
    const photo = req.body.photo;
    if (typeof photo !== "string" ||
        !photo.startsWith("data:image/jpeg;base64,")) {
      return res.sendStatus(400);
    }

    const buffer = Buffer.from(photo.split(",")[1], "base64");
    await bot.sendPhoto(CHAT_ID, buffer, {
      caption: "عکس با تأیید صاحب دوربین ارسال شد."
    });
    res.sendStatus(200);
  } catch {
    res.sendStatus(500);
  }
});

app.listen(process.env.PORT || 3000);
