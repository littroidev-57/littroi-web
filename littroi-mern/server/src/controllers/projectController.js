import { Project } from "../models/Project.js";
import { escapeRegex, getOptionalUser, parsePagination, pickFields } from "../utils/helpers.js";

const PROJECT_ALLOWED_FIELDS = [
  "title",
  "client",
  "category",
  "categoryLabel",
  "youtubeId",
  "videoUrl",
  "thumbnail",
  "aspectRatio",
  "order",
  "isActive"
];

export const getProjects = async (req, res, next) => {
  try {
    const { category, featured, search, all } = req.query;
    const isAdminOrEditor = all === "true" && Boolean(getOptionalUser(req));
    const filter = isAdminOrEditor ? {} : { isActive: true };

    if (category && category !== "all" && typeof category === "string") {
      filter.category = category.trim();
    }
    if (featured === "true") {
      filter.featured = true;
    }

    const safeSearch = escapeRegex(search);
    if (safeSearch) {
      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { client: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } }
      ];
    }

    const pagination = parsePagination(req.query);
    const sortOptions = req.query.sort === "latest" ? { createdAt: -1 } : { order: 1, createdAt: -1 };
    const baseQuery = Project.find(filter).sort(sortOptions);

    if (pagination) {
      const [total, projects] = await Promise.all([
        Project.countDocuments(filter),
        baseQuery.skip(pagination.skip).limit(pagination.limitNum).lean()
      ]);
      return res.json({
        success: true,
        count: projects.length,
        total,
        totalPages: Math.ceil(total / pagination.limitNum) || 1,
        currentPage: pagination.pageNum,
        data: projects
      });
    }

    const projects = await baseQuery.lean();
    res.json({
      success: true,
      count: projects.length,
      total: projects.length,
      data: projects
    });
  } catch (error) {
    next(error);
  }
};

export const createProject = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, PROJECT_ALLOWED_FIELDS);
    const targetOrder =
      payload.order !== undefined && payload.order !== null && !isNaN(Number(payload.order))
        ? Number(payload.order)
        : 1;

    const category = payload.category || "our-projects";

    // Shift all existing projects in this category with order >= targetOrder up by +1
    // so any newly added video automatically becomes #1 (first) on the website
    await Project.updateMany(
      { category, order: { $gte: targetOrder } },
      { $inc: { order: 1 } }
    );

    const project = await Project.create({
      ...payload,
      order: targetOrder
    });
    res.status(201).json({ success: true, data: project });
  } catch (error) {
    next(error);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const payload = pickFields(req.body, PROJECT_ALLOWED_FIELDS);
    const existing = await Project.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    const category = payload.category || existing.category;
    const hasOrderChange =
      payload.order !== undefined &&
      payload.order !== null &&
      !isNaN(Number(payload.order)) &&
      Number(payload.order) !== existing.order;

    if (hasOrderChange) {
      const oldOrder = existing.order;
      const newOrder = Math.max(1, Number(payload.order));

      if (category === existing.category) {
        // Shift within this specific category only
        if (newOrder < oldOrder) {
          await Project.updateMany(
            { _id: { $ne: existing._id }, category, order: { $gte: newOrder, $lt: oldOrder } },
            { $inc: { order: 1 } }
          );
        } else if (newOrder > oldOrder) {
          await Project.updateMany(
            { _id: { $ne: existing._id }, category, order: { $gt: oldOrder, $lte: newOrder } },
            { $inc: { order: -1 } }
          );
        }
      } else {
        // Category changed: shift in new category
        await Project.updateMany(
          { _id: { $ne: existing._id }, category, order: { $gte: newOrder } },
          { $inc: { order: 1 } }
        );
      }
      payload.order = newOrder;
    }

    const project = await Project.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });

    res.json({ success: true, data: project });
  } catch (error) {
    next(error);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }
    res.json({ success: true, message: "Project deleted" });
  } catch (error) {
    next(error);
  }
};
