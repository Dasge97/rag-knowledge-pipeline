import express from "express";
import { requireWebAuth } from "../auth/session.js";
import { verifyUserCredentials } from "../db/usersRepository.js";
import { dashboardPage, loginPage } from "./templates.js";

export const webRouter = express.Router();

webRouter.get("/", (req, res) => {
  if (req.session.user) {
    res.redirect("/panel");
    return;
  }
  res.redirect("/login");
});

webRouter.get("/login", (req, res) => {
  if (req.session.user) {
    res.redirect("/panel");
    return;
  }
  res.status(200).send(loginPage());
});

webRouter.post("/login", async (req, res) => {
  const username = String(req.body.username ?? "").trim();
  const password = String(req.body.password ?? "");

  if (!username || !password) {
    res.status(400).send(loginPage("Usuario y contrasena son obligatorios."));
    return;
  }

  const user = await verifyUserCredentials(username, password);
  if (!user) {
    res.status(401).send(loginPage("Credenciales invalidas."));
    return;
  }

  req.session.regenerate((error) => {
    if (error) {
      res.status(500).send(loginPage("No se pudo iniciar sesion."));
      return;
    }

    req.session.user = user;
    res.redirect("/panel");
  });
});

webRouter.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("scrapper.sid");
    res.redirect("/login");
  });
});

webRouter.get("/panel", requireWebAuth, (req, res) => {
  res.status(200).send(dashboardPage(req.session.user?.username ?? "admin"));
});
