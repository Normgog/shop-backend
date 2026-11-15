import { Socket } from 'node:net';

// A high-latency route (for example through a VPN) can take longer than
// Node's 500 ms address-attempt budget. With IPv6 unavailable, all viable
// IPv4 attempts can be abandoned before their TCP handshake completes.
const ADDRESS_ATTEMPT_TIMEOUT_MS = 1500;

class PostgresSocket extends Socket {
  // node-postgres calls its stream factory's socket.connect(port, host).
  connect(port, host) {
    return super.connect({
      port,
      host,
      autoSelectFamily: true,
      autoSelectFamilyAttemptTimeout: ADDRESS_ATTEMPT_TIMEOUT_MS,
    });
  }
}

export function createPostgresSocket() {
  return new PostgresSocket();
}
