# Auditoria de seguridad

Fecha: 2026-04-21

## Hallazgos iniciales

1. Endpoints operativos expuestos sin autenticacion.
2. Sin limitacion de intentos de login ni de acciones intensivas.
3. Cabeceras HTTP de seguridad no reforzadas.
4. Riesgo operativo por credencial bootstrap `admin/admin1234`.

## Refuerzos aplicados

- Proteccion de API con sesion:
  - `src/api/routes.ts` ahora exige autenticacion para todo excepto `/health`.
- Endurecimiento de sesion:
  - `src/auth/session.ts` cookie `httpOnly`, `sameSite=strict`, nombre de cookie dedicado.
  - Regeneracion de sesion tras login para mitigar session fixation.
- Rate limiting:
  - `src/auth/rateLimit.ts`
  - Login limitado por ventana temporal.
  - Endpoints de escritura limitados por ventana temporal.
- Cabeceras de seguridad:
  - `src/app.ts` con `helmet` y `x-powered-by` deshabilitado.
- Deteccion de credencial por defecto:
  - `src/index.ts` registra warning si `admin/admin1234` sigue activa.

## Riesgos residuales

1. La cuenta bootstrap sigue existiendo hasta rotar password.
2. Session store en memoria (adecuado para instancia unica, no ideal para horizontal scaling).

## Recomendaciones siguientes

1. Rotar inmediatamente password de `admin` en produccion.
2. Mover sesiones a store persistente (Redis/Postgres) si se escala.
3. Añadir flujo UI para cambio de password de admin.
