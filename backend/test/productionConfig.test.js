const assert = require("node:assert/strict");
const { test } = require("node:test");
const validateProductionMongoUri = require("../config/validateProductionMongoUri");

test("production MongoDB connection strings require TLS with certificate validation", () => {
    for (const uri of [
        "mongodb+srv://user:password@cluster.example/taskflow",
        "mongodb://user:password@db.example/taskflow?tls=true",
        "mongodb://user:password@db.example/taskflow?ssl=true"
    ]) {
        assert.doesNotThrow(() => validateProductionMongoUri(uri));
    }

    for (const uri of [
        "mongodb://user:password@db.example/taskflow",
        "mongodb+srv://user:password@cluster.example/taskflow?tls=false",
        "mongodb+srv://user:password@cluster.example/taskflow?tlsInsecure=true",
        "mongodb+srv://user:password@cluster.example/taskflow?tlsAllowInvalidCertificates=true",
        "mongodb+srv://user:password@cluster.example/taskflow?tlsAllowInvalidHostnames=true"
    ]) {
        assert.throws(
            () => validateProductionMongoUri(uri),
            /MONGODB_URI must use TLS with certificate validation in production/
        );
    }
});
