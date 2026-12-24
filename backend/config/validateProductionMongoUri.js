const validateProductionMongoUri = (value) => {
    let mongoUrl;
    try {
        mongoUrl = new URL(value || "");
    } catch {
        throw new Error("MONGODB_URI must be a valid TLS MongoDB URL in production.");
    }

    if (!["mongodb:", "mongodb+srv:"].includes(mongoUrl.protocol) || !mongoUrl.hostname) {
        throw new Error("MONGODB_URI must be a valid TLS MongoDB URL in production.");
    }

    const options = [...mongoUrl.searchParams.entries()]
        .reduce((values, [key, optionValue]) => {
            const option = key.toLowerCase();
            values[option] = [...(values[option] || []), optionValue.toLowerCase()];
            return values;
        }, {});
    const enabled = (value) => ["true", "1"].includes(value);
    const disabledTls = ["tls", "ssl"].some((option) =>
        (options[option] || []).some((value) => ["false", "0"].includes(value)));
    const insecureTls = ["tlsinsecure", "tlsallowinvalidcertificates", "tlsallowinvalidhostnames"]
        .some((option) => (options[option] || []).some(enabled));
    const explicitlySecure = ["tls", "ssl"].some((option) =>
        (options[option] || []).some(enabled));

    if (disabledTls || insecureTls || (mongoUrl.protocol === "mongodb:" && !explicitlySecure)) {
        throw new Error("MONGODB_URI must use TLS with certificate validation in production.");
    }
};

module.exports = validateProductionMongoUri;
