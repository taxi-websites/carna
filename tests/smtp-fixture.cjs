/* eslint-disable @typescript-eslint/no-require-imports */
// Local-only SMTP fixture. No messages leave this process; no production credentials.
const net = require("node:net");
const tls = require("node:tls");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "carna-test-smtp-"));
const cert = path.join(dir, "cert.pem");
const key = path.join(dir, "key.pem");
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", key, "-out", cert, "-days", "1", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1"], { stdio: "ignore" });
const secureContext = tls.createSecureContext({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) });
const messages = [];
let fail = false;
function attach(socket, secure = false) {
  let buffered = "", inData = false, data = "";
  socket.on("error", () => {});
  const listener = (chunk) => {
    buffered += chunk.toString();
    while (buffered.includes("\r\n")) {
      const at = buffered.indexOf("\r\n");
      const line = buffered.slice(0, at); buffered = buffered.slice(at + 2);
      if (inData) {
        if (line === ".") { messages.push(data); inData = false; data = ""; socket.write("250 2.0.0 Stored in local test fixture\r\n"); }
        else data += line + "\r\n";
      } else if (/^(EHLO|HELO)/i.test(line)) socket.write(`250-localhost\r\n${secure ? "" : "250-STARTTLS\r\n"}250 AUTH PLAIN\r\n`);
      else if (/^STARTTLS/i.test(line)) {
        socket.write("220 Ready for TLS\r\n"); socket.removeListener("data", listener);
        attach(new tls.TLSSocket(socket, { isServer: true, secureContext }), true); return;
      } else if (/^AUTH /i.test(line)) socket.write("235 Authenticated fixture user\r\n");
      else if (/^MAIL FROM/i.test(line)) socket.write("250 Sender accepted\r\n");
      else if (/^RCPT TO/i.test(line)) socket.write(fail ? "550 Fixture rejects recipient\r\n" : "250 Recipient accepted\r\n");
      else if (/^DATA/i.test(line)) { inData = true; socket.write("354 End with dot\r\n"); }
      else if (/^QUIT/i.test(line)) { socket.end("221 Bye\r\n"); }
      else socket.write("250 OK\r\n");
    }
  };
  socket.on("data", listener);
}
net.createServer((socket) => { attach(socket); socket.write("220 localhost Carna SMTP TEST ONLY\r\n"); }).listen(2465, "127.0.0.1");
http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/fail") fail = true;
  if (req.method === "POST" && req.url === "/accept") fail = false;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ count: messages.length, fail, messages }));
}).listen(2466, "127.0.0.1");
console.log(JSON.stringify({ cert, smtpPort: 2465, controlPort: 2466 }));
