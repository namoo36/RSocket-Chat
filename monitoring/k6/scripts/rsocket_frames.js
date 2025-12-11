export function encodeUtf8(str) {
    var utf8 = [];
    for (var i = 0; i < str.length; i++) {
        var charcode = str.charCodeAt(i);
        if (charcode < 0x80) utf8.push(charcode);
        else if (charcode < 0x800) {
            utf8.push(0xc0 | (charcode >> 6));
            utf8.push(0x80 | (charcode & 0x3f));
        } else if (charcode < 0xd800 || charcode >= 0xe000) {
            utf8.push(0xe0 | (charcode >> 12));
            utf8.push(0x80 | ((charcode >> 6) & 0x3f));
            utf8.push(0x80 | (charcode & 0x3f));
        } else {
            i++;
            charcode =
                0x10000 +
                (((charcode & 0x3ff) << 10) |
                    (str.charCodeAt(i) & 0x3ff));

            utf8.push(0xf0 | (charcode >> 18));
            utf8.push(0x80 | ((charcode >> 12) & 0x3f));
            utf8.push(0x80 | ((charcode >> 6) & 0x3f));
            utf8.push(0x80 | (charcode & 0x3f));
        }
    }
    return new Uint8Array(utf8);
}


// RSocket Frame Types
export const FRAME_TYPES = {
    SETUP: 0x01,
    REQUEST_RESPONSE: 0x04,
    FIRE_AND_FORGET: 0x05,
    REQUEST_STREAM: 0x06,
};

// Encode route as RSocket routing metadata
export function routeMetadata(route) {
    return String.fromCharCode(route.length) + route;
}

// Convert a JS object to UTF-8 byte array
export function encodeJson(obj) {
    return encodeUtf8(JSON.stringify(obj));
}

// Build frame header
function frameHeader(streamId, type, flags) {
    const header = new ArrayBuffer(6);
    const view = new DataView(header);
    view.setUint32(0, streamId);           // Stream ID
    view.setUint16(4, (type << 10) | flags); // Type + Flags
    return new Uint8Array(header);
}

// SETUP Frame
export function buildSetupFrame() {
    const metadataMime = "message/x.rsocket.routing.v0";
    const dataMime = "application/json";

    const metadataMimeBytes = encodeUtf8(metadataMime);
    const dataMimeBytes = encodeUtf8(dataMime);

    const keepAlive = 30000;
    const lifetime = 90000;

    const payload = new ArrayBuffer(
        12 +
        1 + metadataMimeBytes.length +
        1 + dataMimeBytes.length
    );
    const view = new DataView(payload);
    let offset = 0;

    view.setUint32(offset, keepAlive); offset += 4;
    view.setUint32(offset, lifetime); offset += 4;

    view.setUint8(offset, metadataMimeBytes.length); offset += 1;
    new Uint8Array(payload, offset, metadataMimeBytes.length).set(metadataMimeBytes);
    offset += metadataMimeBytes.length;

    view.setUint8(offset, dataMimeBytes.length); offset += 1;
    new Uint8Array(payload, offset, dataMimeBytes.length).set(dataMimeBytes);

    const header = frameHeader(0, FRAME_TYPES.SETUP, 0x0000);
    return concat(header, new Uint8Array(payload));
}

// REQUEST_RESPONSE (JOIN)
export function buildJoinFrame(streamId, chatId, memberId) {
    const dataJson = encodeJson({
        type: "JOIN",
        chatId,
        senderId: memberId,
        content: null,
        timestamp: Date.now()
    });

    const metadata = encodeUtf8(routeMetadata("chat.join"));

    const metadataLen = new Uint32Array([metadata.length]);
    const dataLen = new Uint32Array([dataJson.length]);

    const header = frameHeader(streamId, FRAME_TYPES.REQUEST_RESPONSE, 0x0004);

    return concat(
        header,
        new Uint8Array(metadataLen.buffer),
        metadata,
        new Uint8Array(dataLen.buffer),
        dataJson
    );
}

// REQUEST_STREAM (subscribe)
export function buildStreamFrame(streamId, chatId) {
    const route = `chat.stream.${chatId}`;
    const metadata = encodeUtf8(routeMetadata(route));

    const header = frameHeader(streamId, FRAME_TYPES.REQUEST_STREAM, 0x0004);
    const metadataLen = new Uint32Array([metadata.length]);

    return concat(
        header,
        new Uint8Array(metadataLen.buffer),
        metadata
    );
}

// FIRE_AND_FORGET (SEND MESSAGE)
export function buildSendFrame(streamId, chatId, memberId, msg) {
    const route = "chat.send";
    const metadata = encodeUtf8(routeMetadata(route));

    const dataJson = encodeJson({
        type: "SEND",
        chatId,
        senderId: memberId,
        content: msg,
        timestamp: Date.now()
    });

    const header = frameHeader(streamId, FRAME_TYPES.FIRE_AND_FORGET, 0x0004);
    const metadataLen = new Uint32Array([metadata.length]);
    const dataLen = new Uint32Array([dataJson.length]);

    return concat(
        header,
        new Uint8Array(metadataLen.buffer),
        metadata,
        new Uint8Array(dataLen.buffer),
        dataJson
    );
}

function concat(...arrays) {
    let length = arrays.reduce((sum, a) => sum + a.length, 0);
    let merged = new Uint8Array(length);
    let offset = 0;
    arrays.forEach(a => {
        merged.set(a, offset);
        offset += a.length;
    });
    return merged.buffer;
}