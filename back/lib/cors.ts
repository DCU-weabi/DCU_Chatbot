const FRONT_ORIGIN = "http://localhost:5173";

export function withCors(
  response: Response,
  methods = "GET, POST, PATCH, DELETE, OPTIONS"
) {
  response.headers.set("Access-Control-Allow-Origin", FRONT_ORIGIN);
  response.headers.set("Access-Control-Allow-Methods", methods);
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  response.headers.set("Access-Control-Allow-Credentials", "true");
  return response;
}

export function corsOptions(methods = "GET, POST, PATCH, DELETE, OPTIONS") {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": FRONT_ORIGIN,
      "Access-Control-Allow-Methods": methods,
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Credentials": "true",
    },
  });
}
