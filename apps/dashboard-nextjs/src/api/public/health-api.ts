export function healthApi() {
  return Response.json({
    data: {
      service: "shipme-dashboard",
      status: "ok",
      timestamp: new Date().toISOString(),
    },
  });
}
