import { CaseStudy } from "../models/CaseStudy.js";
import { escapeRegex, getOptionalUser, parsePagination, pickFields } from "../utils/helpers.js";

const CASE_STUDY_ALLOWED_FIELDS = [
  "title",
  "name",
  "slug",
  "client",
  "handle",
  "initials",
  "thumbColor",
  "category",
  "cardCat",
  "num",
  "tags",
  "filters",
  "coverImage",
  "images",
  "beforeImage",
  "afterImage",
  "beforeLabel",
  "afterLabel",
  "beforeAfter",
  "videoUrl",
  "stats",
  "metrics",
  "challenge",
  "approach",
  "solution",
  "shortDescription",
  "description",
  "deliverables",
  "testimonial",
  "isPublished"
];

export const getCaseStudies = async (req, res, next) => {
  try {
    const { category, search, all } = req.query;
    const isAdminOrEditor = all === "true" && Boolean(getOptionalUser(req));
    const filter = isAdminOrEditor ? {} : { isPublished: true };

    const safeCategory = escapeRegex(category);
    if (safeCategory && category !== "all") {
      filter.category = { $regex: new RegExp(safeCategory, "i") };
    }

    const safeSearch = escapeRegex(search);
    if (safeSearch) {
      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { client: { $regex: safeSearch, $options: "i" } },
        { tags: { $regex: safeSearch, $options: "i" } }
      ];
    }

    const pagination = parsePagination(req.query);
    const baseQuery = CaseStudy.find(filter).sort({ createdAt: -1 });

    if (pagination) {
      const [total, studies] = await Promise.all([
        CaseStudy.countDocuments(filter),
        baseQuery.skip(pagination.skip).limit(pagination.limitNum).lean()
      ]);
      return res.json({
        success: true,
        count: studies.length,
        total,
        totalPages: Math.ceil(total / pagination.limitNum) || 1,
        currentPage: pagination.pageNum,
        data: studies
      });
    }

    const studies = await baseQuery.lean();
    res.json({
      success: true,
      count: studies.length,
      total: studies.length,
      data: studies
    });
  } catch (error) {
    next(error);
  }
};

export const getCaseStudyBySlug = async (req, res, next) => {
  try {
    const isAdminOrEditor = Boolean(getOptionalUser(req));
    const query = isAdminOrEditor
      ? { slug: req.params.slug }
      : { slug: req.params.slug, isPublished: true };
    const study = await CaseStudy.findOne(query).lean();
    if (!study) {
      return res.status(404).json({ success: false, message: "Case study not found" });
    }
    res.json({ success: true, data: study });
  } catch (error) {
    next(error);
  }
};

export const createCaseStudy = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, CASE_STUDY_ALLOWED_FIELDS);
    const study = await CaseStudy.create(payload);
    res.status(201).json({ success: true, data: study });
  } catch (error) {
    next(error);
  }
};

export const updateCaseStudy = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, CASE_STUDY_ALLOWED_FIELDS);
    const study = await CaseStudy.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });
    if (!study) {
      return res.status(404).json({ success: false, message: "Case study not found" });
    }
    res.json({ success: true, data: study });
  } catch (error) {
    next(error);
  }
};

export const deleteCaseStudy = async (req, res, next) => {
  try {
    const study = await CaseStudy.findByIdAndDelete(req.params.id);
    if (!study) {
      return res.status(404).json({ success: false, message: "Case study not found" });
    }

    // Automatically remove Cloudinary assets
    const { deleteFromCloudinary } = await import("../config/cloudinary.js");
    const imagesToDelete = [];
    if (study.coverImage) imagesToDelete.push(study.coverImage);
    if (study.beforeImage) imagesToDelete.push(study.beforeImage);
    if (study.afterImage) imagesToDelete.push(study.afterImage);
    if (Array.isArray(study.images)) imagesToDelete.push(...study.images);
    if (Array.isArray(study.beforeAfter)) {
      study.beforeAfter.forEach((p) => {
        if (p.beforeImage) imagesToDelete.push(p.beforeImage);
        if (p.afterImage) imagesToDelete.push(p.afterImage);
      });
    }
    if (imagesToDelete.length > 0) {
      await deleteFromCloudinary(imagesToDelete);
    }

    res.json({ success: true, message: "Case study and associated Cloudinary media deleted" });
  } catch (error) {
    next(error);
  }
};
