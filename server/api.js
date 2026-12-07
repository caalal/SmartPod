import {
  addPlant,
  getHistory,
  getPlant,
  listPlants,
  simulateSignal,
  startWatering,
  updateThresholds,
} from "./iot-store.js";

function sendJson(res, data, statusCode = 200) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);

  return new Promise((resolve, reject) => {
    let rawBody = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      rawBody += chunk;
    });
    req.on("end", () => {
      if (!rawBody) return resolve({});
      try {
        resolve(JSON.parse(rawBody));
      } catch {
        reject(new SyntaxError("El cuerpo de la petición no contiene JSON válido"));
      }
    });
    req.on("error", reject);
  });
}

function routeParameter(pathname, pattern) {
  const match = pathname.match(pattern);
  return match ? decodeURIComponent(match[1]) : null;
}

export function createApiRouter() {
  return async function apiRouter(req, res, next) {
    try {
      const method = req.method ?? "GET";
      const url = new URL(req.url ?? "/", "http://localhost");
      const { pathname } = url;

      if (method === "POST" && pathname === "/login") {
        const { username, password } = await readJsonBody(req);
        if (username === "admin@smartpot.es" && password === "smartpot") {
          return sendJson(res, { user: { name: "Carlos", email: username } });
        }
        return sendJson(res, { error: "Usuario o contraseña incorrectos" }, 401);
      }

      if (method === "GET" && pathname === "/macetas") {
        return sendJson(res, { plants: listPlants() });
      }

      if (method === "POST" && pathname === "/macetas") {
        const body = await readJsonBody(req);
        const result = addPlant(body.name, body.location, body.imageKey);
        if (result.error) return sendJson(res, { error: result.error }, result.status);
        return sendJson(res, result, 201);
      }

      if (method === "GET" && pathname === "/historial") {
        return sendJson(res, { history: getHistory(url.searchParams.get("plantId") ?? undefined) });
      }

      const plantId = routeParameter(pathname, /^\/macetas\/([^/]+)$/);
      if (method === "GET" && plantId) {
        const plant = getPlant(plantId);
        if (!plant) return sendJson(res, { error: "Maceta no encontrada" }, 404);
        return sendJson(res, { plant });
      }

      if (method === "POST" && pathname === "/regar") {
        const body = await readJsonBody(req);
        const result = startWatering(body.plantId ?? "girasol");
        if (result.error) return sendJson(res, { error: result.error }, result.status);
        return sendJson(res, result, result.alreadyRunning ? 200 : 202);
      }

      const thresholdPlantId = routeParameter(pathname, /^\/macetas\/([^/]+)\/umbrales$/);
      if (method === "PUT" && thresholdPlantId) {
        const body = await readJsonBody(req);
        const result = updateThresholds(
          thresholdPlantId,
          Number(body.minimum),
          Number(body.maximum),
        );
        if (result.error) return sendJson(res, { error: result.error }, result.status);
        return sendJson(res, result);
      }

      if (method === "POST" && pathname === "/senales") {
        const body = await readJsonBody(req);
        const result = simulateSignal(body.plantId ?? "girasol", body.type);
        if (result.error) return sendJson(res, { error: result.error }, result.status);
        return sendJson(res, result, 202);
      }

      return next();
    } catch (error) {
      if (error instanceof SyntaxError) {
        return sendJson(res, { error: error.message }, 400);
      }
      console.error("Error en la API de SmartPot:", error);
      return sendJson(res, { error: "Error interno del servidor" }, 500);
    }
  };
}
