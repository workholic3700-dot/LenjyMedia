
function normalizePhoneNumber(phone, country) {
  const digits = String(phone || "").replace(/\D/g, "");

  if (country === "Tanzania") {
    let number = digits;

    if (number.startsWith("0")) {
      number = "255" + number.substring(1);
    } else if (number.startsWith("255")) {
      // Already international format
    } else {
      return null;
    }

    return /^255[67]\d{8}$/.test(number) ? number : null;
  }

  if (country === "Kenya") {
    let number = digits;

    if (number.startsWith("0")) {
      number = "254" + number.substring(1);
    } else if (number.startsWith("254")) {
      // Already international format
    } else {
      return null;
    }

    return /^254[17]\d{8}$/.test(number) ? number : null;
  }

  return null;
}

module.exports = { normalizePhoneNumber };
