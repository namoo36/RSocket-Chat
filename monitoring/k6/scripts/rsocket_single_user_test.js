import http from "k6/http";
import {check} from "k6";
import {Trend} from "k6/metrics";
import {getToken} from "./auth.js";


export const joinLatency = new Trend("join_latency");
export const sendLatency = new Trend("send_latency");

const API_URL = "http://localhost:8082/api/chat";
const RS_URL = "ws://localhost:7070/rs";

export const options = {
    vus: 1000,
    iterations: 1000,
};

export default function () {

    const vuIndex = __VU - 1;
    const {token, memberId} = getToken(vuIndex);
    const productId = 29685;
    console.log(token, memberId)

    const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
    };

    // ===========================================================
    //           1) 채팅방 생성 (HTTP)
    // ===========================================================
    const createRes = http.post(`${API_URL}/group/${productId}`, null, {headers});

    check(createRes, {
        "chat created": (r) => r.status === 200,
    });
    console.log("createRes : {}", createRes);
    const chatId = createRes.json().data.chatId;
    console.log("🟢 채팅방 생성완료:", chatId);

    // ===========================================================
    //           2) RSocket 연결
    // ===========================================================
    // const wsConnectStart = Date.now();
    //
    // // 2) Node.js RSocket client 실행
    // const result = exec.command(
    //     "node",
    //     ["./rsocket-client.js", chatId, memberId],
    //     { timeout: "5s" }
    // );

    // console.log("NODE RESULT:", result);
}