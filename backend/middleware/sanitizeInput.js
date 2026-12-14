import { FilterXSS } from "xss";

// strip all HTML tags and script contents completely
const xssFilter = new FilterXSS({
  whiteList: {},
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script"],
});

// skip password fields so special characters in passwords aren't modified
const SKIP_KEYS = new Set(["password"]);

const cleanValue = (value, key = "") => {
  if (SKIP_KEYS.has(key)) {
    return typeof value === "string" ? value.trim() : value;
  }

  if (typeof value === "string") {
    return xssFilter.process(value.trim()).trim();
  }

  if (Array.isArray(value)) {
    return value.map((item) => cleanValue(item));
  }

  if (value && typeof value === "object") {
    const cleaned = {};
    for (const [k, v] of Object.entries(value)) {
      cleaned[k] = cleanValue(v, k);
    }
    return cleaned;
  }

  return value;
};

// reusable middleware to trim and sanitize req.body, req.query, and req.params
const sanitizeInput = (req, res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = cleanValue(req.body);
  }
  if (req.query && typeof req.query === "object") {
    req.query = cleanValue(req.query);
  }
  if (req.params && typeof req.params === "object") {
    req.params = cleanValue(req.params);
  }
  next();
};

export default sanitizeInput;
