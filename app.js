const form = document.getElementById('orderForm');
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const formData = new FormData(form);
  const res = await fetch('/api/orders', {
    method: 'POST',
    body: formData
  });
  const data = await res.json();
  if (data.success) {
    alert('تم إرسال طلبك بنجاح. رقم الطلب: ' + data.orderId);
  } else {
    alert('حصل خطأ');
  }
});