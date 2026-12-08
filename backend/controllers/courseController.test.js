const assert = require("node:assert/strict");
const test = require("node:test");
const { AuditLog, Course, Department } = require("../models");
const controller = require("./courseController");

function stub(model, method, implementation, originals) {
  originals.push([model, method, model[method]]);
  model[method] = implementation;
}

function restore(originals) {
  for (const [model, method, original] of originals.reverse()) {
    model[method] = original;
  }
}

test("teachers can only add catalog entries to their own department", async () => {
  const originals = [];
  let createdCourse;
  let response;
  try {
    stub(Department, "exists", async ({ name }) => name === "CEAS", originals);
    stub(Course, "findOne", async () => null, originals);
    stub(Course, "create", async (course) => {
      createdCourse = course;
      return { ...course, id: "course-id" };
    }, originals);
    stub(AuditLog, "create", async () => ({}), originals);

    await controller.createCourse(
      {
        body: { name: "BSPS", department: "CCIT" },
        account: { _id: "teacher-id", name: "Teacher", role: "teacher", department: "CEAS" },
      },
      {
        status(status) {
          this.statusCode = status;
          return this;
        },
        json(body) {
          response = body;
        },
      },
    );

    assert.deepEqual(createdCourse, { department: "CEAS", name: "BSPS" });
    assert.equal(response.department, "CEAS");
  } finally {
    restore(originals);
  }
});
