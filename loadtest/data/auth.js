const fs = require("fs");
const path = require("path");

const jsonPath = path.join(__dirname, "auth_transformed.json");

let authData = [];

try {
    const raw = fs.readFileSync(jsonPath, "utf-8");
    authData = JSON.parse(raw);
    console.log(`[auth.js] Loaded ${authData.length} tokens.`);
} catch (err) {
    console.error("[auth.js] Failed to load tokens:", err);
}

module.exports = {
    pickAuth: function (context, events, done) {
        // VU 개념 없음 → 랜덤 선택
        const index = Math.floor(Math.random() * authData.length);
        const item = authData[index];

        if (!item) {
            console.error(`[pickAuth] ERROR → No token found for index=${index}`);
            return done();
        }

        context.vars.token = item.token;
        context.vars.memberId = item.memberId;
        context.vars.timestamp = Date.now();

        done();
    }
};