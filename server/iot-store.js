const plants = [
  {
    id: "girasol",
    name: "Girasol",
    location: "Terraza",
    image:
      "https://images.unsplash.com/photo-1619423089884-bc5b70bc4e2c?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=640&h=640",
    moisture: 45,
    tank: 80,
    battery: 92,
    online: true,
    charging: true,
    minThreshold: 55,
    maxThreshold: 70,
    pump: "off",
    watering: null,
    alert: null,
  },
  {
    id: "albahaca",
    name: "Albahaca",
    location: "Cocina",
    image:
      "https://images.unsplash.com/photo-1604866830513-d54766457f45?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=640&h=640",
    moisture: 62,
    tank: 72,
    battery: 88,
    online: true,
    charging: true,
    minThreshold: 50,
    maxThreshold: 68,
    pump: "off",
    watering: null,
    alert: null,
  },
  {
    id: "monstera",
    name: "Monstera",
    location: "Salón",
    image:
      "https://images.unsplash.com/photo-1614594975525-e45190c55d0b?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=640&h=640",
    moisture: 57,
    tank: 65,
    battery: 76,
    online: true,
    charging: false,
    minThreshold: 48,
    maxThreshold: 65,
    pump: "off",
    watering: null,
    alert: null,
  },
];

const PLANT_IMAGES = {
  leafy:
    "https://images.unsplash.com/photo-1615213612138-4d1195b1c0e7?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=640&h=640",
  clay: "https://images.unsplash.com/photo-1615213861173-21494d7354de?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=640&h=640",
  cactus:
    "https://images.unsplash.com/photo-1757259246003-3cb77775d5c7?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=85&w=640&h=640",
};
const WATERING_DURATION = 5000;
const history = [];
let nextHistoryId = 1;

function addHistory(plantId, event, status, tone = "success") {
  const entry = {
    id: nextHistoryId++,
    plantId,
    timestamp: new Date().toISOString(),
    event,
    status,
    tone,
  };
  history.unshift(entry);
  return entry;
}

function materialize(plant) {
  if (!plant.watering) return plant;

  const elapsed = Date.now() - plant.watering.startedAt;
  const progress = Math.min(1, elapsed / WATERING_DURATION);
  plant.moisture = Math.round(
    plant.watering.startMoisture +
      (plant.watering.targetMoisture - plant.watering.startMoisture) * progress,
  );

  if (progress >= 1) {
    plant.moisture = plant.watering.targetMoisture;
    plant.tank = Math.max(0, plant.watering.startTank - 5);
    plant.pump = "off";
    plant.watering = null;
    if (plant.alert?.type === "humidity") plant.alert = null;
  }

  return plant;
}

function publicPlant(plant) {
  materialize(plant);
  return {
    ...plant,
    watering: plant.watering
      ? {
          startedAt: plant.watering.startedAt,
          duration: WATERING_DURATION,
          automatic: plant.watering.automatic,
        }
      : null,
  };
}

function findPlant(id) {
  return plants.find((plant) => plant.id === id);
}

export function listPlants() {
  return plants.map(publicPlant);
}

export function getPlant(id) {
  const plant = findPlant(id);
  return plant ? publicPlant(plant) : null;
}

export function getHistory(plantId) {
  return history.filter((entry) => !plantId || entry.plantId === plantId);
}

export function addPlant(name, location, imageKey = "leafy") {
  const normalizedName = typeof name === "string" ? name.trim() : "";
  const normalizedLocation = typeof location === "string" ? location.trim() : "";
  if (normalizedName.length < 2 || normalizedName.length > 30) {
    return { error: "El nombre debe tener entre 2 y 30 caracteres", status: 400 };
  }
  if (normalizedLocation.length < 2 || normalizedLocation.length > 30) {
    return { error: "La ubicación debe tener entre 2 y 30 caracteres", status: 400 };
  }

  const baseId =
    normalizedName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "maceta";
  let id = baseId;
  let suffix = 2;
  while (findPlant(id)) id = `${baseId}-${suffix++}`;

  const plant = {
    id,
    name: normalizedName,
    location: normalizedLocation,
    image: PLANT_IMAGES[imageKey] ?? PLANT_IMAGES.leafy,
    moisture: 50,
    tank: 100,
    battery: 100,
    online: true,
    charging: true,
    minThreshold: 45,
    maxThreshold: 70,
    pump: "off",
    watering: null,
    alert: null,
  };
  plants.push(plant);
  addHistory(id, "Maceta vinculada a SmartPot", "Conectada", "success");
  return { plant: publicPlant(plant) };
}

export function startWatering(id, automatic = false) {
  const plant = findPlant(id);
  if (!plant) return { error: "Maceta no encontrada", status: 404 };
  materialize(plant);
  if (!plant.online) return { error: "El dispositivo no está conectado", status: 409 };
  if (plant.tank <= 10) return { error: "El depósito no tiene agua suficiente", status: 409 };
  if (plant.watering) return { plant: publicPlant(plant), alreadyRunning: true };

  plant.pump = "watering";
  plant.watering = {
    startedAt: Date.now(),
    startMoisture: plant.moisture,
    targetMoisture: Math.max(65, plant.maxThreshold),
    startTank: plant.tank,
    automatic,
  };

  if (!automatic) {
    addHistory(id, "Orden de riego manual enviada", "Enviada", "success");
  }

  return { plant: publicPlant(plant), alreadyRunning: false };
}

export function updateThresholds(id, minimum, maximum) {
  const plant = findPlant(id);
  if (!plant) return { error: "Maceta no encontrada", status: 404 };
  if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum >= maximum) {
    return { error: "El umbral mínimo debe ser menor que el máximo", status: 400 };
  }
  plant.minThreshold = Math.round(minimum);
  plant.maxThreshold = Math.round(maximum);
  addHistory(
    id,
    `Umbrales actualizados: ${plant.minThreshold}% – ${plant.maxThreshold}%`,
    "Guardado",
    "success",
  );
  return { plant: publicPlant(plant) };
}

export function simulateSignal(id, type) {
  const plant = findPlant(id);
  if (!plant) return { error: "Maceta no encontrada", status: 404 };
  materialize(plant);

  if (type === "low-moisture") {
    plant.moisture = 30;
    plant.alert = {
      type: "humidity",
      level: "warning",
      message: "Humedad crítica detectada. Riego automático activado.",
    };
    const result = startWatering(id, true);
    if (!result.error) {
      addHistory(id, "Lectura sensor: 30% humedad", "Riego automático", "warning");
    }
    return { ...result, signal: type };
  }

  if (type === "empty-tank") {
    plant.pump = "off";
    plant.watering = null;
    plant.tank = 10;
    plant.alert = {
      type: "tank",
      level: "critical",
      message: "Nivel de agua crítico. Rellena el depósito para continuar.",
    };
    addHistory(id, "Lectura sensor: depósito al 10%", "Alerta crítica", "critical");
    return { plant: publicPlant(plant), signal: type };
  }

  if (type === "fill-tank") {
    plant.tank = 100;
    if (plant.alert?.type === "tank") plant.alert = null;
    addHistory(id, "Depósito rellenado al 100%", "Restablecido", "success");
    return { plant: publicPlant(plant), signal: type };
  }

  return { error: "Tipo de señal no válido", status: 400 };
}
