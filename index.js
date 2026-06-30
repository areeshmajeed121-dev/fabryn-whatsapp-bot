// IVAR Clothing - WhatsApp Auto-Reply Bot
// Keyword-based replies using WhatsApp Cloud API (Meta)

const express = require("express");
const axios = require("axios");
const app = express();
app.use(express.json());

// ===== CONFIG (ye values Meta dashboard aur Render se milengi) =====
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || "ivar_clothing_verify_123";
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN; // Meta access token
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID; // Meta phone number ID

// ===== KEYWORD -> REPLY MAPPING =====
// Yahan apni marzi se keywords aur replies edit/add kar saktay hain
const keywordReplies = [
  {
    keywords: ["price", "qeemat", "rate", "kitnay", "kitne ka"],
    reply: "Hamari pricing product ke hisab se vary karti hai. Aap ivarclothing.com par visit kar ke poori range dekh saktay hain. Kisi specific item ka naam batayein, hum aapko exact price bata dengay."
  },
  {
    keywords: ["delivery", "shipping", "kab milay ga", "kitnay din"],
    reply: "Delivery usually 3-5 working days mein ho jati hai Pakistan ke andar. Order place karne ke baad aapko tracking detail mil jati hai."
  },
  {
    keywords: ["size", "saiz", "size chart", "fit"],
    reply: "Hamara size chart har product page par diya hua hai. Agar confusion ho to apni height aur weight bata dein, hum sahi size suggest kar dengay."
  },
  {
    keywords: ["return", "exchange", "wapsi", "replace"],
    reply: "Hum 7 din ka easy return/exchange policy offer karte hain, bashart product unused ho aur original packaging mein ho. Poori detail website ki Returns page par hai."
  },
  {
    keywords: ["order", "track", "tracking"],
    reply: "Order tracking ke liye apna Order ID share karein, hum aapko update day dengay."
  }
];

const defaultReply =
  "Assalam o Alaikum! IVAR Clothing mein khush amdeed 👔\n\nHum jald hi aapko reply karenge. Tab tak aap hamari website dekh saktay hain: https://ivarclothing.com\n\nAap 'price', 'delivery', 'size', ya 'return' likh kar foran info bhi le saktay hain.";

// Function: incoming message text se reply choose karna
function getReply(messageText) {
  const text = messageText.toLowerCase();
  for (const item of keywordReplies) {
    if (item.keywords.some((kw) => text.includes(kw))) {
      return item.reply;
    }
  }
  return defaultReply;
}

// ===== WEBHOOK VERIFICATION (Meta setup ke waqt ek baar chalta hai) =====
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("Webhook verified successfully");
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// ===== INCOMING MESSAGE HANDLER =====
app.post("/webhook", async (req, res) => {
  try {
    const entry = req.body.entry?.[0];
    const changes = entry?.changes?.[0];
    const message = changes?.value?.messages?.[0];

    if (message && message.type === "text") {
      const from = message.from; // customer ka number
      const msgText = message.text.body;

      console.log(`Message from ${from}: ${msgText}`);

      const replyText = getReply(msgText);

      await axios.post(
        `https://graph.facebook.com/v20.0/${PHONE_NUMBER_ID}/messages`,
        {
          messaging_product: "whatsapp",
          to: from,
          text: { body: replyText }
        },
        {
          headers: {
            Authorization: `Bearer ${WHATSAPP_TOKEN}`,
            "Content-Type": "application/json"
          }
        }
      );

      console.log(`Reply sent to ${from}`);
    }

    res.sendStatus(200);
  } catch (error) {
    console.error("Error handling message:", error.response?.data || error.message);
    res.sendStatus(200); // Meta ko hamesha 200 bhejna chahiye, warna retry karta rahega
  }
});

// Health check route (Render ke liye)
app.get("/", (req, res) => {
  res.send("IVAR Clothing WhatsApp Bot is running ✅");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
