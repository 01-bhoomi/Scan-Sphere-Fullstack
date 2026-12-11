// Reads the browser's User-Agent text and guesses device, OS and browser.
// (We do not store IP addresses or any personal data.)

const BOT = /bot|crawler|spider|facebookexternalhit|slackbot|whatsapp|telegram|discord|preview/i;

const parseUserAgent = (userAgent = "") => {
  const ua = String(userAgent);

  if (BOT.test(ua)) return { device: "bot", os: "Other", browser: "Other" };

  // browser (order matters: Edge and Chrome both contain "Safari")
  let browser = "Other";
  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/opr\/|opera/i.test(ua)) browser = "Opera";
  else if (/firefox\/|fxios/i.test(ua)) browser = "Firefox";
  else if (/chrome\/|crios/i.test(ua)) browser = "Chrome";
  else if (/safari\//i.test(ua)) browser = "Safari";
  else if (/curl\//i.test(ua)) browser = "curl";
  else if (/postman/i.test(ua)) browser = "Postman";

  // operating system (order matters: iPhone says "like Mac OS X")
  let os = "Other";
  if (/windows/i.test(ua)) os = "Windows";
  else if (/android/i.test(ua)) os = "Android";
  else if (/iphone|ipad|ipod/i.test(ua)) os = "iOS";
  else if (/macintosh|mac os x/i.test(ua)) os = "macOS";
  else if (/linux/i.test(ua)) os = "Linux";

  // device type
  let device = "other";
  if (/ipad|tablet/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) device = "tablet";
  else if (/mobi|iphone|ipod|android/i.test(ua)) device = "mobile";
  else if (os !== "Other") device = "desktop";

  return { device, os, browser };
};

module.exports = { parseUserAgent };