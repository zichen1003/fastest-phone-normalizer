import { readFileSync, writeFileSync, readdirSync } from "node:fs";

// Packed calling-code table: (lengthMask << 2) | (trunk0 << 1) | keepZero.
// lengthMask has bit L set when a national number of L digits is allowed.
// Two-digit codes, indexed by the code itself (0 = not in the table).
const T2 = new Int16Array([
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  7170, 0, 0, 0, 0, 0, 0, 2050, 0, 0, 4096, 2050, 3074, 2050, 2048, 0, 0, 0, 0, 16129,
  2050, 2050, 0, 0, 6146, 1024, 3586, 1024, 2048, 16130, 0, 3074, 4096, 0, 0, 12290, 2048, 0, 0, 0,
  7170, 2050, 0, 0, 7170, 1024, 3074, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 6146, 7170, 0, 6146, 0, 12290, 0, 0, 0, 4098, 4098, 6146, 0, 2050, 0, 0, 0, 0, 0,
]);
// Three-digit codes, indexed by the code itself.
const T3 = new Int16Array(1000);
T3[212] = 2050; T3[234] = 5122; T3[254] = 2050; T3[351] = 2048;
T3[353] = 3586; T3[380] = 2050; T3[420] = 2048; T3[852] = 1024;
T3[886] = 3074; T3[966] = 2050; T3[971] = 3074; T3[972] = 3074;

// The whole run lives in one function so the hot variables are locals.
function run() {
  const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const name = readdirSync(inDir)[0];
  const buf = readFileSync(inDir + "/" + name);
  const n = buf.length;

  let out = Buffer.allocUnsafe(n * 2 + 1024);
  let op = 0;
  const digits = new Uint8Array(64);
  let i = 0;

  while (i < n) {
    let dc = 0;    // digit count in the number part
    let plus = 0;  // a '+' was seen (before any digit)
    let bad = 0;
    let done = 0;  // i is already past this line's end

    // Scan one line, collecting digits; stop at LF / CR LF / EOF.
    for (;;) {
      if (i >= n) break;
      const c = buf[i++];
      if (c >= 48 && c <= 57) { digits[dc++] = c; continue; }
      if (c === 10) break;
      // Noise: space, hyphen, brackets, dot, slash, tab.
      if (c === 32 || c === 45 || c === 40 || c === 41 || c === 46 || c === 47 || c === 9) continue;
      if (c === 43) { // '+'
        if (plus || dc) { bad = 1; break; }
        plus = 1;
        continue;
      }
      if (c === 13) { // CR of a CR LF line end
        if (i < n && buf[i] === 10) i++;
        break;
      }
      if (c === 35 || (c >= 65 && c <= 90) || (c >= 97 && c <= 122)) {
        // First letter or '#': the rest of the line must be an extension.
        let j = i - 1;
        const m = c | 32; // lower-cased marker letter
        if (c === 35 || m === 120) { // '#' or 'x'
          j++;
        } else if (m === 101 && (buf[j + 1] | 32) === 120 && (buf[j + 2] | 32) === 116) { // 'ext...'
          if ((buf[j + 3] | 32) === 101 && (buf[j + 4] | 32) === 110 &&
              (buf[j + 5] | 32) === 115 && (buf[j + 6] | 32) === 105 &&
              (buf[j + 7] | 32) === 111 && (buf[j + 8] | 32) === 110) {
            j += 9; // 'extension'
          } else if (buf[j + 3] === 46) {
            j += 4; // 'ext.'
          } else {
            j += 3; // 'ext'
          }
        } else {
          bad = 1;
        }
        if (!bad) {
          while (j < n && (buf[j] === 32 || buf[j] === 9)) j++;
          let ec = 0;
          while (j < n && buf[j] >= 48 && buf[j] <= 57) { j++; ec++; }
          while (j < n && (buf[j] === 32 || buf[j] === 9)) j++;
          if (ec < 1 || ec > 6) {
            bad = 1;
          } else if (j >= n) {
            i = j;
          } else if (buf[j] === 10) {
            i = j + 1;
          } else if (buf[j] === 13 && (j + 1 >= n || buf[j + 1] === 10)) {
            i = j + 1 < n ? j + 2 : j + 1;
          } else {
            bad = 1;
          }
        }
        if (bad) { // skip to just past the line end
          while (i < n && buf[i] !== 10) i++;
          if (i < n) i++;
          done = 1;
        }
        break;
      }
      bad = 1; // any other character
      break;
    }
    if (bad && !done) { // broke out early: skip the rest of the line
      while (i < n && buf[i] !== 10) i++;
      if (i < n) i++;
    }

    if (op + 24 > out.length) {
      const bigger = Buffer.allocUnsafe(out.length * 2 + 1024);
      out.copy(bigger, 0, 0, op);
      out = bigger;
    }

    // Decide the answer from the collected digits.
    let start = 0;  // where the calling code starts in digits[]
    let nanp = 0;   // ten digits, no prefix: North American national number
    if (!bad) {
      if (dc === 0) {
        bad = 1;
      } else if (!plus) {
        if (digits[0] === 48) { // leading 0: only 00 or 011 may follow
          if (dc > 1 && digits[1] === 48) start = 2;
          else if (dc > 2 && digits[1] === 49 && digits[2] === 49) start = 3;
          else bad = 1;
        } else if (dc === 10 && digits[0] !== 49) {
          nanp = 1;
        }
      }
    }

    if (nanp) {
      out[op++] = 43; out[op++] = 49; // '+1'
      for (let k = 0; k < 10; k++) out[op++] = digits[k];
      out[op++] = 10;
      continue;
    }

    if (!bad) {
      const rem = dc - start;
      const d0 = digits[start] - 48;
      let codeLen = 0;
      let packed = 0;
      if (d0 === 1) {
        codeLen = 1; packed = 4096; // +1: no trunk, 10 digits
      } else if (rem >= 2) {
        const d1 = digits[start + 1] - 48;
        packed = T2[d0 * 10 + d1];
        if (packed) {
          codeLen = 2;
        } else if (rem >= 3) {
          packed = T3[d0 * 100 + d1 * 10 + digits[start + 2] - 48];
          if (packed) codeLen = 3;
        }
      }
      if (!codeLen) {
        bad = 1;
      } else {
        let ns = start + codeLen; // start of the national number
        if ((packed & 2) && ns < dc && digits[ns] === 48) ns++; // drop one trunk 0
        const natLen = dc - ns;
        if (natLen < 6 || natLen > 11 || !((packed >> (natLen + 2)) & 1)) {
          bad = 1;
        } else if (digits[ns] === 48 && !(packed & 1)) {
          bad = 1; // national number begins with 0 (Italy excepted)
        } else if (codeLen === 1 && digits[ns] < 50) {
          bad = 1; // +1 national number must begin 2-9
        } else {
          out[op++] = 43; // '+'
          for (let k = start; k < start + codeLen; k++) out[op++] = digits[k];
          for (let k = ns; k < dc; k++) out[op++] = digits[k];
          out[op++] = 10;
          continue;
        }
      }
    }

    // INVALID\n
    out[op++] = 73; out[op++] = 78; out[op++] = 86; out[op++] = 65;
    out[op++] = 76; out[op++] = 73; out[op++] = 68; out[op++] = 10;
  }

  const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
  writeFileSync(outDir + "/" + outName, out.subarray(0, op));
}

run();
