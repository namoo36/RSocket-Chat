let authData = [];
const authFile = open("auth_transformed.json");
const trimContent = authFile.trim();
authData = JSON.parse(trimContent);

let token = null;

export function getToken(vuIndex) {
    if (authData && authData.length > 0) {
        const item = authData[vuIndex % authData.length + 1000];
        return {
            token: item.token,
            memberId: item.memberId
        };
    } else {
        return null;
    }
}