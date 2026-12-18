import { Service } from "../models/Service.js";
import { pickFields } from "../utils/helpers.js";

const SERVICE_ALLOWED_FIELDS = [
  "number",
  "title",
  "category",
  "shortDesc",
  "fullDesc",
  "features",
  "icon",
  "order",
  "isActive"
];

export const getServices = async (req, res, next) => {
  try {
    const services = await Service.find({ isActive: true }).sort({ order: 1 }).lean();
    res.json({ success: true, count: services.length, data: services });
  } catch (error) {
    next(error);
  }
};

export const createService = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, SERVICE_ALLOWED_FIELDS);
    const service = await Service.create(payload);
    res.status(201).json({ success: true, data: service });
  } catch (error) {
    next(error);
  }
};

export const updateService = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, SERVICE_ALLOWED_FIELDS);
    const service = await Service.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }
    res.json({ success: true, data: service });
  } catch (error) {
    next(error);
  }
};

export const deleteService = async (req, res, next) => {
  try {
    const service = await Service.findByIdAndDelete(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }
    res.json({ success: true, message: "Service deleted" });
  } catch (error) {
    next(error);
  }
};
