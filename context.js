function parseMinutes(value) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

function nowMinutesInTimezone(timezone) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());

  const hour = Number(parts.find((part) => part.type === "hour")?.value || 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value || 0);
  return hour * 60 + minute;
}

function haversineDistanceMeters(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(a));
}

function verifyContext(rules, attempt = {}) {
  const failures = [];
  const config = rules.config || {};

  if (rules.location) {
    const hasCoords =
      typeof attempt.latitude === "number" && typeof attempt.longitude === "number";

    if (!hasCoords) {
      failures.push("Missing location coordinates");
    } else {
      const distance = haversineDistanceMeters(
        config.latitude,
        config.longitude,
        attempt.latitude,
        attempt.longitude
      );

      if (distance > config.radiusMeters) {
        failures.push(`Outside trusted radius (${Math.round(distance)}m away)`);
      }
    }
  }

  if (rules.time) {
    const currentMinutes = nowMinutesInTimezone(config.timezone || "UTC");
    const startMinutes = parseMinutes(config.allowedHours?.start || "09:00");
    const endMinutes = parseMinutes(config.allowedHours?.end || "18:00");

    if (currentMinutes < startMinutes || currentMinutes > endMinutes) {
      failures.push("Access attempt outside approved time window");
    }
  }

  if (rules.device) {
    const trusted = config.trustedDeviceIds || [];
    if (!attempt.deviceId || !trusted.includes(attempt.deviceId)) {
      failures.push("Untrusted device");
    }
  }

  if (rules.mfa && !attempt.mfaVerified) {
    failures.push("MFA not verified");
  }

  if (rules.vpn) {
    const trustedNetworks = config.trustedNetworks || [];
    if (!attempt.network || !trustedNetworks.includes(attempt.network)) {
      failures.push("Untrusted network");
    }
  }

  return {
    passed: failures.length === 0,
    failures,
    locationVerified: rules.location ? failures.every((item) => !item.includes("location") && !item.includes("radius")) : true,
  };
}

module.exports = {
  verifyContext,
};
