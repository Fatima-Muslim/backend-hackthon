import {
  createServiceRecord,
  findServiceById,
  queryServices,
} from "../utils/dataStore.js";

const VALID_CATEGORIES = new Set(["home", "health", "tutoring"]);
const VALID_CITIES = new Set([
  "Lahore",
  "Karachi",
  "Islamabad",
  "Rawalpindi",
  "Faisalabad",
  "Multan",
]);

const DEFAULT_IMAGES = {
  home: "/src/assets/images/service_home_repair_1796551314788.jpg",
  health: "/src/assets/images/service_health_clinic_1796551315830.jpg",
  tutoring: "/src/assets/images/service_tutoring_study_1796551316160.jpg",
};

export async function listServices(req, res) {
  try {
    const category = typeof req.query.category === "string" ? req.query.category : "all";
    const city = typeof req.query.city === "string" ? req.query.city : "all";
    const search = typeof req.query.search === "string" ? req.query.search : "";

    const services = await queryServices({ category, city, search });
    return res.json({ services });
  } catch (err) {
    console.error("[Sahulat Services] List error:", err.message);
    return res.status(500).json({ error: "Unable to load services" });
  }
}

export async function getService(req, res) {
  try {
    const service = await findServiceById(req.params.id);
    if (!service) {
      return res.status(404).json({ error: "Service not found" });
    }
    return res.json({ service });
  } catch {
    return res.status(500).json({ error: "Unable to load service details" });
  }
}

export async function createService(req, res) {
  try {
    const titleEn = typeof req.body?.titleEn === "string" ? req.body.titleEn.trim() : "";
    const titleUr =
      typeof req.body?.titleUr === "string" && req.body.titleUr.trim()
        ? req.body.titleUr.trim()
        : titleEn;
    const descriptionEn =
      typeof req.body?.descriptionEn === "string" ? req.body.descriptionEn.trim() : "";
    const descriptionUr =
      typeof req.body?.descriptionUr === "string" && req.body.descriptionUr.trim()
        ? req.body.descriptionUr.trim()
        : descriptionEn;
    const category = VALID_CATEGORIES.has(req.body?.category) ? req.body.category : null;
    const city = VALID_CITIES.has(req.body?.city) ? req.body.city : req.user.city || "Lahore";
    const pricePkr = Number(req.body?.pricePkr);
    const subCategoryEn =
      typeof req.body?.subCategoryEn === "string" && req.body.subCategoryEn.trim()
        ? req.body.subCategoryEn.trim()
        : "General";
    const subCategoryUr =
      typeof req.body?.subCategoryUr === "string" && req.body.subCategoryUr.trim()
        ? req.body.subCategoryUr.trim()
        : subCategoryEn;
    const unitEn =
      typeof req.body?.unitEn === "string" && req.body.unitEn.trim()
        ? req.body.unitEn.trim()
        : "per visit";
    const unitUr =
      typeof req.body?.unitUr === "string" && req.body.unitUr.trim()
        ? req.body.unitUr.trim()
        : "فی وزٹ";

    if (!category || titleEn.length < 4 || descriptionEn.length < 10) {
      return res.status(400).json({ error: "Please provide valid category, title, and description" });
    }
    if (!Number.isFinite(pricePkr) || pricePkr < 100 || pricePkr > 500000) {
      return res.status(400).json({ error: "Price must be between Rs. 100 and Rs. 500,000" });
    }

    let safeImageUrl = DEFAULT_IMAGES[category];
    if (typeof req.body?.imageUrl === "string" && req.body.imageUrl.startsWith("https://")) {
      safeImageUrl = req.body.imageUrl;
    }

    const created = await createServiceRecord({
      providerId: req.user.id,
      providerName: req.user.name,
      providerNameUr: req.user.name,
      titleEn,
      titleUr,
      descriptionEn,
      descriptionUr,
      category,
      subCategoryEn,
      subCategoryUr,
      city,
      pricePkr: Math.round(pricePkr),
      unitEn,
      unitUr,
      responseMins: 30,
      imageUrl: safeImageUrl,
    });

    return res.status(201).json({ service: created });
  } catch (err) {
    console.error("[Sahulat Services] Create error:", err.message);
    return res.status(500).json({ error: "Could not publish service" });
  }
}
