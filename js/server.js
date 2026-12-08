// server.js  v.01
import http from 'http';

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Serveur Node actif');
});

server.listen(5024, () => {
  console.log('Serveur démarré sur http://localhost:5024');
});