import jwt from "jsonwebtoken";

/**
 * Retrieves the JWT signing secret lazily from the environment.
 * Throws if JWT_SECRET is not configured so no static fallback secret is ever used.
 */
export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error("JWT_SECRET environment variable must be configured (minimum 16 characters)");
  }
  return secret;
};

/**
 * Escapes special regex characters and bounds length to prevent ReDoS in MongoDB $regex queries.
 */
export const escapeRegex = (input, maxLength = 100) => {
  if (typeof input !== "string") return "";
  const trimmed = input.trim().slice(0, maxLength);
  return trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

/**
 * Returns a new object containing only the specified allowed keys from source.
 */
export const pickFields = (source, allowedKeys) => {
  if (!source || typeof source !== "object") return {};
  const result = {};
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
};

/**
 * Extracts and verifies a JWT from Authorization header or cookie without sending an error response.
 * Used by public GET endpoints to determine if ?all=true (unpublished/inactive) is permitted.
 */
export const getOptionalUser = (req) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    } else if (req.cookies && req.cookies.littroi_token) {
      token = req.cookies.littroi_token;
    }
    if (!token) return null;
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
};

/**
 * Parses and bounds pagination query parameters.
 */
export const parsePagination = (query, defaultLimit = 10, maxLimit = 100) => {
  if (!query?.page || !query?.limit) return null;
  const pageNum = Math.max(1, parseInt(query.page, 10) || 1);
  const limitNum = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { pageNum, limitNum, skip: (pageNum - 1) * limitNum };
};
