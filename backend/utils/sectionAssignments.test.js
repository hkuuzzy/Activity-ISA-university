const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const {
  buildTeacherStudentSectionFilter,
  normalizeSectionIds,
} = require("./sectionAssignments");

test("teachers without section assignments receive an empty student scope", () => {
  assert.deepEqual(buildTeacherStudentSectionFilter([]), { _id: { $in: [] } });
});

test("teacher student scope matches only assigned year and section pairs", () => {
  assert.deepEqual(
    buildTeacherStudentSectionFilter([
      { year: "1st", name: "PS420" },
      { year: "2nd", name: "PS420" },
    ]),
    {
      $or: [
        { year: "1st", section: "PS420" },
        { year: "2nd", section: "PS420" },
      ],
    },
  );
});

test("teacher section assignments must be section IDs", () => {
  const sectionId = new mongoose.Types.ObjectId().toString();
  assert.deepEqual(normalizeSectionIds([sectionId, sectionId]), [sectionId]);
  assert.throws(() => normalizeSectionIds("PS420"), /Choose sections that belong/);
  assert.throws(() => normalizeSectionIds(["PS420"]), /Choose sections that belong/);
});
