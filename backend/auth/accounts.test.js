const assert = require("node:assert/strict");
const test = require("node:test");
const { Admin, Course, Department, Section, Student, Teacher } = require("../models");
const { createAccount } = require("./accounts");

function stub(model, method, implementation, originals) {
  originals.push([model, method, model[method]]);
  model[method] = implementation;
}

function restore(originals) {
  for (const [model, method, original] of originals.reverse()) {
    model[method] = original;
  }
}

function validStudentAccount(course = "BSPS") {
  return {
    name: "Test Student",
    email: "student@example.test",
    password: "secure-password",
    age: 20,
    department: "CEAS",
    year: "3rd",
    section: "PS301",
    course,
    address: "Test address",
    studentNo: "S-100",
    birthdate: "2006-01-01",
  };
}

test("student accounts must use a course registered for their department", async () => {
  const originals = [];
  let created = false;
  try {
    stub(Department, "exists", async () => true, originals);
    stub(Section, "exists", async () => true, originals);
    stub(Course, "exists", async ({ department, name }) => (
      department === "CEAS" && name === "BSPS"
    ), originals);
    stub(Student, "exists", async () => false, originals);
    stub(Teacher, "exists", async () => false, originals);
    stub(Admin, "exists", async () => false, originals);
    stub(Student, "create", async (account) => {
      created = true;
      return account;
    }, originals);

    await assert.rejects(
      createAccount("student", validStudentAccount("Unregistered course")),
      { status: 400, message: "Choose a registered course for this department." },
    );
    assert.equal(created, false);

    const account = await createAccount("student", validStudentAccount());
    assert.equal(account.course, "BSPS");
    assert.equal(created, true);
  } finally {
    restore(originals);
  }
});
