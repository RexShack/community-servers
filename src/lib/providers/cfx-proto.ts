// Minimal protobuf reader for the Cfx.re server list stream.
// Schema (from the Cfx.re master list):
//   Server     { string EndPoint = 1; ServerData Data = 2; }
//   ServerData { int32 svMaxclients = 1; int32 clients = 2; int32 protocol = 3;
//                string hostname = 4; string gametype = 5; string mapname = 6;
//                repeated string resources = 8; string server = 9;
//                repeated Player players = 10; uint32 iconVersion = 11;
//                map<string,string> vars = 12; bool enhancedHostSupport = 16;
//                int32 upvotePower = 17; repeated string connectEndPoints = 18;
//                int32 burstPower = 19; }

export type RawServer = {
  id: string;
  maxClients: number;
  clients: number;
  hostname: string;
  gametype: string;
  mapname: string;
  iconVersion: number;
  vars: Record<string, string>;
  upvotePower: number;
  burstPower: number;
};

const decoder = new TextDecoder();

class Reader {
  pos: number;
  constructor(public buf: Uint8Array, start = 0, public end = buf.length) {
    this.pos = start;
  }
  eof() {
    return this.pos >= this.end;
  }
  varint(): number {
    let result = 0;
    let shift = 0;
    while (true) {
      const b = this.buf[this.pos++];
      if (shift < 28) result |= (b & 0x7f) << shift;
      else result += (b & 0x7f) * 2 ** shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
      if (shift > 63) throw new Error("bad varint");
    }
    return result;
  }
  bytes(): [number, number] {
    const len = this.varint();
    const start = this.pos;
    this.pos += len;
    return [start, this.pos];
  }
  string(): string {
    const [s, e] = this.bytes();
    return decoder.decode(this.buf.subarray(s, e));
  }
  skip(wireType: number) {
    switch (wireType) {
      case 0:
        this.varint();
        break;
      case 1:
        this.pos += 8;
        break;
      case 2:
        this.bytes();
        break;
      case 5:
        this.pos += 4;
        break;
      default:
        throw new Error(`unsupported wire type ${wireType}`);
    }
  }
}

function toInt32(n: number) {
  return n | 0;
}

function readMapEntry(r: Reader, end: number): [string, string] {
  let k = "";
  let v = "";
  const sub = new Reader(r.buf, r.pos, end);
  while (!sub.eof()) {
    const tag = sub.varint();
    const field = tag >>> 3;
    if (field === 1) k = sub.string();
    else if (field === 2) v = sub.string();
    else sub.skip(tag & 7);
  }
  return [k, v];
}

function readServerData(buf: Uint8Array, start: number, end: number, out: RawServer) {
  const r = new Reader(buf, start, end);
  while (!r.eof()) {
    const tag = r.varint();
    const field = tag >>> 3;
    const wt = tag & 7;
    switch (field) {
      case 1:
        out.maxClients = toInt32(r.varint());
        break;
      case 2:
        out.clients = toInt32(r.varint());
        break;
      case 4:
        out.hostname = r.string();
        break;
      case 5:
        out.gametype = r.string();
        break;
      case 6:
        out.mapname = r.string();
        break;
      case 11:
        out.iconVersion = r.varint();
        break;
      case 12: {
        const [s, e] = r.bytes();
        const sub = new Reader(buf, s, e);
        const [k, v] = readMapEntry(sub, e);
        out.vars[k] = v;
        break;
      }
      case 17:
        out.upvotePower = toInt32(r.varint());
        break;
      case 19:
        out.burstPower = toInt32(r.varint());
        break;
      default:
        r.skip(wt);
    }
  }
}

export function decodeServer(buf: Uint8Array, start: number, end: number): RawServer {
  const out: RawServer = {
    id: "",
    maxClients: 0,
    clients: 0,
    hostname: "",
    gametype: "",
    mapname: "",
    iconVersion: 0,
    vars: {},
    upvotePower: 0,
    burstPower: 0,
  };
  const r = new Reader(buf, start, end);
  while (!r.eof()) {
    const tag = r.varint();
    const field = tag >>> 3;
    if (field === 1) out.id = r.string();
    else if (field === 2) {
      const [s, e] = r.bytes();
      readServerData(buf, s, e, out);
    } else r.skip(tag & 7);
  }
  return out;
}

/** The stream is a sequence of frames: uint32 little-endian length, then one Server message. */
export function* decodeStream(buf: Uint8Array): Generator<RawServer> {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let pos = 0;
  while (pos + 4 <= buf.length) {
    const len = view.getUint32(pos, true);
    pos += 4;
    if (len === 0 || pos + len > buf.length) break;
    try {
      yield decodeServer(buf, pos, pos + len);
    } catch {
      // skip malformed frame
    }
    pos += len;
  }
}
