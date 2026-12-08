const readline = require("node:readline");
const mongoose = require("mongoose");
const { Admin, Student, Teacher } = require("../models");
const { hashPassword } = require("../auth/password");
const { recordAudit } = require("../audit/record");
const { connectToDatabase } = require("../database");

function prompt(question) {
  const interfaceInstance = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    interfaceInstance.question(question, (answer) => {
      interfaceInstance.close();
      resolve(answer.trim());
    });
  });
}

function promptPassword() {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
    throw new Error("Run this command from an interactive terminal so the password can be entered privately.");
  }
  return new Promise((resolve, reject) => {
    let password = "";
    const handleInput = (input) => {
      for (const character of input.toString("utf8")) {
        if (character === "\u0003") {
          process.stdin.setRawMode(false);
          process.stdin.off("data", handleInput);
          reject(new Error("Admin setup cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          process.stdin.setRawMode(false);
          process.stdin.off("data", handleInput);
          process.stdout.write("\n");
          resolve(password);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          password = password.slice(0, -1);
          continue;
        }
        password += character;
      }
    };
    process.stdout.write("Admin password (8+ characters): ");
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("data", handleInput);
  });
}

async function createAdmin() {
  const name = (process.env.ADMIN_NAME || await prompt("Admin name: ")).trim();
  const email = (process.env.ADMIN_EMAIL || await prompt("Admin email: ")).trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || await promptPassword();
  if (!name || !email || !password) {
    throw new Error("Admin name, email, and password are required.");
  }
  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }

  await connectToDatabase();
  const [existingStudent, existingTeacher, existingAdmin] = await Promise.all([
    Student.exists({ email }),
    Teacher.exists({ email }),
    Admin.exists({ email }),
  ]);
  if (existingStudent || existingTeacher || existingAdmin) {
    throw new Error("That email already belongs to an account.");
  }

  const admin = await Admin.create({ name, email, passwordHash: await hashPassword(password) });
  await recordAudit(
    { _id: admin._id, name: admin.name, role: "admin" },
    "created",
    "admin",
    admin.id,
    { method: "private_setup" },
  );
  console.log(`Administrator account created for ${admin.email}.`);
}

createAdmin()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
