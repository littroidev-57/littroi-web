import { Testimonial } from "../models/Testimonial.js";
import { escapeRegex, getOptionalUser, parsePagination, pickFields } from "../utils/helpers.js";

const TESTIMONIAL_ALLOWED_FIELDS = [
  "name",
  "clientName",
  "role",
  "clientRole",
  "company",
  "clientCompany",
  "quote",
  "testimonial",
  "avatar",
  "clientImage",
  "type",
  "videoId",
  "videoUrl",
  "videoFirst",
  "metric",
  "rating",
  "isActive",
  "order"
];

export const getTestimonials = async (req, res, next) => {
  try {
    const { search, all } = req.query;
    const isAdminOrEditor = all === "true" && Boolean(getOptionalUser(req));
    const filter = isAdminOrEditor ? {} : { isActive: true };

    const safeSearch = escapeRegex(search);
    if (safeSearch) {
      filter.$or = [
        { clientName: { $regex: safeSearch, $options: "i" } },
        { company: { $regex: safeSearch, $options: "i" } },
        { quote: { $regex: safeSearch, $options: "i" } },
        { role: { $regex: safeSearch, $options: "i" } }
      ];
    }

    const pagination = parsePagination(req.query);
    const baseQuery = Testimonial.find(filter).sort({ createdAt: -1, _id: -1 });

    if (pagination) {
      const [total, testimonials] = await Promise.all([
        Testimonial.countDocuments(filter),
        baseQuery.skip(pagination.skip).limit(pagination.limitNum).lean()
      ]);
      return res.json({
        success: true,
        count: testimonials.length,
        total,
        totalPages: Math.ceil(total / pagination.limitNum) || 1,
        currentPage: pagination.pageNum,
        data: testimonials
      });
    }

    const testimonials = await baseQuery.lean();
    res.json({
      success: true,
      count: testimonials.length,
      total: testimonials.length,
      data: testimonials
    });
  } catch (error) {
    next(error);
  }
};

export const createTestimonial = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, TESTIMONIAL_ALLOWED_FIELDS);
    const testimonial = await Testimonial.create(payload);
    res.status(201).json({ success: true, data: testimonial });
  } catch (error) {
    next(error);
  }
};

export const updateTestimonial = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, TESTIMONIAL_ALLOWED_FIELDS);
    const testimonial = await Testimonial.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });
    if (!testimonial) {
      return res.status(404).json({ success: false, message: "Testimonial not found" });
    }
    res.json({ success: true, data: testimonial });
  } catch (error) {
    next(error);
  }
};

export const deleteTestimonial = async (req, res, next) => {
  try {
    const testimonial = await Testimonial.findByIdAndDelete(req.params.id);
    if (!testimonial) {
      return res.status(404).json({ success: false, message: "Testimonial not found" });
    }

    // Automatically remove Cloudinary avatar
    if (testimonial.avatar) {
      const { deleteFromCloudinary } = await import("../config/cloudinary.js");
      await deleteFromCloudinary(testimonial.avatar);
    }

    res.json({ success: true, message: "Testimonial and avatar deleted" });
  } catch (error) {
    next(error);
  }
};
