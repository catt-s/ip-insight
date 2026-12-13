const form = document.querySelector("#lookup-form");
const input = document.querySelector("#ip-input");
const button = document.querySelector("#lookup-button");
const errorText = document.querySelector("#input-error");
const result = document.querySelector("#result");

function setText(id, value, fallback = "-") {
  document.querySelector(`#${id}`).textContent = value || fallback;
}

function setChip(id, label, value) {
  const chip = document.querySelector(`#${id}`);
  const enabled = Boolean(value);
  chip.textContent = `${label}: ${enabled ? "Ya" : "Tidak"}`;
  chip.className = `chip ${enabled ? "yes" : "no"}`;
}

function parseIPv4(value) {
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  if (parts.some((part) => !/^\d{1,3}$/.test(part))) return null;
  const numbers = parts.map(Number);
  if (numbers.some((number) => number > 255)) return null;
  return numbers;
}

function isPrivateAddress(value) {
  const ipv4 = parseIPv4(value);
  if (ipv4) {
    const [a, b] = ipv4;
    return (
      a === 10 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a >= 224 && a <= 255)
    );
  }

  const lower = value.toLowerCase();
  return (
    lower === "::" ||
    lower === "::1" ||
    lower.startsWith("fc") ||
    lower.startsWith("fd") ||
    lower.startsWith("fe8") ||
    lower.startsWith("fe9") ||
    lower.startsWith("fea") ||
    lower.startsWith("feb") ||
    lower.startsWith("ff")
  );
}

function isValidIP(value) {
  if (parseIPv4(value)) return true;
  if (!value.includes(":")) return false;

  if (!/^[0-9a-f:.]+$/i.test(value)) return false;
  try {
    return new URL(`http://[${value}]`).hostname === `[${value}]`;
  } catch {
    return false;
  }
}

async function lookup(ip) {
  try {
    const response = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/json/`, {
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (data.error) throw new Error(data.reason || "Alamat IP tidak ditemukan.");
    return data;
  } catch (primaryError) {
    try {
      const response = await fetch(`https://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,message,continent,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,proxy,hosting,mobile`);
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (data.status !== "success") throw new Error(data.message || "Alamat IP tidak ditemukan.");

      return {
        ip,
        city: data.city,
        region: data.regionName,
        region_code: data.region,
        country_name: data.country,
        country_code: data.countryCode,
        postal: data.zip,
        latitude: data.lat,
        longitude: data.lon,
        timezone: data.timezone,
        org: data.org || data.isp,
        isp: data.isp,
        asn: data.as,
        proxy: data.proxy,
        hosting: data.hosting,
        mobile: data.mobile,
        tor: false,
        version: ip.includes(":") ? "6" : "4"
      };
    } catch {
      throw primaryError instanceof Error && primaryError.message
        ? primaryError
        : new Error("Layanan geolokasi tidak dapat diakses.");
    }
  }
}

function formatLocation(data) {
  return [data.city, data.region, data.country_name].filter(Boolean).join(", ") || "Lokasi tidak tersedia";
}

function render(data) {
  setText("result-ip", data.ip);
  setText("network-type", data.version ? `IPv${data.version}` : "IP Publik");

  setText("location", formatLocation(data));
  setText("location-detail", [data.region_code, data.country_code, data.postal].filter(Boolean).join(" · "));
  setText("latitude", data.latitude ? Number(data.latitude).toFixed(4) : "-");
  setText("longitude", data.longitude ? Number(data.longitude).toFixed(4) : "-");

  setText("country", data.country_name);
  setText("region", data.region);
  setText("city", data.city);
  setText("isp", data.org);
  setText("org", data.org);
  setText("asn", data.asn);
  setText("timezone", data.timezone);

  setChip("proxy-chip", "Proxy", data.proxy);
  setChip("vpn-chip", "VPN", data.vpn);
  setChip("tor-chip", "Tor", data.tor);
  setChip("hosting-chip", "Hosting", data.hosting);
  setChip("mobile-chip", "Mobile", data.mobile);

  result.hidden = false;
  result.scrollIntoView({ behavior: "smooth", block: "start" });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const ip = input.value.trim();
  errorText.textContent = "";

  if (!isValidIP(ip)) {
    errorText.textContent = "Masukkan alamat IPv4 atau IPv6 yang valid.";
    input.focus();
    return;
  }

  if (isPrivateAddress(ip)) {
    errorText.textContent = "Alamat tersebut bersifat privat atau tidak dapat ditempatkan secara publik.";
    input.focus();
    return;
  }

  button.disabled = true;
  button.textContent = "Memproses...";

  try {
    const data = await lookup(ip);
    render(data);
  } catch (error) {
    errorText.textContent = error.message || "Terjadi kesalahan saat mencari informasi IP.";
  } finally {
    button.disabled = false;
    button.textContent = "Telusuri IP";
  }
});
