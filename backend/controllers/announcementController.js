const { Announcement } = require("../models");

exports.getAnnouncements = async (_req, res) => {
  const announcements = await Announcement.find().sort({ _id: 1 }).lean();
  res.json(announcements);
};

exports.createAnnouncement = async (req, res) => {
  const announcement = await Announcement.create(req.body);
  res.status(201).json(announcement);
};

exports.updateAnnouncement = async (req, res) => {
  const announcement = await Announcement.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!announcement) {
    res.status(404).json({ error: "Announcement not found." });
    return;
  }
  res.json(announcement);
};

exports.deleteAnnouncement = async (req, res) => {
  const announcement = await Announcement.findByIdAndDelete(req.params.id);
  if (!announcement) {
    res.status(404).json({ error: "Announcement not found." });
    return;
  }
  res.status(204).end();
};
