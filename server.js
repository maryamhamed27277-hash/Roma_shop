const express = require('express');
const multer = require('multer');
const { Low } = require('lowdb');
const { JSONFile } = require('lowdb/node');
const { nanoid } = require('nanoid');
const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

dotenv.config();
const app = express();
const upload = multer({ dest: 'uploads/' });

// إعداد قاعدة البيانات
const db = new Low(new JSONFile('db.json'));
await db.read();
db.data ||= { orders: [] };

app.use(express.json());
app.use(express.static('public'));

// إرسال إيميل
async function sendMail(to, subject, text) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  await transporter.sendMail({
    from: `"Roma Shop" <${process.env.SMTP_USER}>`,
    to,
    subject,
    text
  });
}

// إنشاء طلب
app.post('/api/orders', upload.single('screenshot'), async (req, res) => {
  const { buyerEmail, buyerPhone, buyerUsername, buyerPost } = req.body;
  const id = nanoid();
  const order = {
    id,
    buyerEmail,
    buyerPhone,
    buyerUsername,
    buyerPost,
    screenshot: req.file ? req.file.filename : null,
    status: 'pending',
    createdAt: new Date().toISOString()
  };
  db.data.orders.push(order);
  await db.write();

  // إيميل للبائع
  await sendMail(process.env.SELLER_EMAIL, 'طلب جديد', 
    `طلب جديد رقم ${id}
    من: ${buyerEmail}
    يوزر: ${buyerUsername}
    رابط: ${buyerPost}
    موبايل: ${buyerPhone}`);

  res.json({ success: true, orderId: id });
});

// تأكيد الطلب
app.post('/api/orders/:id/complete', async (req, res) => {
  const order = db.data.orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'الطلب غير موجود' });

  order.status = 'completed';
  await db.write();

  if (order.buyerEmail) {
    await sendMail(order.buyerEmail, 'تمت المعاملة بنجاح', 
      `طلبك رقم ${order.id} تم تنفيذه بنجاح.`);
  }

  res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Roma Shop شغال على http://localhost:${PORT}`));