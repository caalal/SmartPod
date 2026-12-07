import {
  addPlant,
  getHistory,
  getPlant,
  listPlants,
  simulateSignal,
  startWatering,
  updateThresholds,
} from "../server/iot-store.js";

function parseBody(options) {
  if (!options.body) return {};
  if (typeof options.body === "string") return JSON.parse(options.body);
  return options.body;
}

function resultOrThrow(result) {
  if (result.error) throw new Error(result.error);
  return result;
}

export async function localApi(url, options = {}) {
  const requestUrl = new URL(url, "https://smartpot.local");
  const method = options.method ?? "GET";
  const { pathname } = requestUrl;

  if (method === "POST" && pathname === "/api/login") {
    const { username, password } = parseBody(options);
    if (username === "admin@smartpot.es" && password === "smartpot") {
      return { user: { name: "Carlos", email: username } };
    }
    throw new Error("Usuario o contraseña incorrectos");
  }

  if (method === "GET" && pathname === "/api/macetas") {
    return { plants: listPlants() };
  }

  if (method === "POST" && pathname === "/api/macetas") {
    const body = parseBody(options);
    return resultOrThrow(addPlant(body.name, body.location, body.imageKey));
  }

  if (method === "GET" && pathname === "/api/historial") {
    return { history: getHistory(requestUrl.searchParams.get("plantId") ?? undefined) };
  }

  const plantMatch = pathname.match(/^\/api\/macetas\/([^/]+)$/);
  if (method === "GET" && plantMatch) {
    const plant = getPlant(decodeURIComponent(plantMatch[1]));
    if (!plant) throw new Error("Maceta no encontrada");
    return { plant };
  }

  if (method === "POST" && pathname === "/api/regar") {
    const body = parseBody(options);
    return resultOrThrow(startWatering(body.plantId ?? "girasol"));
  }

  const thresholdMatch = pathname.match(/^\/api\/macetas\/([^/]+)\/umbrales$/);
  if (method === "PUT" && thresholdMatch) {
    const body = parseBody(options);
    return resultOrThrow(
      updateThresholds(
        decodeURIComponent(thresholdMatch[1]),
        Number(body.minimum),
        Number(body.maximum),
      ),
    );
  }

  if (method === "POST" && pathname === "/api/senales") {
    const body = parseBody(options);
    return resultOrThrow(simulateSignal(body.plantId ?? "girasol", body.type));
  }

  throw new Error("Ruta de API no disponible");
}
