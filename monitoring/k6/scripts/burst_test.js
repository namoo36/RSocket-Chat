import ws from "k6/ws";
import { check } from "k6";
import { Trend, Counter } from "k6/metrics";

export const connectTime = new Trend("ws_connect_time");
export const joinAckTime = new Trend("ws_join_ack_time");
export const joinSuccess = new Counter("join_success");

export const options = {
    scenarios: {
        webflux_burst: {
            executor: "shared-iterations",
            vus: 15000,
            iterations: 15000,
            maxDuration: "20s",
        },
    },
};

const WS_URL = `ws://localhost:8082/ws/chat`;
const CHAT_ID = 30;

export default function () {

    const start = Date.now();
    let wsConnectedAt = 0;

    const res = ws.connect(WS_URL, {}, function (socket) {

        socket.on("open", () => {

            const joinMsg = {
                type: "JOIN",
                chatId: CHAT_ID,
                senderId: Math.floor(Math.random() * 1000)
            };

            socket.send(JSON.stringify(joinMsg));
        });

        socket.on("message", (msg) => {
            try {
                const json = JSON.parse(msg);

                if (json.type === "JOIN_ACK") {
                    joinSuccess.add(1);
                    joinAckTime.add(Date.now() - start);
                    socket.setTimeout(() => socket.close(), 500);                }

            } catch (e) {
                console.error("INVALID JSON:", msg);
            }
        });

        socket.on("error", (e) => {
            console.error("WS ERROR:", e);
        });
    });

    check(res, {
        "status is 101": (r) => r && r.status === 101,
    });
}