const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/hello', (req, res) => {
  const name = req.query.name || 'Mundo';
  res.json({ message: `Hola ${name} desde Docker` });
});

// Endpoint de salud, útil para verificar que el contenedor está vivo
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});
