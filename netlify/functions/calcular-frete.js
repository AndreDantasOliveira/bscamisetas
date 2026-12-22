const json = (statusCode, body) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-store"
  },
  body: JSON.stringify(body)
});

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return json(405, { error: "Método não permitido." });
  }

  const token = process.env.SUPERFRETE_TOKEN;
  const userAgent = process.env.SUPERFRETE_USER_AGENT;

  if (!token || !userAgent) {
    return json(500, {
      error: "Integração ainda não configurada no Netlify.",
      details: "Cadastre SUPERFRETE_TOKEN e SUPERFRETE_USER_AGENT nas variáveis de ambiente."
    });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch {
    return json(400, { error: "Os dados enviados são inválidos." });
  }

  const postalCode = String(body.postal_code || "").replace(/\D/g, "");
  if (!/^\d{8}$/.test(postalCode)) {
    return json(400, { error: "Informe um CEP de destino válido." });
  }

  try {
    const apiResponse = await fetch("https://sandbox.superfrete.com/api/v0/calculator", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "User-Agent": userAgent,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        from: { postal_code: "41720020" },
        to: { postal_code: postalCode },
        services: "1,2,17",
        options: {
          own_hand: false,
          receipt: false,
          insurance_value: 0,
          use_insurance_value: false
        },
        package: {
          height: 10,
          width: 20,
          length: 30,
          weight: 1
        }
      })
    });

    const rawResponse = await apiResponse.text();
    let data;
    try {
      data = rawResponse ? JSON.parse(rawResponse) : [];
    } catch {
      data = null;
    }

    if (!apiResponse.ok) {
      const message = data && (data.message || data.error)
        ? (data.message || data.error)
        : `A SuperFrete retornou o erro HTTP ${apiResponse.status}.`;
      return json(apiResponse.status, { error: message, details: data?.errors || undefined });
    }

    const quotes = Array.isArray(data)
      ? data
      : (Array.isArray(data?.data) ? data.data : []);

    return json(200, { quotes });
  } catch (error) {
    return json(502, {
      error: "Não foi possível conectar à SuperFrete. Tente novamente em instantes."
    });
  }
};
