import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export function signToken(userId, tokenVersion = 0) {
  return jwt.sign({ id: String(userId), tv: tokenVersion }, env.JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "7d",
  });
}

export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
}
