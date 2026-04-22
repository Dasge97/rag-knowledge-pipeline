import session from "express-session";
import express from "express";
import { env } from "../config/env.js";

export function sessionMiddleware(): express.RequestHandler {
  return session({
    name: "scrapper.sid",
    secret: env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: 1000 * 60 * 60 * 8
    }
  });
}

export function requireWebAuth(req: express.Request, res: express.Response, next: express.NextFunction): void {
  if (req.session.user) {
    next();
    return;
  }
  res.redirect("/login");
}

export function requireApiAuth(req: express.Request, res: express.Response, next: express.NextFunction): void {
  if (req.session.user) {
    next();
    return;
  }

  res.status(401).json({
    message: "Unauthorized"
  });
}
