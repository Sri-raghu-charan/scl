import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  scenarios: {
    read_load: {
      executor: "ramping-vus",
      startVUs: 10,
      stages: [
        { duration: "1m", target: 50 },
        { duration: "3m", target: 100 },
        { duration: "1m", target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ["p(95)<300"],
    http_req_failed: ["rate<0.01"],
  },
};

const BASE = __ENV.API_BASE_URL || "http://localhost:8080/api/v1";

export default function () {
  const res = http.get(`${BASE}/health/live`);
  check(res, { "status is 200": (r) => r.status === 200 });
  sleep(0.5);
}
