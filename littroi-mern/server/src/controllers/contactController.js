import { ContactEnquiry } from "../models/ContactEnquiry.js";
import { escapeRegex, parsePagination } from "../utils/helpers.js";

export const submitContact = async (req, res, next) => {
  try {
    const { name, email, phone, company, message, source } = req.body;

    const trimmedName = typeof name === "string" ? name.trim() : "";
    const trimmedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const trimmedMessage = typeof message === "string" ? message.trim() : "";

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      return res.status(400).json({
        success: false,
        message: "Please provide your name, email, and message."
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address."
      });
    }

    const enquiry = await ContactEnquiry.create({
      name: trimmedName.slice(0, 120),
      email: trimmedEmail.slice(0, 200),
      phone: typeof phone === "string" ? phone.trim().slice(0, 40) : "",
      company: typeof company === "string" ? company.trim().slice(0, 120) : "",
      message: trimmedMessage.slice(0, 5000),
      source: typeof source === "string" ? source.trim().slice(0, 60) : "website",
      status: "New"
    });

    res.status(201).json({
      success: true,
      message: "Your inquiry has been received. Our team will follow up within 12 hours.",
      data: enquiry
    });
  } catch (error) {
    next(error);
  }
};

export const getEnquiries = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};

    if (status && status !== "all" && typeof status === "string") {
      filter.status = status.trim();
    }

    const safeSearch = escapeRegex(search);
    if (safeSearch) {
      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { email: { $regex: safeSearch, $options: "i" } },
        { company: { $regex: safeSearch, $options: "i" } },
        { message: { $regex: safeSearch, $options: "i" } },
        { phone: { $regex: safeSearch, $options: "i" } }
      ];
    }

    const pagination = parsePagination(req.query);
    const baseQuery = ContactEnquiry.find(filter).sort({ createdAt: -1 });

    if (pagination) {
      const [total, enquiries] = await Promise.all([
        ContactEnquiry.countDocuments(filter),
        baseQuery.skip(pagination.skip).limit(pagination.limitNum).lean()
      ]);
      return res.json({
        success: true,
        count: enquiries.length,
        total,
        totalPages: Math.ceil(total / pagination.limitNum) || 1,
        currentPage: pagination.pageNum,
        data: enquiries
      });
    }

    const enquiries = await baseQuery.lean();
    res.json({
      success: true,
      count: enquiries.length,
      total: enquiries.length,
      data: enquiries
    });
  } catch (error) {
    next(error);
  }
};

export const markEnquiryAsRead = async (req, res, next) => {
  try {
    const enquiry = await ContactEnquiry.findByIdAndUpdate(
      req.params.id,
      { isRead: true, status: "Reviewed" },
      { new: true, runValidators: true }
    );
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }
    res.json({ success: true, data: enquiry });
  } catch (error) {
    next(error);
  }
};

export const updateEnquiryStatus = async (req, res, next) => {
  try {
    const { status, isRead } = req.body;
    const updateFields = {};
    if (status) updateFields.status = status;
    if (typeof isRead === "boolean") updateFields.isRead = isRead;

    const enquiry = await ContactEnquiry.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    );
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }
    res.json({ success: true, data: enquiry });
  } catch (error) {
    next(error);
  }
};

export const deleteEnquiry = async (req, res, next) => {
  try {
    const enquiry = await ContactEnquiry.findByIdAndDelete(req.params.id);
    if (!enquiry) {
      return res.status(404).json({ success: false, message: "Enquiry not found" });
    }
    res.json({ success: true, message: "Enquiry deleted successfully" });
  } catch (error) {
    next(error);
  }
};
